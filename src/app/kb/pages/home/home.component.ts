import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { KbUiService } from '../../shared/kb-ui.service';
import { LATEST_ITEMS, QUICK_LINKS, QUICK_QUERIES, RECOMMENDATIONS } from '../../data/kb-mock.data';

@Component({
  selector: 'app-kb-home',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './home.component.html',
})
export class HomeComponent {
  readonly ui = inject(KbUiService);
  private readonly router = inject(Router);

  readonly recommendations = RECOMMENDATIONS;
  readonly latestItems = LATEST_ITEMS;
  readonly quickLinks = QUICK_LINKS;
  readonly quickQueries = QUICK_QUERIES;
  keyword = '';

  submitSearch(): void {
    this.openSearch(this.keyword.trim() || '差旅费报销标准');
  }

  quickSearch(query: string): void {
    this.keyword = query;
    this.openSearch(query);
  }

  onQuickLink(jump: string): void {
    this.ui.showToast(`「${jump}」目录页将在后续批次实现`);
  }

  openPreview(title?: string): void {
    this.ui.showToast(title ? `知识预览：${title}（预览页将在后续批次实现）` : '知识预览页将在后续批次实现');
  }

  refreshRecommend(): void {
    this.ui.showToast('推荐已根据您的反馈重新计算');
  }

  private openSearch(query: string): void {
    void this.router.navigate(['/kb/search'], { queryParams: { q: query } });
  }
}
