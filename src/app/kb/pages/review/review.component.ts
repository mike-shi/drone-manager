import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbDocumentService } from '../../data/kb-document.service';
import { KbReviewStats, KbReviewTask } from '../../data/kb-document.types';

@Component({
  selector: 'app-kb-review',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './review.component.html',
})
export class ReviewComponent implements OnInit {
  readonly ui = inject(KbUiService);
  readonly docs = inject(KbDocumentService);
  private readonly router = inject(Router);

  tasks: KbReviewTask[] = [];
  stats: KbReviewStats = {
    pending: 0, processedToday: 0, approvedToday: 0, rejectedToday: 0, avgHours: 0, overdue: 0,
  };
  filter = 'pending';
  searchText = '';

  ngOnInit(): void {
    if (!this.docs.isAdmin) {
      this.ui.showToast('当前账号不是管理员，无法访问审核中心');
      void this.router.navigate(['/kb/documents']);
      return;
    }
    this.docs.getReviewTasks().subscribe((tasks) => { this.tasks = tasks; });
    this.docs.reviewStats$.subscribe((stats) => { this.stats = stats; });
  }

  get filtered(): KbReviewTask[] {
    const keyword = this.searchText.trim();
    return this.tasks.filter((task) => {
      const matchStatus = this.filter === 'all' || task.status === this.filter;
      const matchKeyword = !keyword
        || task.title.toLowerCase().includes(keyword.toLowerCase())
        || task.submitter.includes(keyword);
      return matchStatus && matchKeyword;
    });
  }

  setFilter(filter: string): void {
    this.filter = filter;
  }

  open(task: KbReviewTask): void {
    void this.router.navigate(['/kb/review', task.id]);
  }

  showGuide(): void {
    this.ui.showToast('审核规范：逐项确认内容完整性、密级标注、附件可访问性；驳回必须填写原因');
  }
}
