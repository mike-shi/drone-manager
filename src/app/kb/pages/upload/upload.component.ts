import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { concatMap, from, map, of, toArray } from 'rxjs';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbDocumentService } from '../../data/kb-document.service';
import { KbAttachment, KbClearance, KbSubmitDto } from '../../data/kb-document.types';

const ALLOWED_EXTS = ['PDF', 'DOC', 'DOCX', 'MD', 'XLS', 'XLSX'];
const MAX_SIZE = 100 * 1024 * 1024;

@Component({
  selector: 'app-kb-upload',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './upload.component.html',
})
export class UploadComponent {
  readonly ui = inject(KbUiService);
  readonly docs = inject(KbDocumentService);
  private readonly router = inject(Router);

  title = '';
  category = '';
  clearance: KbClearance = '内部';
  summary = '';
  tagsText = '';
  bodyHtml = '<p>（正文待补充）</p>';
  files: File[] = [];

  titleInvalid = false;
  categoryInvalid = false;
  step = 1;

  /** 模板展示用：文件元信息来自真实 File，不再使用 mock 附件 */
  get attachments(): KbAttachment[] {
    return this.files.map((file, index) => ({
      id: `local-${index}-${file.name}`,
      name: file.name,
      ext: (file.name.split('.').pop() || '').toUpperCase(),
      sizeMB: Math.max(Math.round((file.size / 1024 / 1024) * 100) / 100, 0.01),
      version: 'v1',
      addedAt: '待上传',
    }));
  }

  validateTitle(): void {
    this.titleInvalid = !this.title.trim();
  }

  validateCategory(): void {
    this.categoryInvalid = !this.category;
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const accepted: File[] = [];
    for (const file of Array.from(input.files || [])) {
      const ext = (file.name.split('.').pop() || '').toUpperCase();
      if (!ALLOWED_EXTS.includes(ext)) {
        this.ui.showToast(`不支持的格式：${file.name}`);
        continue;
      }
      if (file.size > MAX_SIZE) {
        this.ui.showToast(`${file.name} 超过 100 MB，请拆分后重试`);
        continue;
      }
      accepted.push(file);
    }
    if (accepted.length) {
      this.files = [...this.files, ...accepted];
      this.step = 2;
      this.ui.showToast(`已添加 ${accepted.length} 个文件`);
    }
    input.value = '';
  }

  removeFile(file: KbAttachment): void {
    this.files = this.files.filter((f) => f.name !== file.name);
  }

  goBack(): void {
    void this.router.navigate(['/kb/documents']);
  }

  saveDraft(): void {
    this.persist(false);
  }

  submit(): void {
    this.validateTitle();
    this.validateCategory();
    if (this.titleInvalid || this.categoryInvalid) {
      this.ui.showToast('请补全标题和分类后再提交');
      return;
    }
    this.persist(true);
  }

  /** 先创建草稿，再串行上传附件，最后提交审核，保证后端已拿到附件 */
  private persist(submit: boolean): void {
    this.docs.createDraft(this.buildDto()).pipe(
      concatMap((doc) => from(this.files).pipe(
        concatMap((file) => this.docs.addAttachment(doc.id, file)),
        toArray(),
        map(() => doc),
      )),
      concatMap((doc) => submit
        ? this.docs.submitDocument(doc.id, '新上传文档，请审核。').pipe(map(() => doc))
        : of(doc)),
    ).subscribe(() => {
      this.ui.showToast(submit ? '已提交审核，等待管理员处理' : '草稿已保存，仅自己可见');
      if (submit) this.step = 3;
      void this.router.navigate(['/kb/documents']);
    });
  }

  private buildDto(): KbSubmitDto {
    return {
      title: this.title.trim() || '未命名文档',
      category: this.category || '制度规范',
      clearance: this.clearance,
      tags: this.tagsText.split(/[,，]/).map((t) => t.trim()).filter(Boolean),
      summary: this.summary.trim(),
      bodyHtml: this.bodyHtml,
      attachments: [],
      changeReason: '',
    };
  }
}
