import { Injectable, inject } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { KbAuthService } from '../data/kb-auth.service';
import { KbUiService } from '../shared/kb-ui.service';

/**
 * 权限拦截器：任何 /api 请求返回 401/403 时，清理失效登录态并跳转登录页。
 *
 * 401 —— token 缺失/过期，清除本地 token；
 * 403 —— 已登录但无权限，保留 token（换个有权限的账号登录即可覆盖），但仍跳登录页。
 *
 * 以下情况不跳转，避免死循环或吞掉正常业务错误：
 *  - 登录/注册接口自身的 401/403（密码错误等，需由登录页展示错误）；
 *  - 当前已在登录/注册页；
 *  - 非 /api 请求（静态资源等）。
 */
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private readonly auth = inject(KbAuthService);
  private readonly router = inject(Router);
  private readonly ui = inject(KbUiService);

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(req).pipe(
      catchError((err: unknown) => {
        if (err instanceof HttpErrorResponse && this.shouldRedirect(req, err)) {
          const isUnauthorized = err.status === 401;
          console.log(isUnauthorized)
          if (isUnauthorized) this.auth.clearToken();
          const message = isUnauthorized
            ? '登录已失效，请重新登录'
            : '当前账号无访问权限，请重新登录';
          this.ui.showToast(message);
          this.router.navigate(['/login'], {queryParams: { returnUrl: this.router.url }});
        }
        // 继续抛出，保留各服务既有的错误提示与加载状态处理
        return throwError(() => err);
      }),
    );
  }

  private shouldRedirect(req: HttpRequest<unknown>, err: HttpErrorResponse): boolean {
    if (err.status !== 401 && err.status !== 403) return false;
    if (!req.url.startsWith('/api/')) return false;
    if (req.url.includes('/user/login') || req.url.includes('/user/register')) return false;

    const url = this.router.url.split('?')[0];
    return url !== '/login' && url !== '/register';
  }
}
