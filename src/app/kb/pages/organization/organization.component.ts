import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbApiService, Metric } from '../../data/kb-api.service';
import type { OrgNode, Member } from '../../data/kb-mock.data';

@Component({
  selector: 'app-kb-organization',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './organization.component.html',
})
export class OrganizationComponent implements OnInit {
  readonly ui = inject(KbUiService);
  private readonly api = inject(KbApiService);

  nodes: OrgNode[] = [];
  members: Member[] = [];
  metrics: Metric[] = [];

  searchText = '';
  selectedTitle = '';
  activeNode: OrgNode = {
    title: '加载中…', level: 1, count: '0', icon: 'building',
    code: '—', leader: '—', parent: '—',
  };

  ngOnInit(): void {
    forkJoin({
      nodes: this.api.getOrgNodes().pipe(catchError(() => of([] as OrgNode[]))),
      members: this.api.getOrgMembers().pipe(
        catchError(() => of({ items: [] as Member[], total: 0, page: 1, pageSize: 20 })),
      ),
      metrics: this.api.getOrgMetrics().pipe(catchError(() => of([] as Metric[]))),
    }).subscribe({
      next: ({ nodes, members, metrics }) => {
        this.nodes = nodes;
        this.members = members.items;
        this.metrics = metrics;
        this.activeNode = nodes[1] ?? nodes[0] ?? this.activeNode;
        this.selectedTitle = this.activeNode.title;
        if (!nodes.length) this.ui.showToast('组织数据加载失败，请稍后刷新重试');
      },
    });
  }

  get filteredNodes(): OrgNode[] {
    const keyword = this.searchText.trim();
    return keyword ? this.nodes.filter((n) => n.title.includes(keyword)) : this.nodes;
  }

  selectNode(node: OrgNode): void {
    this.activeNode = node;
    this.selectedTitle = node.title;
  }

  sync(): void {
    this.api.syncOrg().subscribe({
      next: (res) => {
        this.ui.showToast(`本次组织同步已完成（${res.synced} 个节点），耗时 ${res.time}`);
        this.api.getOrgMetrics().subscribe({ next: (metrics) => { this.metrics = metrics; } });
      },
      error: (err: Error) => this.ui.showToast(err.message),
    });
  }

  editOrg(): void {
    this.ui.showToast('组织编辑将在后续阶段开放');
  }

  importMember(): void {
    this.ui.showToast('成员导入功能将在后续阶段开放');
  }
}
