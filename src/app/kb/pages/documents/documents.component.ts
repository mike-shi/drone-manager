import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbDocumentService } from '../../data/kb-document.service';
import {
  KbDocument, KbDocumentStats, KbSubmitDto, STATUS_CLASSES, STATUS_LABELS,
} from '../../data/kb-document.types';
import {NzSelectModule} from "ng-zorro-antd/select";

@Component({
  selector: 'app-kb-documents',
  standalone: true,
  imports: [CommonModule, FormsModule, NzSelectModule],
  templateUrl: './documents.component.html',
})
export class DocumentsComponent implements OnInit {
  readonly ui = inject(KbUiService);
  readonly docs = inject(KbDocumentService);
  private readonly router = inject(Router);

  items: KbDocument[] = [];
  stats: KbDocumentStats = { pending: 0, published: 0, rejected: 0, draft: 0, pendingOverdue: 0 };
  filter = 'all';
  searchText = '';

  readonly statusLabels = STATUS_LABELS;
  readonly statusClasses = STATUS_CLASSES;

  ngOnInit(): void {
    this.docs.getDocuments().subscribe((items) => { this.items = items; });
    this.docs.stats$.subscribe((stats) => { this.stats = stats; });
  }

  get filtered(): KbDocument[] {
    const keyword = this.searchText.trim();
    return this.items.filter((item) => {
      const matchStatus = this.filter === 'all' || item.status === this.filter;
      const matchKeyword = !keyword || item.title.toLowerCase().includes(keyword.toLowerCase());
      return matchStatus && matchKeyword;
    });
  }

  setFilter(filter: string): void {
    this.filter = filter;
  }

  open(doc: KbDocument): void {
    void this.router.navigate(['/kb/documents/view', doc.id]);
  }

  edit(doc: KbDocument): void {
    void this.router.navigate(['/kb/documents/edit', doc.id]);
  }

  withdraw(doc: KbDocument): void {
    this.docs.withdrawDocument(doc.id).subscribe(() => {
      this.ui.showToast('已撤回申请，文档回到草稿状态');
    });
  }

  goUpload(): void {
    void this.router.navigate(['/kb/documents/upload']);
  }

  createBlank(): void {
    // const dto: KbSubmitDto = {
    //   title: '未命名文档', category: '制度规范', clearance: '内部', tags: [],
    //   summary: '', bodyHtml: '<p>（正文待补充）</p>', attachments: [], changeReason: '',
    // };
    this.router.navigate(['/kb/documents/new']);

    // this.docs.createDraft(dto).subscribe((doc) => {
    //   this.ui.showToast('已创建空白草稿');
    //   this.router.navigate(['/kb/documents/edit', doc.id]);
    // });
  }
}
