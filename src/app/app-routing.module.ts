import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SceneComponent } from './modules/scene/scene.component';
import { TrajectoryComponent } from './modules/trajectory/trajectory.component';
import { InfrastructureComponent } from './modules/infrastructure/infrastructure.component';

const routes: Routes = [
  { path: '', redirectTo: 'kb', pathMatch: 'full' },
  {
    path: 'login',
    title: '登录 · 集团知识中心',
    loadComponent: () => import('./kb/pages/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    title: '注册 · 集团知识中心',
    data: { mode: 'register' },
    loadComponent: () => import('./kb/pages/login/login.component').then((m) => m.LoginComponent),
  },
  { path: 'kb', loadChildren: () => import('./kb/kb.routes').then((m) => m.KB_ROUTES) },
  { path: 'ai-asset',
    loadChildren: () => import('./asset-ai/asset-ai.module').then( m => m.AssetAiModule)},
  // { path: 'scene', component: SceneComponent },
  // { path: 'trajectory', component: TrajectoryComponent },
  // { path: 'infrastructure', component: InfrastructureComponent },
  { path: '**', redirectTo: 'kb' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
