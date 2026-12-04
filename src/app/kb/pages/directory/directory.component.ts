import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbApiService } from '../../data/kb-api.service';
import type { DirectoryNode, DirectoryItem } from '../../data/kb-mock.data';

interface VisibleNode { node: DirectoryNode; depth: number; }

@Component({
  selector: 'app-kb-directory',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './directory.component.html',
})
export class DirectoryComponent implements OnInit {
  readonly ui = inject(KbUiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(KbApiService);

  nodes: DirectoryNode[] = [];
  items: DirectoryItem[] = [];
  filters: string[] = [];

  filterText = '';
  activeKind = '全部';
  sortBy = '最近更新';
  selectedId = 'root';
  favorites = new Set<string>();

  ngOnInit(): void {
    forkJoin({
      nodes: this.api.getDirectoryNodes().pipe(catchError(() => of([] as DirectoryNode[]))),
      items: this.api.getDirectoryItems().pipe(catchError(() => of([] as DirectoryItem[]))),
      filters: this.api.getDirectoryFilters().pipe(catchError(() => of([] as string[]))),
    }).subscribe({
      next: ({ nodes, items, filters }) => {
        this.nodes = nodes.map((n) => ({ ...n }));
        this.items = items;
        this.filters = filters;
        if (!nodes.length) this.ui.showToast('目录数据加载失败，请稍后刷新重试');
        const q = this.route.snapshot.queryParamMap.get('q');
        if (q && filters.includes(q)) this.activeKind = q;
      },
    });
  }

  get selectedNode(): DirectoryNode {
    return this.nodes.find((n) => n.id === this.selectedId) ?? this.nodes[0] ?? {
      id: 'root', parentId: null, title: '全部知识', count: '0', crumb: '首页 / 知识目录',
    };
  }

  get visibleNodes(): VisibleNode[] {
    const result: VisibleNode[] = [];
    const keyword = this.filterText.trim();

    if (keyword) {
      for (const node of this.nodes) {
        if (node.title.includes(keyword)) result.push({ node, depth: 0 });
      }
      return result;
    }

    const walk = (parentId: string | null, depth: number): void => {
      for (const node of this.nodes.filter((n) => n.parentId === parentId)) {
        result.push({ node, depth });
        if (node.expanded) walk(node.id, depth + 1);
      }
    };
    walk(null, 0);
    return result;
  }

  hasChildren(node: DirectoryNode): boolean {
    return this.nodes.some((n) => n.parentId === node.id);
  }

  toggleExpand(node: DirectoryNode): void {
    if (!this.hasChildren(node)) return;
    node.expanded = !node.expanded;
  }

  selectNode(node: DirectoryNode): void {
    this.selectedId = node.id;
  }

  get filteredItems(): DirectoryItem[] {
    const list = this.activeKind === '全部'
      ? [...this.items]
      : this.items.filter((item) => item.kind === this.activeKind);
    if (this.sortBy === '发布时间') {
      return [...list].sort((a, b) => b.time.localeCompare(a.time));
    }
    return list;
  }

  setFilter(kind: string): void {
    this.activeKind = kind;
    this.api.getDirectoryItems(kind).subscribe({
      next: (items) => { this.items = items; },
      error: (err: Error) => this.ui.showToast(err.message),
    });
  }

  toggleFavorite(id: string): void {
    if (this.favorites.has(id)) {
      this.favorites.delete(id);
      this.ui.showToast('已取消收藏');
    } else {
      this.favorites.add(id);
      this.ui.showToast('已加入我的收藏');
    }
  }

  isFavorite(id: string): boolean {
    return this.favorites.has(id);
  }

  openPreview(title: string): void {
    void this.router.navigate(['/kb/preview'], { queryParams: { title } });
  }

  searchInDirectory(): void {
    void this.router.navigate(['/kb/search'], { queryParams: { q: '安全生产' } });
  }
}
