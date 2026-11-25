import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { AssetAiRoutingModule } from './asset-ai-routing.module';
import { AssetAiComponent } from './asset-ai.component';
import { AssetResultCardComponent } from './components/asset-result-card/asset-result-card.component';
import { WorkOrderDraftCardComponent } from './components/work-order-draft-card/work-order-draft-card.component';
import { BpmnPreviewComponent } from './components/bpmn-preview/bpmn-preview.component';
import { MarkdownPipe } from './markdown.pipe';
import {NzMessageService} from "ng-zorro-antd/message";

@NgModule({
  declarations: [
    AssetAiComponent,
    AssetResultCardComponent,
    WorkOrderDraftCardComponent,
    BpmnPreviewComponent,
    MarkdownPipe,
  ],
  imports: [
    CommonModule,
    FormsModule,
    AssetAiRoutingModule,
    NzInputModule,
    NzButtonModule,
    NzIconModule,
    NzTableModule,
    NzTagModule,
    NzEmptyModule,
    NzModalModule,
    NzFormModule,
    NzSelectModule,
    NzDatePickerModule,
    NzToolTipModule,
    NzSpinModule,
    NzCheckboxModule,
  ],
  providers: [{provide: NzMessageService}],
})
export class AssetAiModule {}

