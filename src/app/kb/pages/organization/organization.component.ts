import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { KbUiService } from '../../shared/kb-ui.service';
import { ORG_NODES, ORG_MEMBERS, OrgNode } from '../../data/kb-mock.data';

@Component({
  selector: 'app-kb-organization',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './organization.component.html',
})
export class OrganizationComponent {
  readonly ui = inject(KbUiService);

  readonly nodes = ORG_NODES;
  readonly members = ORG_MEMBERS;
  readonly metrics = [
    { label: '已同步组织', value: '1,286', note: '同步正常' },
    { label: '组织成员', value: '29,807', note: '覆盖 4 家二级单位' },
    { label: '虚拟团队', value: '186', note: '12 个本月新增' },
    { label: '待处理异常', value: '3', note: '需管理员确认' },
  ];

  searchText = '';
  selectedTitle = '浙江能源股份有限公司';
  activeNode: OrgNode = this.nodes[1];

  get filteredNodes(): OrgNode[] {
    const keyword = this.searchText.trim();
    return keyword ? this.nodes.filter((n) => n.title.includes(keyword)) : this.nodes;
  }

  selectNode(node: OrgNode): void {
    this.activeNode = node;
    this.selectedTitle = node.title;
  }

  sync(): void {
    this.ui.showToast('本次组织同步已完成，耗时 18 秒');
  }

  editOrg(): void {
    this.ui.showToast('组织编辑将在后续阶段开放');
  }

  importMember(): void {
    this.ui.showToast('成员导入功能将在后续阶段开放');
  }
}
