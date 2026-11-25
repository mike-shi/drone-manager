import { Component, Input, OnChanges } from '@angular/core';

@Component({
  selector: 'newcmdb-bpmn-preview',
  template: `
    <div class="bpmn-preview">
      <div class="bpmn-preview__title">流程预览 (BPMN)</div>
      <div class="bpmn-preview__svg" [innerHTML]="svgHtml"></div>
    </div>
  `,
  styleUrls: ['./bpmn-preview.component.scss'],
})
export class BpmnPreviewComponent implements OnChanges {
  @Input() type = '资产移动';
  svgHtml = '';

  ngOnChanges(): void {
    this.svgHtml = this.buildSvg();
  }

  private buildSvg(): string {
    const nodes = [
      { x: 10, label: '发起', kind: 'start' },
      { x: 90, label: '审批', kind: 'task' },
      { x: 170, label: '执行', kind: 'task' },
      { x: 250, label: '确认', kind: 'task' },
      { x: 320, label: '完成', kind: 'end' },
    ];
    const w = 360;
    const h = 90;
    const nodeSvg = nodes
      .map((n) => {
        const isStart = n.kind === 'start';
        const isEnd = n.kind === 'end';
        const fill = isStart ? '#A7F3D0' : isEnd ? '#FECACA' : '#DBEAFE';
        const stroke = isStart ? '#059669' : isEnd ? '#DC2626' : '#2563EB';
        const cx = n.x + (isStart || isEnd ? 18 : 24);
        const shape =
          isStart || isEnd
            ? `<circle cx="${n.x + 18}" cy="45" r="16" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`
            : `<rect x="${n.x}" y="29" width="48" height="32" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
        const text = `<text x="${cx}" y="80" text-anchor="middle" font-size="10" fill="#475569" font-family="Fira Sans">${n.label}</text>`;
        return shape + text;
      })
      .join('');
    const arrows = nodes
      .slice(0, -1)
      .map((n, i) => {
        const x1 = n.x + (n.kind === 'start' || n.kind === 'end' ? 34 : 48);
        const x2 = nodes[i + 1].x;
        return `<line x1="${x1}" y1="45" x2="${x2}" y2="45" stroke="#94A3B8" stroke-width="1.5" marker-end="url(#bpmn-arr)"/>`;
      })
      .join('');
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%"><defs><marker id="bpmn-arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#94A3B8"/></marker></defs>${arrows}${nodeSvg}</svg>`;
  }
}
