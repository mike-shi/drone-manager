import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { KbUiService } from '../../shared/kb-ui.service';
import { FACETS, SEARCH_RESULTS, SearchResult } from '../../data/kb-mock.data';

interface FacetDef {
  title: string;
  key: string;
  multi: boolean;
  options: { label: string; count?: string; value: string }[];
}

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

  readonly facets: FacetDef[] = FACETS;
  readonly allResults = SEARCH_RESULTS;

  keyword = '';
  sortBy = '按相关度';
  selected: Record<string, string[]> = { kind: [], source: [], clearance: [], time: [] };
  singleTime = '不限';
  favorites = new Set<string>();

  ngOnInit(): void {
    this.keyword = this.route.snapshot.queryParamMap.get('q') || '差旅费报销标准';
  }

  get results(): SearchResult[] {
    let list = this.allResults.filter((item) => {
      const kindOk = !this.selected['kind'].length || this.selected['kind'].includes(item.kind);
      const sourceOk = !this.selected['source'].length || this.selected['source'].includes(item.source);
      const clearanceOk = !this.selected['clearance'].length || this.selected['clearance'].includes(item.clearance);
      return kindOk && sourceOk && clearanceOk;
    });

    if (this.sortBy === '按更新时间') {
      list = [...list].sort((a, b) => b.updated.localeCompare(a.updated));
    } else if (this.sortBy === '按权威等级') {
      list = [...list].sort((a, b) => a.authority.localeCompare(b.authority));
    }
    return list;
  }

  get isEmpty(): boolean {
    return /不存在|无结果|不可见/.test(this.keyword) || this.results.length === 0;
  }

  get resultCount(): number {
    return this.isEmpty ? 0 : this.results.length === this.allResults.length ? 36 : this.results.length;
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
  }

  isFacetChecked(facet: FacetDef, value: string): boolean {
    return facet.multi ? (this.selected[facet.key] || []).includes(value) : this.singleTime === value;
  }

  highlight(snippet: string, keyword: string): SafeHtml {
    const escaped = snippet.replace(/[&<>"]/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
    }[ch] as string));
    const safeKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const html = safeKeyword
      ? escaped.replace(new RegExp(safeKeyword, 'g'), (match) => `<mark>${match}</mark>`)
      : escaped;
    return this.sanitizer.bypassSecurityTrustHtml(html);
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
    this.ui.showToast(`已检索「${this.keyword || '全部知识'}」`);
  }

  openPreview(title: string): void {
    void this.router.navigate(['/kb/preview'], { queryParams: { title } });
  }

  browseDirectory(): void {
    void this.router.navigate(['/kb/directory']);
  }
}
