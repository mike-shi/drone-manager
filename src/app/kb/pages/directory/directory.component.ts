import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { KbUiService } from '../../shared/kb-ui.service';
import {
  DIRECTORY_NODES, DIRECTORY_ITEMS, DIRECTORY_FILTERS,
  DirectoryNode, DirectoryItem,
} from '../../data/kb-mock.data';

interface VisibleNode { node: DirectoryNode; depth: number; }

@Component({
  selector: 'app-kb-directory',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './directory.component.html',
})
export class DirectoryComponent {
  readonly ui = inject(KbUiService);
  private readonly router = inject(Router);

  readonly nodes: DirectoryNode[] = DIRECTORY_NODES.map((n) => ({ ...n }));
  readonly items = DIRECTORY_ITEMS;
  readonly filters = DIRECTORY_FILTERS;

  filterText = '';
  activeKind = '全部';
  sortBy = '最近更新';
  selectedId = 'root';
  favorites = new Set<string>();

  get selectedNode(): DirectoryNode {
    return this.nodes.find((n) => n.id === this.selectedId) ?? this.nodes[0];
  }

  get visibleNodes(): VisibleNode[] {
    const result: VisibleNode[] = [];
    const keyword = this.filterText.trim();

    if (keyword) {
      // 筛选模式：扁平展示所有命中节点（忽略折叠状态与层级）
      for (const node of this.nodes) {
        if (node.title.includes(keyword)) result.push({ node, depth: 0 });
      }
      return result;
    }

    // 目录模式：按层级递归，折叠节点不展开子节点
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
