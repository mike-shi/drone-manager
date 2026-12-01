import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { KbUiService } from '../../shared/kb-ui.service';
import {
  APPROVAL_ITEMS, AUDIT_LOGS, GRANT_FILTERS, GRANT_ITEMS, GRANT_SCOPES,
  MATRIX_ROLES, MATRIX_ROWS, PERMISSION_RULES, RULE_DIMENSIONS,
  GrantItem, GrantScope,
} from '../../data/kb-mock.data';

type PermissionTab = 'allocation' | 'rules' | 'matrix' | 'approval';

@Component({
  selector: 'app-kb-permission',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './permission.component.html',
})
export class PermissionComponent {
  readonly ui = inject(KbUiService);

  readonly tabs: { key: PermissionTab; label: string; icon: string }[] = [
    { key: 'allocation', label: '权限分配', icon: 'shield' },
    { key: 'rules', label: '继承与规则', icon: 'layers' },
    { key: 'matrix', label: '角色矩阵', icon: 'grid' },
    { key: 'approval', label: '审批与审计', icon: 'history' },
  ];

  readonly scopes: GrantScope[] = GRANT_SCOPES;
  readonly grantFilters = GRANT_FILTERS;
  readonly ruleDimensions = RULE_DIMENSIONS;
  readonly permissionRules = PERMISSION_RULES;
  readonly matrixRoles = MATRIX_ROLES;
  readonly matrixRows = MATRIX_ROWS;
  readonly approvalItems = APPROVAL_ITEMS;
  readonly auditLogs = AUDIT_LOGS;

  activeTab: PermissionTab = 'allocation';
  activeScope: GrantScope = GRANT_SCOPES.find((s) => s.active) ?? GRANT_SCOPES[0];
  activeGrantFilter = 'all';
  grantSearch = '';
  scopeSearch = '';
  grants: GrantItem[] = [...GRANT_ITEMS];

  // 新增授权抽屉
  grantDrawerOpen = false;
  objectType = 'org';
  grantActions: string[] = ['查看', '检索', '预览'];
  grantClearance = '内部';
  grantExpiry = '长期有效';

  readonly actionOptions = ['查看', '检索', '预览', '下载', '管理', '获取片段'];

  switchTab(tab: PermissionTab): void {
    this.activeTab = tab;
  }

  selectScope(scope: GrantScope): void {
    this.activeScope = scope;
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
    this.ui.showToast('授权列表已刷新，当前没有权限冲突');
  }

  simulate(): void {
    this.ui.showToast('权限模拟器已载入：当前可模拟组织、角色与密级组合后的可见范围');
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
    const labelMap: Record<string, string> = { org: '组织', role: '角色', user: '个人', team: '团队', app: '应用' };
    const type = this.objectType;
    this.grants = [
      {
        name: `新增${labelMap[type]}授权`,
        sub: `${this.activeScope.title} · 新建`,
        type,
        typeLabel: labelMap[type],
        icon: type === 'org' ? 'building' : type === 'role' ? 'shield' : type === 'team' ? 'team' : type === 'app' ? 'grid' : '',
        avatarCls: `object-${type === 'team' ? 'team' : type === 'app' ? 'app' : type}`,
        actions: [...this.grantActions],
        clearance: this.grantClearance,
        clearanceCls: 'tag-warning',
        inherit: '不继承',
        expiry: this.grantExpiry,
        status: '生效中',
        statusCls: 'tag-success',
      },
      ...this.grants,
    ];
    this.grantDrawerOpen = false;
    this.ui.showToast(`已在「${this.activeScope.title}」新增授权，权限即时生效`);
  }

  editGrant(item: GrantItem): void {
    this.ui.showToast(`编辑授权：${item.name}（表单将在后续批次开放）`);
  }

  revokeGrant(item: GrantItem): void {
    this.ui.showToast(`已发起收回「${item.name}」授权申请，需审批后生效`);
  }

  viewAudit(): void {
    this.ui.showToast('审计日志已加载：操作人、对象、变更前后值与结果均可追溯');
  }

  exportAudit(): void {
    this.ui.showToast('已导出最近 7 天的授权审计记录');
  }
}
