import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';

/** 后端统一响应：登录为 { code: 200, data: { info: { token } } }，错误也可能为 NestJS 的 { message, error, statusCode } */
interface AuthResponse {
  code?: number;
  message?: string;
  data?: { info?: { token?: string } };
}

export interface LoginResult {
  token: string;
  message?: string;
}

const TOKEN_KEY = 'kb_auth_token';

/**
 * 认证接口封装。
 * 使用相对路径 /api —— 开发环境由 proxy.conf.json 转发到认证服务器，
 * 生产环境需由 Nginx/网关将 /api 代理到同一后端（后端未开放浏览器跨域）。
 */
@Injectable({ providedIn: 'root' })
export class KbAuthService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/user';

  login(mobile: string, password: string): Observable<LoginResult> {
    return this.http.post<AuthResponse>(`${this.endpoint}/login`, { mobile, password }).pipe(
      map((res) => {
        const token = res?.data?.info?.token;
        if (res?.code === 200 && token) {
          return { token, message: res.message };
        }
        throw new Error(res?.message || '登录失败，请稍后重试');
      }),
      catchError((err) => throwError(() => new Error(this.extractMessage(err)))),
    );
  }

  register(mobile: string, nickname: string, password: string, passwordRepeat: string): Observable<void> {
    return this.http.post<AuthResponse>(`${this.endpoint}/register`, {
      mobile,
      nickname,
      password,
      passwordRepeat,
    }).pipe(
      map((res) => {
        if (res?.code && ![0, 200, 201].includes(res.code)) {
          throw new Error(res.message || '注册失败，请稍后重试');
        }
      }),
      catchError((err) => throwError(() => new Error(this.extractMessage(err)))),
    );
  }

  /** 记住登录用 localStorage，否则仅当前会话有效 */
  saveToken(token: string, remember: boolean): void {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
  }

  clearToken(): void {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  }

  /** 解析 JWT payload；解析失败时返回空对象 */
  private getPayload(): { nickname?: string; role?: string } {
    const token = this.getToken();
    if (!token) return {};
    try {
      const payload = token.split('.')[1];
      const bytes = Uint8Array.from(atob(payload.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
      return JSON.parse(new TextDecoder('utf-8').decode(bytes)) as { nickname?: string; role?: string };
    } catch {
      return {};
    }
  }

  /** 从 JWT payload 读取昵称，用于登录成功提示；解析失败时返回空串 */
  getNickname(): string {
    return this.getPayload().nickname || '';
  }

  getFirstName() : string {
    return this.getPayload().nickname.charAt(0) || ''
  }

  /** 真实角色来自 JWT，前端不再提供原型期的人工切换 */
  getRole(): 'user' | 'admin' {
    return this.getPayload().role === 'admin' ? 'admin' : 'user';
  }

  private extractMessage(err: unknown): string {
    if (err instanceof Error && !(err instanceof HttpErrorResponse)) return err.message;
    if (err instanceof HttpErrorResponse) {
      const body = err.error as { message?: string | string[]; error?: string } | null;
      if (typeof body?.message === 'string' && body.message) return body.message;
      if (Array.isArray(body?.message) && body.message.length) return body.message.join('；');
      if (body?.error) return body.error;
      if (err.status === 0) return '无法连接到认证服务，请检查网络后重试';
      return `认证服务异常（${err.status}），请稍后重试`;
    }
    return '网络异常，请稍后重试';
  }
}
