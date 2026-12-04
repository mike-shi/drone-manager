import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map, of } from 'rxjs';
import {
  KbAttachment, KbDocument, KbDocumentStats, KbNotification, KbReviewStats, KbReviewTask,
  KbRole, KbSubmitDto, KbVersionEvent, MOCK_DOCUMENTS, MOCK_NOTIFICATIONS, MOCK_REVIEW_TASKS,
} from './kb-document-mock.data';

/**
 * 文档上传/编辑/审核流程的本地 Mock 服务。
 * 行为与建议 REST 契约一致，后端接入时可直接替换本服务为 HTTP 调用。
 */
@Injectable({ providedIn: 'root' })
export class KbDocumentMockService {
  private readonly documentsSubject = new BehaviorSubject<KbDocument[]>(this.clone(MOCK_DOCUMENTS));
  private readonly tasksSubject = new BehaviorSubject<KbReviewTask[]>(this.clone(MOCK_REVIEW_TASKS));
  private readonly notesSubject = new BehaviorSubject<KbNotification[]>(this.clone(MOCK_NOTIFICATIONS));
  private readonly roleSubject = new BehaviorSubject<KbRole>('user');

  readonly documents$ = this.documentsSubject.asObservable();
  readonly tasks$ = this.tasksSubject.asObservable();
  readonly notifications$ = this.notesSubject.asObservable();
  readonly role$ = this.roleSubject.asObservable();

  get documents(): KbDocument[] { return this.documentsSubject.value; }
  get tasks(): KbReviewTask[] { return this.tasksSubject.value; }
  get notifications(): KbNotification[] { return this.notesSubject.value; }
  get role(): KbRole { return this.roleSubject.value; }
  get isAdmin(): boolean { return this.role === 'admin'; }
  get unreadCount(): number { return this.notifications.filter((n) => n.unread).length; }
  get pendingCount(): number { return this.tasks.filter((t) => t.status === 'pending').length; }

  setRole(role: KbRole): void {
    this.roleSubject.next(role);
  }

  getDocuments(): Observable<KbDocument[]> {
    return this.documents$;
  }

  getDocument(id: string): Observable<KbDocument | undefined> {
    return this.documents$.pipe(map((items) => items.find((item) => item.id === id)));
  }

  getStats(): Observable<KbDocumentStats> {
    return this.documents$.pipe(map(() => this.stats));
  }

  get stats(): KbDocumentStats {
    const items = this.documents;
    return {
      pending: items.filter((d) => d.status === 'pending').length,
      published: items.filter((d) => d.status === 'published').length,
      rejected: items.filter((d) => d.status === 'rejected').length,
      draft: items.filter((d) => d.status === 'draft').length,
      pendingOverdue: this.tasks.filter((t) => t.status === 'pending' && t.waiting.startsWith('2')).length,
    };
  }

  createDraft(dto: KbSubmitDto): KbDocument {
    const id = `doc-${Date.now()}`;
    const doc: KbDocument = {
      id,
      title: dto.title,
      category: dto.category,
      type: '新增文档',
      status: 'draft',
      clearance: dto.clearance,
      tags: dto.tags,
      summary: dto.summary,
      owner: '林晓',
      ownerOrg: '空域管理部',
      updatedAt: this.now(),
      baseVersion: 'v1',
      draftVersion: 'v1',
      bodyHtml: dto.bodyHtml || '<p>（正文待补充）</p>',
      attachments: dto.attachments || [],
      changeReason: dto.changeReason,
    };
    this.documentsSubject.next([doc, ...this.documents]);
    return doc;
  }

  updateDraft(id: string, patch: Partial<KbSubmitDto>): void {
    this.documentsSubject.next(
      this.documents.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: this.now() } : d)),
    );
  }

  submitDocument(id: string, changeReason: string): void {
    const doc = this.documents.find((d) => d.id === id);
    if (!doc) return;
    const isNew = doc.status === 'draft' && !doc.publishedVersion;
    const versionTo = isNew ? doc.draftVersion : this.nextVersion(doc.baseVersion);
    this.documentsSubject.next(
      this.documents.map((d) =>
        d.id === id
          ? {
              ...d,
              status: 'pending' as const,
              type: isNew ? ('新增文档' as const) : ('修改文档' as const),
              submittedAt: this.now(),
              updatedAt: this.now(),
              draftVersion: versionTo,
              changeReason,
              rejectReason: undefined,
            }
          : d,
      ),
    );
    const task: KbReviewTask = {
      id: `task-${Date.now()}`,
      docId: id,
      title: doc.title,
      submitter: doc.owner,
      submitterOrg: doc.ownerOrg,
      type: isNew ? '新增文档' : '修改文档',
      versionFrom: isNew ? '—' : doc.baseVersion,
      versionTo,
      submittedAt: this.now(),
      waiting: '刚刚',
      status: 'pending',
      changeReason,
      checklist: ['内容完整、无错别字', '密级标注正确', '引用与附件可访问', '符合知识库发布规范'].map((label) => ({ label, checked: false })),
      onlineHtml: doc.bodyHtml,
      diffHtml: doc.bodyHtml,
    };
    const existing = this.tasks.find((t) => t.docId === id && t.status === 'pending');
    this.tasksSubject.next(existing ? this.tasks : [task, ...this.tasks]);
    this.addNote('review', 'clock', 'info', '审核申请已提交', `《${doc.title}》已进入管理员审核队列。`, id);
  }

  withdrawDocument(id: string): void {
    this.documentsSubject.next(
      this.documents.map((d) => (d.id === id ? { ...d, status: 'draft' as const, submittedAt: undefined } : d)),
    );
    this.tasksSubject.next(this.tasks.filter((t) => !(t.docId === id && t.status === 'pending')));
  }

  getReviewTasks(): Observable<KbReviewTask[]> {
    return this.tasks$;
  }

  getReviewTask(id: string): Observable<KbReviewTask | undefined> {
    return this.tasks$.pipe(map((items) => items.find((t) => t.id === id)));
  }

  get reviewStats(): KbReviewStats {
    const pending = this.tasks.filter((t) => t.status === 'pending');
    return {
      pending: pending.length,
      processedToday: this.tasks.filter((t) => t.status !== 'pending').length + 8,
      approvedToday: this.tasks.filter((t) => t.status === 'approved').length + 7,
      rejectedToday: this.tasks.filter((t) => t.status === 'rejected').length + 1,
      avgHours: 3.2,
      overdue: pending.filter((t) => t.waiting.startsWith('2')).length + 1,
    };
  }

  toggleCheck(taskId: string, index: number): void {
    this.tasksSubject.next(
      this.tasks.map((t) =>
        t.id === taskId
          ? { ...t, checklist: t.checklist.map((c, i) => (i === index ? { ...c, checked: !c.checked } : c)) }
          : t,
      ),
    );
  }

  approveTask(id: string, comment: string): void {
    const task = this.tasks.find((t) => t.id === id);
    if (!task) return;
    this.tasksSubject.next(
      this.tasks.map((t) => (t.id === id ? { ...t, status: 'approved' as const, comment } : t)),
    );
    this.documentsSubject.next(
      this.documents.map((d) =>
        d.id === task.docId
          ? {
              ...d,
              status: 'published' as const,
              baseVersion: task.versionTo,
              publishedVersion: task.versionTo,
              draftVersion: task.versionTo,
              updatedAt: this.now(),
            }
          : d,
      ),
    );
    this.addNote('review', 'check', 'success', '文档审核通过', `《${task.title}》已发布，读者现在可以看到最新版本。`, task.docId);
  }

  rejectTask(id: string, reason: string): void {
    const task = this.tasks.find((t) => t.id === id);
    if (!task) return;
    this.tasksSubject.next(
      this.tasks.map((t) => (t.id === id ? { ...t, status: 'rejected' as const, comment: reason } : t)),
    );
    this.documentsSubject.next(
      this.documents.map((d) =>
        d.id === task.docId ? { ...d, status: 'rejected' as const, rejectReason: reason, updatedAt: this.now() } : d,
      ),
    );
    this.addNote('review', 'x', 'danger', '申请已驳回', `《${task.title}》：${reason}`, task.docId);
  }

  getVersions(id: string): KbVersionEvent[] {
    const doc = this.documents.find((d) => d.id === id);
    if (!doc) return [];
    const events: KbVersionEvent[] = [
      {
        version: doc.draftVersion, label: doc.status === 'draft' ? '草稿' : '提交版本',
        time: doc.submittedAt || doc.updatedAt, operator: doc.owner, status: doc.status,
      },
      {
        version: doc.baseVersion, label: '线上版本', time: doc.updatedAt,
        operator: '知识库管理员', status: doc.publishedVersion ? 'published' : 'archived',
      },
    ];
    return events;
  }

  getDiff(id: string): Observable<string> {
    const task = this.tasks.find((t) => t.docId === id);
    return of(task?.diffHtml || '<p>（暂无变更对比）</p>');
  }

  getNotifications(): Observable<KbNotification[]> {
    return this.notifications$;
  }

  markNoteRead(id: string): void {
    this.notesSubject.next(this.notifications.map((n) => (n.id === id ? { ...n, unread: false } : n)));
  }

  markAllRead(): void {
    this.notesSubject.next(this.notifications.map((n) => ({ ...n, unread: false })));
  }

  addAttachment(id: string, file: KbAttachment): void {
    this.documentsSubject.next(
      this.documents.map((d) => (d.id === id ? { ...d, attachments: [...d.attachments, file] } : d)),
    );
  }

  removeAttachment(id: string, attachmentId: string): void {
    this.documentsSubject.next(
      this.documents.map((d) =>
        d.id === id ? { ...d, attachments: d.attachments.filter((a) => a.id !== attachmentId) } : d,
      ),
    );
  }

  private addNote(type: 'review' | 'system', icon: string, kind: 'success' | 'danger' | 'info', title: string, desc: string, docId?: string): void {
    const note: KbNotification = {
      id: `note-${Date.now()}`, type, icon, kind, title, desc, time: '刚刚', unread: true, docId,
    };
    this.notesSubject.next([note, ...this.notifications]);
  }

  private nextVersion(current: string): string {
    const num = Number((current.match(/\d+/g) || ['0']).pop());
    return `v${Number.isFinite(num) ? num + 1 : 1}`;
  }

  private now(): string {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  private clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
  }
}
