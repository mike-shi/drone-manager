import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbApiService } from '../../data/kb-api.service';
import type { RecommendItem, LatestItem } from '../../data/kb-mock.data';

@Component({
  selector: 'app-kb-home',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './home.component.html',
})
export class HomeComponent implements OnInit {
  readonly ui = inject(KbUiService);
  private readonly router = inject(Router);
  private readonly api = inject(KbApiService);

  recommendations: RecommendItem[] = [];
  latestItems: LatestItem[] = [];
  quickLinks: { title: string; icon: string; jump: string }[] = [];
  quickQueries: string[] = [];
  keyword = '';

  ngOnInit(): void {
    forkJoin({
      rec: this.api.getRecommendations().pipe(catchError(() => of([] as RecommendItem[]))),
      latest: this.api.getLatest().pipe(catchError(() => of([] as LatestItem[]))),
      links: this.api.getQuickLinks().pipe(catchError(() => of([] as { title: string; icon: string; jump: string }[]))),
      queries: this.api.getQuickQueries().pipe(catchError(() => of([] as string[]))),
    }).subscribe({
      next: ({ rec, latest, links, queries }) => {
        this.recommendations = rec;
        this.latestItems = latest;
        this.quickLinks = links;
        this.quickQueries = queries;
        if (!rec.length && !latest.length) {
          this.ui.showToast('首页数据加载失败，请稍后刷新重试');
        }
      },
    });
  }

  submitSearch(): void {
    this.openSearch(this.keyword.trim() || '差旅费报销标准');
  }

  quickSearch(query: string): void {
    this.keyword = query;
    this.openSearch(query);
  }

  onQuickLink(jump: string): void {
    void this.router.navigate(['/kb/directory'], { queryParams: { q: jump } });
  }

  openPreview(title?: string): void {
    if (!title) {
      void this.router.navigate(['/kb/preview']);
      return;
    }
    void this.router.navigate(['/kb/preview'], { queryParams: { title } });
  }

  goDirectory(): void {
    void this.router.navigate(['/kb/directory']);
  }

  refreshRecommend(): void {
    this.api.getRecommendations().subscribe({
      next: (items) => {
        this.recommendations = items;
        this.ui.showToast('推荐已根据您的反馈重新计算');
      },
      error: (err: Error) => this.ui.showToast(err.message),
    });
  }

  private openSearch(query: string): void {
    void this.router.navigate(['/kb/search'], { queryParams: { q: query } });
  }
}
