import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbApiService } from '../../data/kb-api.service';
import type { PreviewMeta } from '../../data/kb-mock.data';

@Component({
  selector: 'app-kb-preview',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './preview.component.html',
})
export class PreviewComponent implements OnInit {
  readonly ui = inject(KbUiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(KbApiService);

  meta: PreviewMeta[] = [];
  related: string[] = [];
  contentLines: string[] = [];

  title = '集团差旅费用管理办法（2026 版）';
  favorited = false;

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap.get('title');
    if (q) this.title = q;

    forkJoin({
      meta: this.api.getPreviewMeta().pipe(catchError(() => of([] as PreviewMeta[]))),
      related: this.api.getRelated().pipe(catchError(() => of([] as string[]))),
      content: this.api.getPreviewContent(this.title).pipe(catchError(() => of([] as string[]))),
    }).subscribe({
      next: ({ meta, related, content }) => {
        this.meta = meta;
        this.related = related;
        this.contentLines = content;
        if (!meta.length) this.ui.showToast('知识信息加载失败，请稍后刷新重试');
      },
    });
  }

  isTravelPolicy(): boolean {
    return this.title.includes('差旅');
  }

  toggleFavorite(): void {
    if (this.favorited) {
      this.api.removeFavorite(this.title).subscribe({
        next: () => { this.favorited = false; this.ui.showToast('已取消收藏'); },
        error: (err: Error) => this.ui.showToast(err.message),
      });
    } else {
      this.api.toggleFavorite(this.title).subscribe({
        next: () => { this.favorited = true; this.ui.showToast('已加入我的收藏'); },
        error: (err: Error) => this.ui.showToast(err.message),
      });
    }
  }

  download(): void {
    this.api.requestDownload(this.title).subscribe({
      next: (ticket) => {
        const minutes = Math.max(1, Math.round((ticket.expiresAt - Date.now()) / 60000));
        this.ui.showToast(`已签发下载凭证，链接 ${minutes} 分钟内有效`);
      },
      error: (err: Error) => this.ui.showToast(err.message),
    });
  }

  share(): void {
    this.ui.showToast('分享链接已复制（原型演示）');
  }

  openRelated(title: string): void {
    void this.router.navigate(['/kb/preview'], { queryParams: { title } });
  }

  goDirectory(): void {
    void this.router.navigate(['/kb/directory']);
  }
}
