import { Routes } from '@angular/router';
import { KbShellComponent } from './shell/kb-shell.component';
import { authGuard } from './guards/auth.guard';
import { adminGuard } from './guards/admin.guard';

/** 知识库平台路由（Standalone + 懒加载），父路由统一要求登录态 */
export const KB_ROUTES: Routes = [
  {
    path: '',
    component: KbShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      {
        path: 'home',
        title: '首页 · 集团知识中心',
        loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent),
      },
      {
        path: 'directory',
        title: '知识目录 · 集团知识中心',
        loadComponent: () => import('./pages/directory/directory.component').then((m) => m.DirectoryComponent),
      },
      {
        path: 'search',
        title: '统一检索 · 集团知识中心',
        loadComponent: () => import('./pages/search/search.component').then((m) => m.SearchComponent),
      },
      {
        path: 'preview',
        title: '知识预览 · 集团知识中心',
        loadComponent: () => import('./pages/preview/preview.component').then((m) => m.PreviewComponent),
      },
      {
        path: 'organization',
        title: '身份与组织 · 集团知识中心',
        loadComponent: () => import('./pages/organization/organization.component').then((m) => m.OrganizationComponent),
      },
      {
        path: 'permission',
        title: '权限中心 · 集团知识中心',
        loadComponent: () => import('./pages/permission/permission.component').then((m) => m.PermissionComponent),
      },
      {
        path: 'documents',
        title: '我的文档 · 集团知识中心',
        loadComponent: () => import('./pages/documents/documents.component').then((m) => m.DocumentsComponent),
      },
      {
        path: 'documents/upload',
        title: '上传文档 · 集团知识中心',
        loadComponent: () => import('./pages/upload/upload.component').then((m) => m.UploadComponent),
      },
      {
        path: 'documents/view/:id',
        title: '文档查看 · 集团知识中心',
        loadComponent: () => import('./pages/viewer/viewer.component').then((m) => m.ViewerComponent),
      },
      {
        path: 'documents/edit/:id',
        title: '编辑文档 · 集团知识中心',
        loadComponent: () => import('./pages/edit/edit.component').then((m) => m.EditComponent),
      },
      {
        path: 'documents/new',
        title: '新建文档 · 集团知识中心',
        loadComponent: () => import('./pages/edit/edit.component').then((m) => m.EditComponent),
      },
      {
        path: 'review',
        title: '审核中心 · 集团知识中心',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/review/review.component').then((m) => m.ReviewComponent),
      },
      {
        path: 'review/:id',
        title: '审核详情 · 集团知识中心',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/review-detail/review-detail.component').then((m) => m.ReviewDetailComponent),
      },
      {
        path: 'notifications',
        title: '通知中心 · 集团知识中心',
        loadComponent: () => import('./pages/notifications/notifications.component').then((m) => m.NotificationsComponent),
      },
      { path: '**', redirectTo: 'home' },
    ],
  },
];
