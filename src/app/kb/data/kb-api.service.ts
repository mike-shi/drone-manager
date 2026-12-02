import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { KbAuthService } from './kb-auth.service';
import {
  RecommendItem, LatestItem, SearchResult, GrantScope, GrantItem,
  DirectoryNode, DirectoryItem, PreviewMeta, OrgNode, Member,
} from './kb-mock.data';

/** 后端统一响应包装（经 TransformInterceptor） */
interface ApiEnvelope<T> {
  code: number;
  data: T;
  message: string;
}

/** 后端 NestJS 错误体 */
interface ApiErrorBody {
  message?: string | string[];
  error?: string;
  statusCode?: number;
}

export interface FacetDef {
  title: string;
  key: string;
  multi: boolean;
  options: { label: string; count?: string; value: string }[];
}

export interface SearchResponse {
  items: SearchResult[];
  total: number;
  keyword: string;
}

export interface SearchQuery {
  q: string;
  kind?: string[];
  source?: string[];
  clearance?: string[];
  sort?: 'relevance' | 'updated' | 'authority';
}

export interface MatrixRow {
  ability: string;
  states: { text: string; cls: string; icon?: string }[];
}

export interface RuleDimension {
  icon: string;
  title: string;
  desc: string;
}

export interface ApprovalItem {
  applicant: string;
  object: string;
  content: string;
  rule: string;
  time: string;
}

export interface AuditLog {
  time: string;
  operator: string;
  type: string;
  object: string;
  summary: string;
  result: string;
}

export interface Metric {
  label: string;
  value: string;
  note: string;
}

export interface MembersResponse {
  items: Member[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SimulationResult {
  user: string;
  title: string;
  allowed: boolean;
  reason: string;
  matchedGrant: string | null;
  actions: string[];
}

export interface CreateGrantDto {
  name: string;
  sub?: string;
  type: string;
  typeLabel?: string;
  icon?: string;
  avatarCls?: string;
  actions: string[];
  clearance: string;
  inherit?: string;
  expiry?: string;
}

export interface DownloadTicket {
  url: string;
  expiresAt: number;
  filename: string;
}

/**
 * 集团知识中心 API 服务。
 * 所有端点通过同域 /api 前缀访问 —— 开发环境由 proxy.conf.json 转发，
 * 生产环境由 Nginx 反代到后端（后端未开放浏览器跨域）。
 * 统一解包 { code, data, message } 响应，写接口自动附加 JWT Bearer。
 */
@Injectable({ providedIn: 'root' })
export class KbApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(KbAuthService);
  private readonly base = '/api/kb';

  // ============ 首页 ============
  getRecommendations(): Observable<RecommendItem[]> {
    return this.get<RecommendItem[]>('/home/recommendations');
  }

  getLatest(): Observable<LatestItem[]> {
    return this.get<LatestItem[]>('/home/latest');
  }

  getQuickQueries(): Observable<string[]> {
    return this.get<string[]>('/home/quick-queries');
  }

  getQuickLinks(): Observable<{ title: string; icon: string; jump: string }[]> {
    return this.get<{ title: string; icon: string; jump: string }[]>('/home/quick-links');
  }

  // ============ 检索 ============
  search(query: SearchQuery): Observable<SearchResponse> {
    let params = new HttpParams().set('q', query.q).set('sort', query.sort ?? 'relevance');
    for (const key of ['kind', 'source', 'clearance'] as const) {
      for (const value of query[key] ?? []) params = params.append(key, value);
    }
    return this.get<SearchResponse>('/search/results', params);
  }

  getFacets(): Observable<FacetDef[]> {
    return this.get<FacetDef[]>('/search/facets');
  }

  // ============ 目录 ============
  getDirectoryNodes(): Observable<DirectoryNode[]> {
    return this.get<DirectoryNode[]>('/directory/nodes');
  }

  getDirectoryItems(kind?: string): Observable<DirectoryItem[]> {
    const params = kind && kind !== '全部' ? new HttpParams().set('kind', kind) : undefined;
    return this.get<DirectoryItem[]>('/directory/items', params);
  }

  getDirectoryFilters(): Observable<string[]> {
    return this.get<string[]>('/directory/filters');
  }

  // ============ 预览 ============
  getPreviewMeta(): Observable<PreviewMeta[]> {
    return this.get<PreviewMeta[]>('/preview/meta');
  }

  getRelated(): Observable<string[]> {
    return this.get<string[]>('/preview/related');
  }

  getPreviewContent(title?: string): Observable<string[]> {
    const params = title ? new HttpParams().set('title', title) : undefined;
    return this.get<string[]>('/preview/content', params);
  }

  requestDownload(title: string): Observable<DownloadTicket> {
    return this.postWithAuth<DownloadTicket>('/preview/download', { title });
  }

  // ============ 权限 ============
  getScopes(): Observable<GrantScope[]> {
    return this.get<GrantScope[]>('/permission/scopes');
  }

  getGrants(query?: { scopeId?: string; type?: string; q?: string }): Observable<GrantItem[]> {
    let params = new HttpParams();
    if (query?.scopeId) params = params.set('scopeId', query.scopeId);
    if (query?.type && query.type !== 'all') params = params.set('type', query.type);
    if (query?.q) params = params.set('q', query.q);
    return this.get<GrantItem[]>('/permission/grants', params);
  }

  getGrantFilters(): Observable<{ label: string; value: string }[]> {
    return this.get<{ label: string; value: string }[]>('/permission/grant-filters');
  }

  getRuleDimensions(): Observable<RuleDimension[]> {
    return this.get<RuleDimension[]>('/permission/rule-dimensions');
  }

  getPermissionRules(): Observable<string[]> {
    return this.get<string[]>('/permission/rules');
  }

  getRoles(): Observable<string[]> {
    return this.get<string[]>('/permission/roles');
  }

  getMatrix(): Observable<MatrixRow[]> {
    return this.get<MatrixRow[]>('/permission/matrix');
  }

  getApprovals(): Observable<ApprovalItem[]> {
    return this.get<ApprovalItem[]>('/permission/approvals');
  }

  getAuditLogs(): Observable<AuditLog[]> {
    return this.get<AuditLog[]>('/permission/audit-logs');
  }

  createGrant(dto: CreateGrantDto): Observable<GrantItem> {
    return this.postWithAuth<GrantItem>('/permission/grants', dto);
  }

  removeGrant(name: string): Observable<{ name: string }> {
    return this.deleteWithAuth<{ name: string }>(`/permission/grants/${encodeURIComponent(name)}`);
  }

  simulate(user: string, title: string): Observable<SimulationResult> {
    return this.postWithAuth<SimulationResult>('/permission/simulate', { user, title });
  }

  // ============ 组织 ============
  getOrgNodes(): Observable<OrgNode[]> {
    return this.get<OrgNode[]>('/organization/nodes');
  }

  getOrgMembers(query?: { q?: string }): Observable<MembersResponse> {
    let params = new HttpParams();
    if (query?.q) params = params.set('q', query.q);
    return this.get<MembersResponse>('/organization/members', params);
  }

  getOrgMetrics(): Observable<Metric[]> {
    return this.get<Metric[]>('/organization/metrics');
  }

  syncOrg(): Observable<{ synced: number; time: string }> {
    return this.postWithAuth<{ synced: number; time: string }>('/organization/sync', {});
  }

  // ============ 收藏 ============
  getFavorites(): Observable<string[]> {
    return this.get<{ items: string[] }>('/favorites').pipe(
      map((res) => (Array.isArray(res?.items) ? res.items : [])),
    );
  }

  toggleFavorite(id: string): Observable<{ id: string; favorited: boolean; items: string[] }> {
    return this.postWithAuth<{ id: string; favorited: boolean; items: string[] }>('/favorites', { id });
  }

  removeFavorite(id: string): Observable<{ id: string; favorited: boolean; items: string[] }> {
    return this.deleteWithAuth<{ id: string; favorited: boolean; items: string[] }>(`/favorites/${encodeURIComponent(id)}`);
  }

  // ============ 底层请求 ============
  private get<T>(path: string, params?: HttpParams): Observable<T> {
    return this.http.get<ApiEnvelope<T> | T>(`${this.base}${path}`, { params }).pipe(
      map((res) => this.unwrap(res)),
      catchError((err) => throwError(() => new Error(this.extractMessage(err)))),
    );
  }

  private postWithAuth<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<ApiEnvelope<T> | T>(`${this.base}${path}`, body, { headers: this.authHeaders() }).pipe(
      map((res) => this.unwrap(res)),
      catchError((err) => throwError(() => new Error(this.extractMessage(err)))),
    );
  }

  private deleteWithAuth<T>(path: string): Observable<T> {
    return this.http.delete<ApiEnvelope<T> | T>(`${this.base}${path}`, { headers: this.authHeaders() }).pipe(
      map((res) => this.unwrap(res)),
      catchError((err) => throwError(() => new Error(this.extractMessage(err)))),
    );
  }

  private authHeaders(): HttpHeaders {
    const token = this.auth.getToken();
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }

  /** 兼容包装响应与裸数据响应 */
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
}
