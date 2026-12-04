import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { BehaviorSubject, EMPTY, Observable, catchError, forkJoin, map, tap, throwError } from 'rxjs';
import { KbAuthService } from './kb-auth.service';
import { KbUiService } from '../shared/kb-ui.service';
import {
  KbAttachment, KbDocument, KbDocumentStats, KbNotification, KbReviewCheck,
  KbReviewStats, KbReviewTask, KbRole, KbSubmitDto, KbVersionEvent,
} from './kb-document.types';

interface ApiEnvelope<T> {
  code: number;
  data: T;
  message: string;
}

interface ApiErrorBody {
  message?: string | string[];
  error?: string;
  statusCode?: number;
}

/**
 * 文档上传 / 编辑 / 审核流程的真实 API 服务。
 * 对应 docs/kb-document-mock-api.md 的 D-11~D-20、R-11~R-16、N-11~N-13。
 * 所有请求走同域 /api（开发由 proxy.conf.json 转发，生产由 Nginx 反代），
 * 统一解包 { code, data, message }，写操作自动附加 JWT。
 */
@Injectable({ providedIn: 'root' })
export class KbDocumentService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(KbAuthService);
  private readonly ui = inject(KbUiService);
  private readonly base = '/api/kb';

  private readonly documentsSubject = new BehaviorSubject<KbDocument[]>([]);
  private readonly statsSubject = new BehaviorSubject<KbDocumentStats>({
    pending: 0, published: 0, rejected: 0, draft: 0, pendingOverdue: 0,
  });
  private readonly tasksSubject = new BehaviorSubject<KbReviewTask[]>([]);
  private readonly reviewStatsSubject = new BehaviorSubject<KbReviewStats>({
    pending: 0, processedToday: 0, approvedToday: 0, rejectedToday: 0, avgHours: 0, overdue: 0,
  });
  private readonly notesSubject = new BehaviorSubject<KbNotification[]>([]);

  readonly documents$ = this.documentsSubject.asObservable();
  readonly stats$ = this.statsSubject.asObservable();
  readonly tasks$ = this.tasksSubject.asObservable();
  readonly reviewStats$ = this.reviewStatsSubject.asObservable();
  readonly notifications$ = this.notesSubject.asObservable();

  get documents(): KbDocument[] { return this.documentsSubject.value; }
  get tasks(): KbReviewTask[] { return this.tasksSubject.value; }
  get notifications(): KbNotification[] { return this.notesSubject.value; }
  get role(): KbRole { return this.auth.getRole(); }
  get isAdmin(): boolean { return this.role === 'admin'; }
  get unreadCount(): number { return this.notifications.filter((n) => n.unread).length; }
  get pendingCount(): number { return this.tasks.filter((t) => t.status === 'pending').length; }

  // ============ D-11 ~ D-13 文档查询 ============

  getDocuments(query?: { status?: string; q?: string; category?: string }): Observable<KbDocument[]> {
    this.loadDocuments(query);
    return this.documents$;
  }

  loadDocuments(query?: { status?: string; q?: string; category?: string }): void {
    let params = new HttpParams();
    if (query?.status) params = params.set('status', query.status);
    if (query?.q) params = params.set('q', query.q);
    if (query?.category) params = params.set('category', query.category);
    forkJoin({
      items: this.getApi<KbDocument[]>('/documents', params),
      stats: this.getApi<KbDocumentStats>('/documents/stats'),
    }).pipe(catchError((err) => this.fail('加载文档失败', err))).subscribe(({ items, stats }) => {
      this.documentsSubject.next(items);
      this.statsSubject.next(stats);
    });
  }

  getStats(): Observable<KbDocumentStats> {
    this.getApi<KbDocumentStats>('/documents/stats')
      .pipe(catchError((err) => this.fail('加载统计失败', err)))
      .subscribe((stats) => this.statsSubject.next(stats));
    return this.stats$;
  }

  getDocument(id: string): Observable<KbDocument | null> {
    return this.getApi<KbDocument | null>(`/documents/${encodeURIComponent(id)}`).pipe(
      tap((doc) => { if (doc) this.upsertDocument(doc); }),
      catchError((err) => this.fail('加载文档详情失败', err)),
    );
  }

  getVersions(id: string): Observable<KbVersionEvent[]> {
    return this.getApi<KbVersionEvent[]>(`/documents/${encodeURIComponent(id)}/versions`).pipe(
      catchError((err) => this.fail('加载版本记录失败', err)),
    );
  }

  // ============ D-14 ~ D-17 文档写操作 ============

  createDraft(dto: KbSubmitDto): Observable<KbDocument> {
    return this.postApi<KbDocument>('/documents', this.cleanDto(dto)).pipe(
      tap((doc) => {
        this.upsertDocument(doc);
        this.getStats();
      }),
      catchError((err) => this.fail('创建草稿失败', err)),
    );
  }

  updateDraft(id: string, patch: Partial<KbSubmitDto>): Observable<KbDocument> {
    return this.patchApi<KbDocument>(`/documents/${encodeURIComponent(id)}`, this.cleanDto(patch)).pipe(
      tap((doc) => this.upsertDocument(doc)),
      catchError((err) => this.fail('保存草稿失败', err)),
    );
  }

  submitDocument(id: string, changeReason: string): Observable<unknown> {
    return this.postApi<unknown>(`/documents/${encodeURIComponent(id)}/submit`, { changeReason }).pipe(
      tap(() => {
        this.loadDocuments();
        this.loadNotifications();
      }),
      catchError((err) => this.fail('提交审核失败', err)),
    );
  }

  withdrawDocument(id: string): Observable<unknown> {
    return this.postApi<unknown>(`/documents/${encodeURIComponent(id)}/withdraw`, {}).pipe(
      tap(() => this.loadDocuments()),
      catchError((err) => this.fail('撤回申请失败', err)),
    );
  }

  // ============ D-19 ~ D-20 附件 ============

  addAttachment(id: string, file: File): Observable<KbAttachment> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.postApi<KbAttachment>(`/documents/${encodeURIComponent(id)}/attachments`, form).pipe(
      tap((attachment) => {
        this.documentsSubject.next(this.documents.map((doc) => (
          doc.id === id ? { ...doc, attachments: [...doc.attachments, attachment] } : doc
        )));
      }),
      catchError((err) => this.fail('上传附件失败', err)),
    );
  }

  removeAttachment(id: string, attachmentId: string): Observable<unknown> {
    return this.deleteApi<unknown>(`/documents/${encodeURIComponent(id)}/attachments/${encodeURIComponent(attachmentId)}`).pipe(
      tap(() => {
        this.documentsSubject.next(this.documents.map((doc) => (
          doc.id === id
            ? { ...doc, attachments: doc.attachments.filter((a) => a.id !== attachmentId) }
            : doc
        )));
      }),
      catchError((err) => this.fail('移除附件失败', err)),
    );
  }

  // ============ R-11 ~ R-16 审核（管理员） ============

  getReviewTasks(): Observable<KbReviewTask[]> {
    this.loadReviewTasks();
    return this.tasks$;
  }

  loadReviewTasks(): void {
    if (!this.isAdmin) return;
    forkJoin({
      items: this.getApi<KbReviewTask[]>('/review/tasks'),
      stats: this.getApi<KbReviewStats>('/review/stats'),
    }).pipe(catchError((err) => this.fail('加载审核任务失败', err))).subscribe(({ items, stats }) => {
      this.tasksSubject.next(items);
      this.reviewStatsSubject.next(stats);
    });
  }

  getReviewTask(id: string): Observable<KbReviewTask> {
    return this.getApi<KbReviewTask>(`/review/tasks/${encodeURIComponent(id)}`).pipe(
      tap((task) => {
        const exists = this.tasks.some((t) => t.id === task.id);
        this.tasksSubject.next(exists ? this.tasks.map((t) => (t.id === task.id ? task : t)) : [task, ...this.tasks]);
      }),
      catchError((err) => this.fail('加载审核详情失败', err)),
    );
  }

  toggleCheck(taskId: string, index: number): Observable<KbReviewCheck[]> {
    return this.patchApi<KbReviewCheck[]>(`/review/tasks/${encodeURIComponent(taskId)}/checklist/${index}`, {}).pipe(
      tap((checklist) => {
        this.tasksSubject.next(this.tasks.map((t) => (t.id === taskId ? { ...t, checklist } : t)));
      }),
      catchError((err) => this.fail('更新检查项失败', err)),
    );
  }

  approveTask(id: string, comment: string): Observable<KbReviewTask> {
    return this.postApi<KbReviewTask>(`/review/tasks/${encodeURIComponent(id)}/approve`, { comment }).pipe(
      tap(() => this.refreshAfterReview()),
      catchError((err) => this.fail('审核通过失败', err)),
    );
  }

  rejectTask(id: string, reason: string): Observable<KbReviewTask> {
    return this.postApi<KbReviewTask>(`/review/tasks/${encodeURIComponent(id)}/reject`, { reason }).pipe(
      tap(() => this.refreshAfterReview()),
      catchError((err) => this.fail('驳回申请失败', err)),
    );
  }

  // ============ N-11 ~ N-13 通知 ============

  getNotifications(): Observable<KbNotification[]> {
    this.loadNotifications();
    return this.notifications$;
  }

  loadNotifications(): void {
    this.getApi<KbNotification[]>('/notifications')
      .pipe(catchError((err) => this.fail('加载通知失败', err)))
      .subscribe((notes) => this.notesSubject.next(notes));
  }

  markNoteRead(id: string): Observable<KbNotification> {
    return this.patchApi<KbNotification>(`/notifications/${encodeURIComponent(id)}/read`, {}).pipe(
      tap((note) => {
        this.notesSubject.next(this.notifications.map((n) => (n.id === id ? note : n)));
      }),
      catchError((err) => this.fail('标记已读失败', err)),
    );
  }

  markAllRead(): Observable<{ updated: number }> {
    return this.patchApi<{ updated: number }>('/notifications/read-all', {}).pipe(
      tap(() => this.loadNotifications()),
      catchError((err) => this.fail('全部标为已读失败', err)),
    );
  }

  // ============ 内部：缓存与请求 ============

  private refreshAfterReview(): void {
    this.loadReviewTasks();
    this.loadDocuments();
    this.loadNotifications();
  }

  private upsertDocument(doc: KbDocument): void {
    const exists = this.documents.some((d) => d.id === doc.id);
    this.documentsSubject.next(exists ? this.documents.map((d) => (d.id === doc.id ? doc : d)) : [doc, ...this.documents]);
  }

  /** 后端 DTO 只接受附件元信息，id/addedAt/url 由服务端生成 */
  private cleanDto(dto: KbSubmitDto | Partial<KbSubmitDto>): Record<string, unknown> {
    const body: Record<string, unknown> = { ...dto };
    if (body.attachments) {
      body.attachments = (body.attachments as KbAttachment[]).map((a) => ({
        name: a.name, ext: a.ext, sizeMB: a.sizeMB, version: a.version || 'v1',
      }));
    }
    return body;
  }

  private getApi<T>(path: string, params?: HttpParams): Observable<T> {
    return this.http.get<ApiEnvelope<T> | T>(`${this.base}${path}`, { params, headers: this.authHeaders() }).pipe(
      map((res) => this.unwrap(res)),
      catchError((err) => throwError(() => new Error(this.extractMessage(err)))),
    );
  }

  private postApi<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<ApiEnvelope<T> | T>(`${this.base}${path}`, body, { headers: this.authHeaders() }).pipe(
      map((res) => this.unwrap(res)),
      catchError((err) => throwError(() => new Error(this.extractMessage(err)))),
    );
  }

  private patchApi<T>(path: string, body: unknown): Observable<T> {
    return this.http.patch<ApiEnvelope<T> | T>(`${this.base}${path}`, body, { headers: this.authHeaders() }).pipe(
      map((res) => this.unwrap(res)),
      catchError((err) => throwError(() => new Error(this.extractMessage(err)))),
    );
  }

  private deleteApi<T>(path: string): Observable<T> {
    return this.http.delete<ApiEnvelope<T> | T>(`${this.base}${path}`, { headers: this.authHeaders() }).pipe(
      map((res) => this.unwrap(res)),
      catchError((err) => throwError(() => new Error(this.extractMessage(err)))),
    );
  }

  private authHeaders(): HttpHeaders {
    const token = this.auth.getToken();
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }

  private unwrap<T>(res: ApiEnvelope<T> | T): T {
    if (res && typeof res === 'object' && 'code' in res && 'data' in res) {
      const envelope = res as ApiEnvelope<T>;
      if (envelope.code !== 200) throw new Error(envelope.message || '请求失败');
      return envelope.data;
    }
    return res as T;
  }

  private extractMessage(err: unknown): string {
    if (err instanceof Error && !(err instanceof HttpErrorResponse)) return err.message;
    if (err instanceof HttpErrorResponse) {
      const body = err.error as ApiErrorBody | null;
      if (typeof body?.message === 'string' && body.message) return body.message;
      if (Array.isArray(body?.message) && body.message.length) return body.message.join('；');
      if (body?.error) return body.error;
      if (err.status === 401) return '登录已失效，请重新登录后再操作';
      if (err.status === 0) return '无法连接到知识服务，请检查网络后重试';
      return `知识服务异常（${err.status}），请稍后重试`;
    }
    return '网络异常，请稍后重试';
  }

  private fail(prefix: string, err: unknown): Observable<never> {
    const message = err instanceof Error ? err.message : '请稍后重试';
    this.ui.showToast(`${prefix}：${message}`);
    return EMPTY;
  }
}
