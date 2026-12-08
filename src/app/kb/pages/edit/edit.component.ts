import { Component, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { concatMap } from 'rxjs';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbDocumentService } from '../../data/kb-document.service';
import {
  KbAttachment, KbClearance, KbDocument, KbSubmitDto, KbVersionEvent,
} from '../../data/kb-document.types';
import {NzSelectModule} from "ng-zorro-antd/select";

const ALLOWED_EXTS = ['PDF', 'DOC', 'DOCX', 'MD', 'XLS', 'XLSX'];
const MAX_SIZE = 100 * 1024 * 1024;

@Component({
  selector: 'app-kb-edit',
  standalone: true,
  imports: [CommonModule, FormsModule, NzSelectModule],
  templateUrl: './edit.component.html',
})
export class EditComponent implements OnInit {
  readonly ui = inject(KbUiService);
  readonly docs = inject(KbDocumentService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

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
  loading = true;

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    if (this.id) {
      this.getDocumentInfo()
    }
  }

  getDocumentInfo() {
    this.docs.getDocument(this.id).subscribe((doc) => {
      this.loading = false;
      if (!doc) {
        this.ui.showToast('文档不存在或无权访问');
        return;
      }
      this.doc = doc;
      this.title = doc.title;
      this.category = doc.category;
      this.clearance = doc.clearance;
      this.tagsText = doc.tags.join(', ');
      this.bodyHtml = doc.bodyHtml;
      this.reason = doc.changeReason || '';
      this.docs.getVersions(doc.id).subscribe((versions) => { this.versions = versions; });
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
    this.docs.updateDraft(this.id, this.buildPatch()).subscribe(() => {
      this.ui.showToast('草稿已保存，仅自己可见');
    });
  }

  submit(): void {
    if (!this.doc) return;
    this.syncBody();
    this.validateReason();
    if (this.reasonInvalid) {
      this.ui.showToast('请填写变更说明后再提交');
      return;
    }
    this.docs.updateDraft(this.id, this.buildPatch()).pipe(
      concatMap(() => this.docs.submitDocument(this.id, this.reason.trim())),
    ).subscribe(() => {
      this.ui.showToast('已提交审核，等待管理员处理');
      void this.router.navigate(['/kb/documents']);
    });
  }

  preview(): void {
    this.syncBody();
    this.previewHtml = this.bodyHtml;
    this.previewOpen = true;
  }

  closePreview(): void {
    this.previewOpen = false;
  }

  onFileSelected(event: Event): void {
    if (!this.doc) return;
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toUpperCase();
    console.log(ext)
    if (!ALLOWED_EXTS.includes(ext)) {
      this.ui.showToast(`不支持的格式：${file.name}`);
      return;
    }
    if (file.size > MAX_SIZE) {
      this.ui.showToast(`${file.name} 超过 100 MB，请拆分后重试`);
      return;
    }
    this.docs.addAttachment(this.id, file).subscribe(() => {
      this.ui.showToast('附件已上传');
      this.getDocumentInfo()
    });
  }

  removeAttachment(file: KbAttachment): void {
    this.docs.removeAttachment(this.id, file.id).subscribe(() => {
      this.ui.showToast('附件已移除');
      this.getDocumentInfo()
    });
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
