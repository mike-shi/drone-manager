import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NzMessageService } from 'ng-zorro-antd/message';
import { AssetRow, QueryResultArtifact } from '../../asset-ai.types';

@Component({
  selector: 'newcmdb-asset-result-card',
  templateUrl: './asset-result-card.component.html',
  styleUrls: ['./asset-result-card.component.scss'],
})
export class AssetResultCardComponent {
  @Input() artifact!: QueryResultArtifact;
  @Output() createWorkOrder = new EventEmitter<AssetRow[]>();
  checkedRows = new Set<string>();
  allChecked = false;
  indeterminate = false;

  constructor(private message: NzMessageService) {}

  onItemChecked(no: string, checked: boolean): void {
    if (checked) this.checkedRows.add(no);
    else this.checkedRows.delete(no);
    this.refreshCheckState();
  }

  onAllChecked(checked: boolean): void {
    if (checked) {
      this.artifact.rows.forEach((r) => this.checkedRows.add(r.no));
    } else {
      this.checkedRows.clear();
    }
    this.refreshCheckState();
  }

  private refreshCheckState(): void {
    const total = this.artifact.rows.length;
    const checked = this.checkedRows.size;
    this.allChecked = checked > 0 && checked === total;
    this.indeterminate = checked > 0 && checked < total;
  }

  exportCsv(): void {
    const rows = this.artifact.rows;
    const header = '资产编号,名称,位置,型号,责任人,状态';
    const body = rows
      .map((r) => [r.no, r.name, r.location, r.model, r.owner, r.status].map((c) => `"${c}"`).join(','))
      .join('\n');
    const csv = '\ufeff' + header + '\n' + body;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'assets_instock.csv';
    a.click();
    URL.revokeObjectURL(url);
    this.message.success('已导出 assets_instock.csv');
  }

  initiateWorkOrder(): void {
    const checked = Array.from(this.checkedRows);
    if (checked.length === 0) {
      this.message.info('请先勾选要操作的资产行');
      return;
    }
    const selectedAssets = this.artifact.rows.filter((row) =>
      this.checkedRows.has(row.no),
    );
    this.createWorkOrder.emit(selectedAssets);
  }
}
