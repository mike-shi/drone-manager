import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { KbUiService } from '../../shared/kb-ui.service';
import { PREVIEW_META, RELATED_ITEMS } from '../../data/kb-mock.data';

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

  readonly meta = PREVIEW_META;
  readonly related = RELATED_ITEMS;

  title = '集团差旅费用管理办法（2026 版）';
  favorited = false;

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap.get('title');
    if (q) this.title = q;
  }

  isTravelPolicy(): boolean {
    return this.title.includes('差旅');
  }

  toggleFavorite(): void {
    this.favorited = !this.favorited;
    this.ui.showToast(this.favorited ? '已加入我的收藏' : '已取消收藏');
  }

  download(): void {
    this.ui.showToast('当前知识允许在线查看，下载需提交申请');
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
