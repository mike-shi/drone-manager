import { Routes } from '@angular/router';
import { KbShellComponent } from './shell/kb-shell.component';

/** 知识库平台第一阶段路由（Standalone + 懒加载） */
export const KB_ROUTES: Routes = [
  {
    path: '',
    component: KbShellComponent,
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
      { path: '**', redirectTo: 'home' },
    ],
  },
];
