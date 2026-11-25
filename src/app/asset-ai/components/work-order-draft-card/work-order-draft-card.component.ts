import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NzMessageService } from 'ng-zorro-antd/message';
import { WorkOrderDraftArtifact } from '../../asset-ai.types';

@Component({
  selector: 'newcmdb-work-order-draft-card',
  templateUrl: './work-order-draft-card.component.html',
  styleUrls: ['./work-order-draft-card.component.scss'],
})
export class WorkOrderDraftCardComponent {
  @Input() set artifact(value: WorkOrderDraftArtifact) {
    this._artifact = { ...value };
    this.draft = { ...value };
  }
  get artifact(): WorkOrderDraftArtifact {
    return this._artifact;
  }
  @Output() submit = new EventEmitter<WorkOrderDraftArtifact>();

  _artifact!: WorkOrderDraftArtifact;
  draft!: WorkOrderDraftArtifact;
  isSubmitting = false;

  constructor(private message: NzMessageService) {}

  get filledSlots(): number {
    return this.draft.slots.filter((s) => s.value).length;
  }
  get totalSlots(): number {
    return this.draft.slots.length;
  }
  get slotPercent(): number {
    return Math.round((this.filledSlots / this.totalSlots) * 100);
  }
  get canSubmit(): boolean {
    return this.draft.assets.length > 0 && !!this.draft.from && !!this.draft.to && !!this.draft.startDate;
  }

  removeAsset(no: string): void {
    this.draft.assets = this.draft.assets.filter((a: any) => (a.no || a) !== no);
    this.message.info(`已移除 ${no}`);
  }

  onSubmit(): void {
    if (!this.draft.assets.length || !this.draft.from || !this.draft.to) {
      this.message.error('请补全必填项：关联资产/源位置/目标位置');
      return;
    }
    this.isSubmitting = true;
    this.submit.emit({ ...this.draft, assets: this.draft.assets });
    setTimeout(() => (this.isSubmitting = false), 1000);
  }

  bringToChat(): void {
    this.message.info('请在输入框补充信息');
  }
}
