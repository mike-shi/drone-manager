import { Component, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbDocumentMockService } from '../../data/kb-document-mock.service';
import {
  KbAttachment, KbClearance, KbDocument, KbSubmitDto, KbVersionEvent, MOCK_ONLINE_HTML,
} from '../../data/kb-document-mock.data';

@Component({
  selector: 'app-kb-edit',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './edit.component.html',
})
export class EditComponent implements OnInit {
  readonly ui = inject(KbUiService);
  readonly docs = inject(KbDocumentMockService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly onlineHtml = MOCK_ONLINE_HTML;

  @ViewChild('editor') editorRef?: ElementRef<HTMLElement>;

  id = '';
  doc?: KbDocument;
  title = '';
  category = '';
  clearance: KbClearance = '内部';
  tagsText = '';
  bodyHtml = '';
  reason = '';
  reasonInvalid = false;
  showDiff = false;
  previewOpen = false;
  previewHtml = '';
  versions: KbVersionEvent[] = [];

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || 'd1';
    this.docs.getDocument(this.id).subscribe((doc) => {
      if (!doc) return;
      this.doc = doc;
      this.title = doc.title;
      this.category = doc.category;
      this.clearance = doc.clearance;
      this.tagsText = doc.tags.join(', ');
      this.bodyHtml = doc.bodyHtml;
      this.reason = doc.changeReason || '';
      this.versions = this.docs.getVersions(doc.id);
    });
  }

  get attachments(): KbAttachment[] {
    return this.doc?.attachments || [];
  }

  private syncBody(): void {
    if (this.editorRef) this.bodyHtml = this.editorRef.nativeElement.innerHTML;
  }

  exec(command: string): void {
    document.execCommand(command);
    this.syncBody();
  }

  validateReason(): void {
    this.reasonInvalid = !this.reason.trim();
  }

  saveDraft(): void {
    if (!this.doc) return;
    this.syncBody();
    this.docs.updateDraft(this.id, this.buildPatch());
    this.ui.showToast('草稿已保存，仅自己可见');
  }

  submit(): void {
    if (!this.doc) return;
    this.syncBody();
    this.validateReason();
    if (this.reasonInvalid) {
      this.ui.showToast('请填写变更说明后再提交');
      return;
    }
    this.docs.updateDraft(this.id, this.buildPatch());
    this.docs.submitDocument(this.id, this.reason.trim());
    this.ui.showToast('已提交审核，等待管理员处理');
    void this.router.navigate(['/kb/documents']);
  }

  preview(): void {
    this.syncBody();
    this.previewHtml = this.bodyHtml;
    this.previewOpen = true;
  }

  closePreview(): void {
    this.previewOpen = false;
  }

  addAttachment(): void {
    if (!this.doc) return;
    this.docs.addAttachment(this.id, {
      id: `file-${Date.now()}`, name: '新建附件.pdf', ext: 'PDF', sizeMB: 1.2,
      version: 'v1', addedAt: '刚刚',
    });
    this.ui.showToast('附件已加入列表');
  }

  removeAttachment(file: KbAttachment): void {
    this.docs.removeAttachment(this.id, file.id);
    this.ui.showToast('附件已移除');
  }

  goBack(): void {
    void this.router.navigate(['/kb/documents']);
  }

  private buildPatch(): KbSubmitDto {
    return {
      title: this.title.trim(),
      category: this.category,
      clearance: this.clearance,
      tags: this.tagsText.split(/[,，]/).map((t) => t.trim()).filter(Boolean),
      summary: this.doc?.summary || '',
      bodyHtml: this.bodyHtml,
      attachments: this.attachments,
      changeReason: this.reason.trim(),
    };
  }
}
