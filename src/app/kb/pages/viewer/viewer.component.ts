import { Component, HostListener, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbAuthService } from '../../data/kb-auth.service';
import { KbDocumentService } from '../../data/kb-document.service';
import {
  KbAttachment, KbDocument, KbVersionEvent, STATUS_CLASSES, STATUS_LABELS,
} from '../../data/kb-document.types';

/**
 * 文档查看页（design/viewer.html 的 Angular 落地）。
 * 按状态展示对应稿件：草稿/驳回/待审看当前稿件；已发布默认看线上版，
 * 仅当后端返回 onlineHtml 且确有修改稿时才提供「线上/提交稿」切换。
 */
@Component({
  selector: 'app-kb-viewer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './viewer.component.html',
})
export class ViewerComponent implements OnInit {
  readonly ui = inject(KbUiService);
  readonly docs = inject(KbDocumentService);
  private readonly auth = inject(KbAuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  doc: KbDocument | null = null;
  versions: KbVersionEvent[] = [];
  loading = true;
  versionMode: 'online' | 'draft' = 'online';
  progress = 0;
  busy = false;

  readonly statusLabels = STATUS_LABELS;
  readonly statusClasses = STATUS_CLASSES;

  private id = '';

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    // 列表已有缓存时先渲染，避免白屏；随后以接口结果为准
    this.doc = this.docs.documents.find((d) => d.id === this.id) ?? null;

    this.docs.getDocument(this.id).pipe(finalize(() => { this.loading = false; })).subscribe((doc) => {
      this.doc = doc;
      if (!doc) this.ui.showToast('文档不存在或无权查看');
    });
    this.docs.getVersions(this.id).subscribe((versions) => { this.versions = versions; });
  }

  /** 已发布且有修改稿，且后端提供了线上正文时才允许切换版本 */
  get canSwitchVersion(): boolean {
    const doc = this.doc;
    return !!doc && doc.status === 'published' && !!doc.publishedVersion
      && doc.draftVersion !== doc.publishedVersion && !!doc.onlineHtml;
  }

  get showingVersion(): string {
    const doc = this.doc;
    if (!doc) return '';
    if (doc.status === 'published' && this.versionMode === 'online') {
      return doc.publishedVersion || doc.draftVersion;
    }
    return doc.draftVersion;
  }

  get bodyHtml(): string {
    const doc = this.doc;
    if (!doc) return '';
    if (this.canSwitchVersion && this.versionMode === 'online') return doc.onlineHtml || '';
    return doc.bodyHtml || '';
  }

  get readerHint(): string {
    const doc = this.doc;
    if (!doc) return '';
    if (this.canSwitchVersion) {
      return this.versionMode === 'online' ? '当前展示线上已发布内容' : '当前展示待审稿件，读者暂不可见';
    }
    return doc.status === 'draft' ? '草稿内容，仅自己可见' : '当前展示提交的稿件内容';
  }

  get clearanceClass(): string {
    switch (this.doc?.clearance) {
      case '公开': return 'badge-published';
      case '机密': return 'badge-rejected';
      default: return 'badge-pending';
    }
  }

  switchVersion(mode: 'online' | 'draft'): void {
    this.versionMode = mode;
  }

  goBack(): void {
    void this.router.navigate(['/kb/documents']);
  }

  edit(): void {
    if (!this.doc) return;
    void this.router.navigate(['/kb/documents/edit', this.doc.id]);
  }

  openNotifications(): void {
    void this.router.navigate(['/kb/notifications']);
  }

  withdraw(): void {
    if (!this.doc || this.busy) return;
    this.busy = true;
    this.docs.withdrawDocument(this.doc.id).pipe(finalize(() => { this.busy = false; })).subscribe(() => {
      this.ui.showToast('已撤回申请，文档回到草稿状态');
      this.docs.getDocument(this.id).subscribe((doc) => { this.doc = doc; });
      this.docs.getVersions(this.id).subscribe((versions) => { this.versions = versions; });
    });
  }

  print(): void {
    window.print();
  }

  /** 下载附件：后端下载端点要求 JWT，用 fetch 带 token 后转 blob 下载 */
  download(attachment: KbAttachment): void {
    const url = attachment.url || `/api/kb/documents/${this.id}/attachments/${attachment.id}`;
    const token = this.auth.getToken();
    fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then(async (res) => {
        if (!res.ok) throw new Error(`下载失败（${res.status}）`);
        // 当前后端原型只保存附件元信息，下载端点返回 JSON 而非文件流；避免下载无意义的 JSON 文件
        if ((res.headers.get('content-type') || '').includes('application/json')) {
          throw new Error('后端暂未提供附件文件，仅保存了元信息');
        }
        return res.blob();
      })
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = attachment.name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(objectUrl);
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : '请稍后重试';
        this.ui.showToast(`附件下载失败：${message}`);
      });
  }

  @HostListener('window:scroll')
  onScroll(): void {
    const root = document.documentElement;
    const scrollable = root.scrollHeight - root.clientHeight;
    this.progress = scrollable > 0 ? Math.min(100, Math.max(0, (root.scrollTop / scrollable) * 100)) : 0;
  }
}
