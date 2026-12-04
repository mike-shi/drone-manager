import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbDocumentMockService } from '../../data/kb-document-mock.service';
import { KbAttachment, KbClearance, KbSubmitDto } from '../../data/kb-document-mock.data';

@Component({
  selector: 'app-kb-upload',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './upload.component.html',
})
export class UploadComponent {
  readonly ui = inject(KbUiService);
  readonly docs = inject(KbDocumentMockService);
  private readonly router = inject(Router);

  title = '';
  category = '';
  clearance: KbClearance = '内部';
  summary = '';
  tagsText = '';
  bodyHtml = '<p>（正文待补充）</p>';
  attachments: KbAttachment[] = [
    { id: 'seed-1', name: '低空空域管理规范_2026.pdf', ext: 'PDF', sizeMB: 4.2, version: 'v1', addedAt: '刚刚' },
  ];

  titleInvalid = false;
  categoryInvalid = false;
  step = 1;

  validateTitle(): void {
    this.titleInvalid = !this.title.trim();
  }

  validateCategory(): void {
    this.categoryInvalid = !this.category;
  }

  addFile(): void {
    const index = this.attachments.length + 1;
    this.attachments = [
      ...this.attachments,
      {
        id: `file-${Date.now()}-${index}`,
        name: `新建附件_${index}.pdf`,
        ext: 'PDF',
        sizeMB: 1.2,
        version: 'v1',
        addedAt: '刚刚',
      },
    ];
    this.step = 2;
    this.ui.showToast('文件已添加');
  }

  removeFile(file: KbAttachment): void {
    this.attachments = this.attachments.filter((a) => a.id !== file.id);
  }

  goBack(): void {
    void this.router.navigate(['/kb/documents']);
  }

  saveDraft(): void {
    const dto = this.buildDto();
    this.docs.createDraft(dto);
    this.ui.showToast('草稿已保存，仅自己可见');
    void this.router.navigate(['/kb/documents']);
  }

  submit(): void {
    this.validateTitle();
    this.validateCategory();
    if (this.titleInvalid || this.categoryInvalid) {
      this.ui.showToast('请补全标题和分类后再提交');
      return;
    }
    const doc = this.docs.createDraft(this.buildDto());
    this.docs.submitDocument(doc.id, '新上传文档，请审核。');
    this.step = 3;
    this.ui.showToast('已提交审核，等待管理员处理');
    void this.router.navigate(['/kb/documents']);
  }

  private buildDto(): KbSubmitDto {
    return {
      title: this.title.trim() || '未命名文档',
      category: this.category || '制度规范',
      clearance: this.clearance,
      tags: this.tagsText.split(/[,，]/).map((t) => t.trim()).filter(Boolean),
      summary: this.summary.trim(),
      bodyHtml: this.bodyHtml,
      attachments: this.attachments,
      changeReason: '',
    };
  }
}
