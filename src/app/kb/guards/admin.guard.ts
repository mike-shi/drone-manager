import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { KbAuthService } from '../data/kb-auth.service';

/**
 * 管理员守卫：访问审核中心等管理员路由时校验角色。
 * 未登录或无管理员权限均跳转到登录页，并携带 returnUrl 便于登录后返回。
 */
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(KbAuthService);
  const router = inject(Router);

  if (auth.getToken() && auth.getRole() === 'admin') return true;

  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url },
  });
};
