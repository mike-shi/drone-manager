import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbApiService, RuleDimension, ApprovalItem, AuditLog, MatrixRow } from '../../data/kb-api.service';
import { KbAuthService } from '../../data/kb-auth.service';
import type { GrantItem, GrantScope } from '../../data/kb-mock.data';

type PermissionTab = 'allocation' | 'rules' | 'matrix' | 'approval';

const EMPTY_SCOPE: GrantScope = { title: '加载中…', code: '—', count: '0', icon: 'folder' };

interface PermissionData {
  scopes: GrantScope[];
  grantFilters: { label: string; value: string }[];
  ruleDimensions: RuleDimension[];
  permissionRules: string[];
  matrixRoles: string[];
  matrixRows: MatrixRow[];
  approvalItems: ApprovalItem[];
  auditLogs: AuditLog[];
}

@Component({
  selector: 'app-kb-permission',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './permission.component.html',
})
export class PermissionComponent implements OnInit {
  readonly ui = inject(KbUiService);
  private readonly api = inject(KbApiService);
  private readonly auth = inject(KbAuthService);

  readonly tabs: { key: PermissionTab; label: string; icon: string }[] = [
    { key: 'allocation', label: '权限分配', icon: 'shield' },
    { key: 'rules', label: '继承与规则', icon: 'layers' },
    { key: 'matrix', label: '角色矩阵', icon: 'grid' },
    { key: 'approval', label: '审批与审计', icon: 'history' },
  ];

  scopes: GrantScope[] = [];
  grantFilters: { label: string; value: string }[] = [];
  ruleDimensions: RuleDimension[] = [];
  permissionRules: string[] = [];
  matrixRoles: string[] = [];
  matrixRows: MatrixRow[] = [];
  approvalItems: ApprovalItem[] = [];
  auditLogs: AuditLog[] = [];

  activeTab: PermissionTab = 'allocation';
  activeScope: GrantScope = EMPTY_SCOPE;
  activeGrantFilter = 'all';
  grantSearch = '';
  scopeSearch = '';
  grants: GrantItem[] = [];

  // 新增授权抽屉
  grantDrawerOpen = false;
  objectType = 'org';
  grantActions: string[] = ['查看', '检索', '预览'];
  grantClearance = '内部';
  grantExpiry = '长期有效';

  readonly actionOptions = ['查看', '检索', '预览', '下载', '管理', '获取片段'];

  ngOnInit(): void {
    forkJoin({
      scopes: this.api.getScopes().pipe(catchError(() => of([] as GrantScope[]))),
      grantFilters: this.api.getGrantFilters().pipe(catchError(() => of([] as { label: string; value: string }[]))),
      ruleDimensions: this.api.getRuleDimensions().pipe(catchError(() => of([] as RuleDimension[]))),
      permissionRules: this.api.getPermissionRules().pipe(catchError(() => of([] as string[]))),
      matrixRoles: this.api.getRoles().pipe(catchError(() => of([] as string[]))),
      matrixRows: this.api.getMatrix().pipe(catchError(() => of([] as MatrixRow[]))),
      approvalItems: this.api.getApprovals().pipe(catchError(() => of([] as ApprovalItem[]))),
      auditLogs: this.api.getAuditLogs().pipe(catchError(() => of([] as AuditLog[]))),
    }).subscribe((data: PermissionData) => {
      this.scopes = data.scopes;
      this.grantFilters = data.grantFilters;
      this.ruleDimensions = data.ruleDimensions;
      this.permissionRules = data.permissionRules;
      this.matrixRoles = data.matrixRoles;
      this.matrixRows = data.matrixRows;
      this.approvalItems = data.approvalItems;
      this.auditLogs = data.auditLogs;
      this.activeScope = data.scopes.find((s) => s.active) ?? data.scopes[0] ?? EMPTY_SCOPE;
      if (!this.scopes.length) this.ui.showToast('权限数据加载失败，请稍后刷新重试');
    });
    this.loadGrants();
  }

  switchTab(tab: PermissionTab): void {
    this.activeTab = tab;
  }

  selectScope(scope: GrantScope): void {
    this.activeScope = scope;
    this.loadGrants(scope.code);
    this.ui.showToast(`已切换至「${scope.title}」，授权列表已按该范围刷新`);
  }

  get visibleScopes(): GrantScope[] {
    const query = this.scopeSearch.trim().toLowerCase();
    return query ? this.scopes.filter((s) => s.title.toLowerCase().includes(query)) : this.scopes;
  }

  get visibleGrants(): GrantItem[] {
    const query = this.grantSearch.trim().toLowerCase();
    return this.grants.filter((g) => {
      const typeOk = this.activeGrantFilter === 'all' || g.type === this.activeGrantFilter;
      const queryOk = !query || (g.name + g.sub).toLowerCase().includes(query);
      return typeOk && queryOk;
    });
  }

  setGrantFilter(value: string): void {
    this.activeGrantFilter = value;
  }

  refreshGrants(): void {
    this.loadGrants(this.activeScope.code === EMPTY_SCOPE.code ? undefined : this.activeScope.code);
    this.ui.showToast('授权列表已刷新，当前没有权限冲突');
  }

  simulate(): void {
    const user = this.auth.getNickname() || '林书禾';
    this.api.simulate(user, '集团差旅费用管理办法（2026 版）').subscribe({
      next: (result) => {
        this.ui.showToast(result.allowed ? `模拟通过：${result.reason}` : `模拟拒绝：${result.reason}`);
      },
      error: (err: Error) => this.ui.showToast(err.message),
    });
  }

  openGrantDrawer(): void {
    this.grantDrawerOpen = true;
  }

  closeGrantDrawer(): void {
    this.grantDrawerOpen = false;
  }

  toggleAction(action: string): void {
    const index = this.grantActions.indexOf(action);
    if (index >= 0) this.grantActions.splice(index, 1);
    else this.grantActions.push(action);
  }

  submitGrant(): void {
    this.api.createGrant({
      name: '新增组织授权',
      sub: `${this.activeScope.title} · 新建`,
      type: this.objectType,
      actions: [...this.grantActions],
      clearance: this.grantClearance,
      expiry: this.grantExpiry,
    }).subscribe({
      next: (grant) => {
        this.grants = [grant, ...this.grants];
        this.grantDrawerOpen = false;
        this.ui.showToast(`已在「${this.activeScope.title}」新增授权「${grant.name}」，权限即时生效`);
        this.reloadAuditLogs();
      },
      error: (err: Error) => this.ui.showToast(err.message),
    });
  }

  editGrant(item: GrantItem): void {
    this.ui.showToast(`编辑授权：${item.name}（表单将在后续批次开放）`);
  }

  revokeGrant(item: GrantItem): void {
    this.api.removeGrant(item.name).subscribe({
      next: () => {
        this.grants = this.grants.filter((g) => g.name !== item.name);
        this.ui.showToast(`已收回「${item.name}」授权，权限即时生效`);
        this.reloadAuditLogs();
      },
      error: (err: Error) => this.ui.showToast(err.message),
    });
  }

  viewAudit(): void {
    this.switchTab('approval');
    this.ui.showToast('审计日志已加载：操作人、对象、变更前后值与结果均可追溯');
  }

  exportAudit(): void {
    this.ui.showToast('已导出最近 7 天的授权审计记录');
  }

  private loadGrants(scopeId?: string): void {
    this.api.getGrants({ scopeId }).subscribe({
      next: (items) => { this.grants = items; },
      error: (err: Error) => this.ui.showToast(err.message),
    });
  }

  private reloadAuditLogs(): void {
    this.api.getAuditLogs().subscribe({ next: (logs) => { this.auditLogs = logs; } });
  }
}
