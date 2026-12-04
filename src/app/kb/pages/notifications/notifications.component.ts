import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbDocumentService } from '../../data/kb-document.service';
import { KbNotification } from '../../data/kb-document.types';

@Component({
  selector: 'app-kb-notifications',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './notifications.component.html',
})
export class NotificationsComponent implements OnInit {
  readonly ui = inject(KbUiService);
  readonly docs = inject(KbDocumentService);

  notes: KbNotification[] = [];
  filter = 'all';

  ngOnInit(): void {
    this.docs.getNotifications().subscribe((notes) => { this.notes = notes; });
  }

  get filtered(): KbNotification[] {
    if (this.filter === 'all') return this.notes;
    if (this.filter === 'unread') return this.notes.filter((n) => n.unread);
    return this.notes.filter((n) => n.type === this.filter);
  }

  get unread(): number {
    return this.notes.filter((n) => n.unread).length;
  }

  setFilter(filter: string): void {
    this.filter = filter;
  }

  read(note: KbNotification): void {
    if (!note.unread) return;
    this.docs.markNoteRead(note.id).subscribe(() => {
      this.ui.showToast('已标记为已读');
    });
  }

  readAll(): void {
    this.docs.markAllRead().subscribe(() => {
      this.ui.showToast('全部通知已标为已读');
    });
  }
}
