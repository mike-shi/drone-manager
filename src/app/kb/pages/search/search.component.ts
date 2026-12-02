import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbApiService, FacetDef, SearchQuery } from '../../data/kb-api.service';
import type { SearchResult } from '../../data/kb-mock.data';

const SORT_MAP: Record<string, SearchQuery['sort']> = {
  '按相关度': 'relevance',
  '按更新时间': 'updated',
  '按权威等级': 'authority',
};

@Component({
  selector: 'app-kb-search',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './search.component.html',
})
export class SearchComponent implements OnInit {
  readonly ui = inject(KbUiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly api = inject(KbApiService);

  facets: FacetDef[] = [];
  results: SearchResult[] = [];
  total = 0;
  loading = true;

  keyword = '';
  sortBy = '按相关度';
  selected: Record<string, string[]> = { kind: [], source: [], clearance: [], time: [] };
  singleTime = '不限';
  favorites = new Set<string>();

  ngOnInit(): void {
    this.keyword = this.route.snapshot.queryParamMap.get('q') || '差旅费报销标准';
    forkJoin({
      facets: this.api.getFacets().pipe(catchError(() => of([] as FacetDef[]))),
      results: this.api.search({ q: this.keyword }).pipe(
        catchError(() => of({ items: [] as SearchResult[], total: 0, keyword: this.keyword })),
      ),
    }).subscribe({
      next: ({ facets, results }) => {
        this.facets = facets;
        this.applyResults(results.items, results.total);
      },
    });
  }

  /** 后端已完成 HTML 转义与 <mark> 高亮，直接信任渲染 */
  serverHtml(snippet: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(snippet);
  }

  get isEmpty(): boolean {
    return !this.loading && this.results.length === 0;
  }

  toggleFacet(facet: FacetDef, value: string): void {
    if (!facet.multi) {
      this.singleTime = value;
      return;
    }
    const values = this.selected[facet.key] || (this.selected[facet.key] = []);
    const index = values.indexOf(value);
    if (index >= 0) values.splice(index, 1);
    else values.push(value);
    this.runSearch();
  }

  isFacetChecked(facet: FacetDef, value: string): boolean {
    return facet.multi ? (this.selected[facet.key] || []).includes(value) : this.singleTime === value;
  }

  onSortChange(): void {
    this.runSearch();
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

  doSearch(): void {
    this.runSearch();
  }

  openPreview(title: string): void {
    void this.router.navigate(['/kb/preview'], { queryParams: { title } });
  }

  browseDirectory(): void {
    void this.router.navigate(['/kb/directory']);
  }

  private runSearch(): void {
    this.loading = true;
    this.api.search({
      q: this.keyword.trim() || '差旅费报销标准',
      kind: this.selected['kind'],
      source: this.selected['source'],
      clearance: this.selected['clearance'],
      sort: SORT_MAP[this.sortBy] ?? 'relevance',
    }).subscribe({
      next: (res) => {
        this.applyResults(res.items, res.total);
        this.ui.showToast(`已检索「${res.keyword}」，找到 ${res.total} 条结果`);
      },
      error: (err: Error) => {
        this.loading = false;
        this.results = [];
        this.total = 0;
        this.ui.showToast(err.message);
      },
    });
  }

  private applyResults(items: SearchResult[], total: number): void {
    this.results = items;
    this.total = total;
    this.loading = false;
  }
}
