import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { KbAuthService } from '../data/kb-auth.service';

/**
 * 登录态守卫：未登录访问受保护路由时，跳转到登录页。
 * 通过 queryParams.returnUrl 记录来源，登录后原路返回。
 * 供 KB_ROUTES 的 shell 父路由使用，覆盖全部子页面。
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(KbAuthService);
  const router = inject(Router);

  if (auth.getToken()) return true;

  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url },
  });
};
