import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbDocumentMockService } from '../../data/kb-document-mock.service';
import { KbDocument, KbReviewTask } from '../../data/kb-document-mock.data';

@Component({
  selector: 'app-kb-review-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './review-detail.component.html',
})
export class ReviewDetailComponent implements OnInit {
  readonly ui = inject(KbUiService);
  readonly docs = inject(KbDocumentMockService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  id = '';
  task?: KbReviewTask;
  doc?: KbDocument;
  draftHtml = '';
  showDiff = false;
  comment = '';
  rejectReason = '';
  rejectInvalid = false;
  modal: 'approve' | 'reject' | null = null;

  ngOnInit(): void {
    if (!this.docs.isAdmin) {
      this.ui.showToast('请使用管理员身份访问审核中心');
      void this.router.navigate(['/kb/documents']);
      return;
    }
    this.id = this.route.snapshot.paramMap.get('id') || '';
    this.docs.getReviewTask(this.id).subscribe((task) => {
      if (!task) return;
      this.task = task;
      this.comment = task.comment || '';
      this.docs.getDocument(task.docId).subscribe((doc) => {
        this.doc = doc;
        this.draftHtml = doc?.bodyHtml || task.diffHtml;
      });
    });
  }

  get checkedCount(): number {
    return this.task?.checklist.filter((c) => c.checked).length || 0;
  }

  get previewHtml(): string {
    if (this.showDiff) return this.task?.diffHtml || this.draftHtml;
    return this.draftHtml;
  }

  toggleCheck(index: number): void {
    if (this.task) this.docs.toggleCheck(this.task.id, index);
  }

  openApprove(): void {
    this.modal = 'approve';
  }

  openReject(): void {
    this.rejectInvalid = false;
    this.modal = 'reject';
  }

  closeModal(): void {
    this.modal = null;
  }

  confirmApprove(): void {
    if (!this.task) return;
    this.docs.approveTask(this.task.id, this.comment.trim());
    this.closeModal();
    this.ui.showToast('审核已通过，文档已发布');
    void this.router.navigate(['/kb/review']);
  }

  confirmReject(): void {
    if (!this.task) return;
    this.rejectInvalid = !this.rejectReason.trim();
    if (this.rejectInvalid) {
      this.ui.showToast('请填写驳回原因');
      return;
    }
    this.docs.rejectTask(this.task.id, this.rejectReason.trim());
    this.closeModal();
    this.ui.showToast('已驳回并通知提交人');
    void this.router.navigate(['/kb/review']);
  }

  back(): void {
    void this.router.navigate(['/kb/review']);
  }
}
