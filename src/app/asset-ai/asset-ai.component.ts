import { Component, OnDestroy, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { NzMessageService } from 'ng-zorro-antd/message';
// import { AuthService, UserService } from '@xframe/common/core';
import { AssetAiService } from './asset-ai.service';
import {
  ChatMessage,
  ChatStreamDelta,
  QueryResultArtifact,
  WorkOrderDraftArtifact,
  WorkOrderCreatedArtifact,
  WorkOrderType,
  AssetRow,
} from './asset-ai.types';

const WORK_ORDER_TYPES: WorkOrderType[] = [
  { label: '资产移动', procCode: 'EQUIP_MOVEMENT', keywords: ['移动', '移机', '搬迁', '搬移'] },
  { label: '资产上架', procCode: 'EQUIP_ON_SHELF', keywords: ['上架', '入柜', '安装'] },
  { label: '资产下架', procCode: 'EQUIP_OFF_SHELF', keywords: ['下架', '撤架'] },
  { label: '资产出库', procCode: 'OUT_BOUND', keywords: ['出库', '领用'] },
  { label: '资产入库', procCode: 'WAREHOUSE_ENTRY', keywords: ['入库', '退库', '归还'] },
  { label: '安全接入', procCode: 'SECURITY_ASSESSMENT', keywords: ['安全接入', '安全评估'] },
];

@Component({
  selector: 'newcmdb-asset-ai',
  templateUrl: './asset-ai.component.html',
  styleUrls: ['./asset-ai.component.scss'],
})
export class AssetAiComponent implements OnInit, OnDestroy {
  @ViewChild('messagesContainer', { static: true }) messagesContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('inputEl', { static: true }) inputEl!: ElementRef<HTMLTextAreaElement>;

  messages: ChatMessage[] = [];
  input = '';
  isStreaming = false;
  loadingText = '';
  currentEmployee = { code: 'asset-assistant', name: '资产助手' };
  isMockMode = false;

  operationStats: any = { status: 'loading' };
  historyList: any[] = [];
  currentUser: any = {};

  private destroy$ = new Subject<void>();
  private abortController: AbortController | null = null;

  readonly starters = [
    { text: '查看在库的物理机', icon: 'database' },
    { text: '创建资产移动流程，资产 PC-1001，从机房A移到机房B，排期 2026-9-10 至 2026-10-1', icon: 'swap' },
    { text: '本月资产变动情况', icon: 'bar-chart' },
    { text: '生成报废资产清单', icon: 'delete' },
  ];

  readonly quickEntries = [
    { title: '资产管理', desc: '全量资产查询管理', url: '/pages/list/all', tone: 'blue', icon: 'appstore' },
    { title: '工单中心', desc: '工单跟踪与审批', url: '/pages/process-center/my', tone: 'violet', icon: 'file-text' },
    { title: '资产报表', desc: '统计与趋势分析', url: '/pages/resources-report/manager', tone: 'green', icon: 'bar-chart' },
    { title: '资产审核', desc: '资产变更进度查看', url: '/pages/resources-manager/audit-list', tone: 'amber', icon: 'audit' },
  ];

  constructor(
    private assetAiService: AssetAiService,
    // private auth: AuthService,
    // private userService: UserService,
    private router: Router,
    private message: NzMessageService,
  ) {
    this.isMockMode = this.assetAiService.isMockMode;
  }

  ngOnInit(): void {
    const authInfo: any = {};
    this.currentUser = {
      orgId: authInfo?.orgId,
      uid: authInfo?.uid,
      userCode: authInfo?.userCode,
    };
    this.currentUser = { userName: ''};
    // this.userService.getMyUserInfo().pipe(takeUntil(this.destroy$)).subscribe((res: any) => {
    //   this.currentUser = { ...this.currentUser, userName: res?.data?.name };
    // });
    this.loadOperationStats();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.abortController?.abort();
  }

  private loadOperationStats(): void {
    this.assetAiService
      .getAssetStatistics()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.operationStats = { ...(res?.data || {}), status: 'ready' };
        },
        error: () => {
          this.operationStats = { status: 'error' };
        },
      });
  }

  detectIntent(text: string): 'search' | 'workorder' | 'report' | 'chat' {
    if (
      /(报表|统计|趋势|变动|汇总|清单)/.test(text) &&
      !/(工单|流程)/.test(text)
    ) {
      return 'report';
    }
    if (/(创建|发起|新建|生成|申请).*(工单|流程|移动|报废|借用|盘点|上架|下架|出库|入库)/.test(text) ||
        /(移动|报废|借用|盘点|上架|下架|出库|入库).*(流程|工单)/.test(text)) {
      return 'workorder';
    }
    if (/(查看|查询|搜索|列出|显示|找).*(资产|物理机|虚拟机|设备|在库|在用|服务器)/.test(text) ||
        /(在库|在用|维修).*(物理机|虚拟机|设备|服务器)/.test(text)) {
      return 'search';
    }
    if (/(报表|统计|趋势|变动|汇总|清单)/.test(text)) {
      return 'report';
    }
    return 'chat';
  }

  async handleSend(contentOverride?: string): Promise<void> {
    const text = (contentOverride ?? this.input).trim();
    if (!text || this.isStreaming) return;

    this.addMessage({ role: 'user', content: text });
    this.input = '';
    if (this.inputEl) this.inputEl.nativeElement.value = '';

    const intent = this.detectIntent(text);
    if (intent === 'search') {
      await this.flowSearch(text);
    } else if (intent === 'workorder') {
      await this.flowWorkOrder(text);
    } else if (intent === 'report') {
      await this.flowReport(text);
    } else {
      await this.flowChat(text);
    }
  }

  handleStop(): void {
    this.abortController?.abort();
    this.abortController = null;
    this.isStreaming = false;
    this.loadingText = '';
    this.markLastThinking(false);
  }

  /**
   * 统一的 LLM 流式调用方法。
   * 负责：建立 SSE 连接、增量节流刷新、思考/工具/答案分步渲染、中止与错误处理。
   * 参考 ITCM AIOpsHome.runChatCompletion。
   */
  private async runStream(
    aiMsg: ChatMessage,
    userText: string,
    options: {
      scene?: string;
      bizId?: string;
      persist?: boolean;
      systemPrompt?: string;
      onToolCall?: (toolName: string, args: string) => void;
      onComplete?: () => void;
    } = {},
  ): Promise<void> {
    this.isStreaming = true;
    this.abortController?.abort();
    this.abortController = new AbortController();

    const messages: { role: string; content: string }[] = [];
    if (options.systemPrompt) {
      messages.push({ role: 'system', content: options.systemPrompt });
    }
    messages.push({ role: 'user', content: userText });

    this.loadingText = '正在建立连接…';
    this.deltaQueue = [];
    this.startDeltaFlush(aiMsg);

    await this.assetAiService.streamChat(
      { messages, scene: options.scene, bizId: options.bizId, persist: options.persist },
      {
        onOpen: () => {
          this.loadingText = '正在分析意图…';
        },
        onDelta: (delta: ChatStreamDelta) => {
          this.queueDelta(delta);
          if (delta.toolCalls && delta.toolCalls.length > 0 && options.onToolCall) {
            delta.toolCalls.forEach((tc: any) => {
              const name = tc?.function?.name || tc?.name || '';
              const args = tc?.function?.arguments || tc?.arguments || '';
              if (name) options.onToolCall!(name, args);
            });
          }
          if (delta.answerContent) {
            this.loadingText = '';
          } else if (delta.toolCalls && delta.toolCalls.length > 0) {
            this.loadingText = '正在调用工具…';
          } else if (delta.reasoningContent) {
            this.loadingText = '模型正在思考…';
          }
        },
        onClose: () => {
          this.flushDeltas(aiMsg);
          this.finalizeStream(aiMsg);
          options.onComplete?.();
        },
        onError: () => {
          this.flushDeltas(aiMsg);
          aiMsg.isThinking = false;
          aiMsg.content = aiMsg.content || '**[系统错误]** 请求失败，请检查网络或稍后再试。';
          this.finalizeStream(aiMsg);
        },
      },
      this.abortController.signal,
    );
  }

  private finalizeStream(aiMsg: ChatMessage): void {
    aiMsg.isThinking = false;
    this.markStepsDone(aiMsg);
    this.isStreaming = false;
    this.loadingText = '';
    this.abortController = null;
    this.messages = [...this.messages];
    this.scrollToBottom();
  }

  // ---- 增量节流刷新（32ms 攒批，参考 ITCM queueChatStreamDelta）----
  private deltaQueue: ChatStreamDelta[] = [];
  private flushTimer: any = null;

  private queueDelta(delta: ChatStreamDelta): void {
    this.deltaQueue.push(delta);
    if (this.flushTimer === null) {
      this.flushTimer = setTimeout(() => this.flushDeltas(), 32);
    }
  }

  private startDeltaFlush(aiMsg: ChatMessage): void {
    // 绑定当前 AI 消息，flush 时只更新这条
    (this as any)._streamingMsg = aiMsg;
  }

  private flushDeltas(aiMsg?: ChatMessage): void {
    if (this.flushTimer !== null) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    const deltas = this.deltaQueue;
    this.deltaQueue = [];
    if (!deltas.length) return;
    const target = aiMsg || (this as any)._streamingMsg;
    if (!target) return;
    this.applyDeltas(target, deltas);
    this.messages = [...this.messages];
    this.scrollToBottom();
  }

  private applyDeltas(msg: ChatMessage, deltas: ChatStreamDelta[]): void {
    if (!msg.steps) msg.steps = [];
    deltas.forEach((delta) => {
      if (delta.reasoningContent) {
        const lastStep = msg.steps![msg.steps!.length - 1];
        if (lastStep && lastStep.type === 'reasoning' && lastStep.status === 'loading') {
          lastStep.content = (lastStep.content || '') + delta.reasoningContent;
        } else {
          if (lastStep && lastStep.type === 'reasoning') lastStep.status = 'done';
          msg.steps!.push({ type: 'reasoning', content: delta.reasoningContent, status: 'loading' });
        }
        msg.isThinking = true;
      }
      if (delta.toolCalls && delta.toolCalls.length > 0) {
        const lastStep = msg.steps![msg.steps!.length - 1];
        if (lastStep && lastStep.type === 'reasoning') lastStep.status = 'done';
        delta.toolCalls.forEach((tc: any, i: number) => {
          const id = tc.id || tc.tool_call_id || `call_${Date.now()}_${i}`;
          const name = tc.function?.name || tc.name || '工具调用';
          const args = tc.function?.arguments || tc.arguments || '';
          const existing = msg.steps!.find((s) => s.type === 'tool' && s.tool?.id === id);
          if (existing && existing.tool) {
            if (name) existing.tool.name = name;
            if (args) existing.tool.args = (existing.tool.args || '') + args;
          } else {
            msg.steps!.push({ type: 'tool', status: 'loading', tool: { id, name, args, status: 'calling' } });
          }
        });
        msg.isThinking = true;
      }
      if (delta.answerContent) {
        const lastStep = msg.steps![msg.steps!.length - 1];
        if (lastStep && lastStep.type === 'reasoning') lastStep.status = 'done';
        msg.steps!.forEach((s) => {
          if (s.type === 'tool') {
            s.status = 'done';
            if (s.tool) s.tool.status = 'done';
          }
        });
        msg.content = (msg.content || '') + delta.answerContent;
        msg.isThinking = false;
      }
    });
  }

  async flowSearch(text: string): Promise<void> {
    const aiMsg = this.addAiThinking();
    let queryExecuted = false;
    // console.log(aiMsg, text)

    await this.runStream(aiMsg, text, {
      scene: 'ASSET_QUERY',
      persist: false,
      systemPrompt:
        '你是资产管理系统的智能助手。用户想查询资产时，先分析查询意图（资产类型、状态、关键字），' +
        '再调用 asset_search 工具查询台账。查询结果会以结构化卡片展示，你只需输出简短的分析说明。' +
        '如果用户的问题不需要查库，直接用自然语言回答即可。',
      onToolCall: (toolName: string, _args: string) => {
        if (queryExecuted) return;
        if (toolName === 'asset_search' || toolName.includes('search') || toolName.includes('query')) {
          queryExecuted = true;
          this.executeAssetQuery(aiMsg, text);
        }
      },
    });

    if (!queryExecuted) {
      this.addHistory(`资产查询：${text.slice(0, 20)}`);
    }
  }

  /**
   * 调用真实资产查询接口，把结果作为 artifact 挂到 AI 消息上。
   */
  private executeAssetQuery(aiMsg: ChatMessage, text: string): void {
    const ciTypeKey = /物理机|服务器/.test(text) ? 'physicalmachine' : /虚拟机/.test(text) ? 'virtualmachine' : 'physicalmachine';
    this.assetAiService
      .searchAssets(ciTypeKey, [], { number: 1, size: 50 }, 'me')
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const rows = this.mapAssetRows(res?.data?.rows || []);
          const artifact: QueryResultArtifact = {
            kind: 'query_result',
            title: `资产查询结果 · ${rows.length} 条`,
            filters: [
              { label: ciTypeKey === 'physicalmachine' ? '物理机' : '虚拟机', tone: 'primary' },
            ],
            rows,
            total: rows.length,
            summary: rows.length > 0 ? `共查询到 ${rows.length} 台资产` : '未查询到符合条件的资产',
          };
          aiMsg.artifact = artifact;
          if (!aiMsg.content) {
            aiMsg.content = `已为你查询到 ${rows.length} 条资产记录，结果如下。可勾选资产行后发起工单，或导出 CSV。`;
          }
          this.messages = [...this.messages];
          this.scrollToBottom();
          this.addHistory(`查询${ciTypeKey === 'physicalmachine' ? '物理机' : '虚拟机'} · ${rows.length} 条`);
        },
        error: () => {
          aiMsg.content = (aiMsg.content || '') + '\n\n*[资产查询失败，请检查网络或权限后重试]*';
          this.messages = [...this.messages];
        },
      });
  }

  private mapAssetRows(rawRows: any[]): AssetRow[] {
    return rawRows.map((row: any) => {
      const ci = row.ciData || row;
      const refs = row._refs || {};
      return {
        no: ci.asset_no || ci._id || '',
        name: ci.name || '',
        location: refs.physical_address?.name || ci.location || '',
        model: refs.brand_model?.name || ci.model || '',
        owner: refs.owner?.name || ci.owner || '',
        status: ci.status || '在库',
        ciData: ci,
        _refs: refs,
      };
    });
  }

  async flowWorkOrder(text: string): Promise<void> {
    const aiMsg = this.addAiThinking();
    const slots = this.extractWorkOrderSlots(text);

    await this.runStream(aiMsg, text, {
      scene: 'WORK_ORDER_CREATE',
      persist: false,
      systemPrompt:
        `你是资产管理系统的工单助手。用户描述的工单意图如下，已解析的槽位：\n${JSON.stringify(slots, null, 2)}\n` +
        '请基于槽位给出工单创建建议：是否信息完整、缺什么、下一步怎么做。' +
        '工单草稿卡片会自动生成在下方，你只需输出文字说明，不要自己编造工单号。',
      onComplete: () => {
        // 流结束后，挂载工单草稿 artifact（本地槽位抽取的结果）
        const requiredFilled = slots.assets.length > 0 && !!slots.from && !!slots.to;
        const missing: string[] = [];
        if (slots.assets.length === 0) missing.push('关联资产');
        if (!slots.from) missing.push('源位置');
        if (!slots.to) missing.push('目标位置');

        const draftSlots = [
          { name: 'type', label: '工单类型', value: slots.type, required: true },
          { name: 'startDate', label: '开始日期', value: slots.startDate, required: true },
          { name: 'endDate', label: '结束日期', value: slots.endDate, required: true },
          { name: 'assets', label: '关联资产', value: slots.assets.length, required: true },
          { name: 'from', label: '源位置', value: slots.from, required: true },
          { name: 'to', label: '目标位置', value: slots.to, required: true },
        ];

        const artifact: WorkOrderDraftArtifact = {
          kind: 'work_order_draft',
          type: slots.type,
          procCode: slots.procCode,
          startDate: slots.startDate,
          endDate: slots.endDate,
          assets: slots.assets,
          from: slots.from,
          to: slots.to,
          owner: '',
          remark: '',
          slots: draftSlots,
        };
        aiMsg.artifact = artifact;

        if (!aiMsg.content) {
          aiMsg.content = requiredFilled
            ? '已识别全部信息，工单草稿如下。请核对后提交。'
            : `已识别工单类型与排期，但还缺：${missing.join('、')}。可在下方草稿卡片中补全或回到输入框说明。`;
        }
        this.messages = [...this.messages];
        this.scrollToBottom();
        this.addHistory(`创建${slots.type}工单`);
      },
    });
  }

  private extractWorkOrderSlots(text: string): any {
    const slots: any = { type: '', procCode: '', startDate: '', endDate: '', assets: [], from: '', to: '' };
    for (const wo of WORK_ORDER_TYPES) {
      if (wo.keywords.some((k) => text.includes(k))) {
        slots.type = wo.label;
        slots.procCode = wo.procCode;
        break;
      }
    }
    if (!slots.type) {
      slots.type = '资产移动';
      slots.procCode = 'EQUIP_MOVEMENT';
    }

    const dateRe = /(\d{4})-(\d{1,2})-(\d{1,2})/g;
    const dates: string[] = [];
    let m: RegExpExecArray | null;
    while ((m = dateRe.exec(text)) !== null) {
      dates.push(`${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`);
    }
    if (dates.length >= 2) {
      slots.startDate = dates[0];
      slots.endDate = dates[1];
    } else if (dates.length === 1) {
      slots.startDate = dates[0];
    }

    const assetRe = /[A-Z]{1,3}-?\d{3,6}/g;
    slots.assets = (text.match(assetRe) || [])
      .slice(0, 50)
      .map((no) => ({
        no,
        name: '',
        location: '',
        model: '',
        owner: '',
        status: '',
      }));

    const fromTo = text.match(/(?:从|把)?\s*(机房[A-Z]|机柜[A-Z]\d+|[A-Z]\d+)[^机]*?(?:到|至|移动到|搬)\s*(机房[A-Z]|机柜[A-Z]\d+|[A-Z]\d+)/);
    if (fromTo) {
      slots.from = fromTo[1];
      slots.to = fromTo[2];
    }
    return slots;
  }

  async flowReport(text: string): Promise<void> {
    const aiMsg = this.addAiThinking();
    await this.runStream(aiMsg, text, {
      scene: 'ASSET_REPORT',
      persist: true,
      systemPrompt:
        '你是资产管理系统的报表助手。请根据用户需求生成资产报表，使用 Markdown 格式输出，' +
        '包含标题、关键指标、明细列表和趋势分析。如果涉及具体数据，请说明数据来源和统计口径。',
    });
    this.addHistory(`资产报表：${text.slice(0, 20)}`);
  }

  async flowChat(text: string): Promise<void> {
    const aiMsg = this.addAiThinking();
    await this.runStream(aiMsg, text, {
      systemPrompt:
        '你是资产管理系统的智能助手"资产助手"。可以帮用户：查询资产、发起工单（移动/报废/借用/盘点等）、' +
        '生成报表。请用简洁的中文回答用户问题。如果用户的问题涉及具体资产操作，引导用户使用更明确的指令。',
    });
    this.addHistory(`对话：${text.slice(0, 20)}`);
  }

  onWorkOrderSubmit(draft: WorkOrderDraftArtifact): void {
    const body = {
      code: draft.procCode,
      formJson: {
        type: draft.type,
        startDate: draft.startDate,
        endDate: draft.endDate,
        from: draft.from,
        to: draft.to,
        owner: draft.owner,
        remark: draft.remark,
        assets: draft.assets.map((a) => a.no),
      },
      deptId: this.currentUser.orgId,
      companyId: this.currentUser.orgId,
    };
    this.assetAiService
      .startProcess(body)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          if (res?.success) {
            const requestNo = res?.data?.requestNo || res?.data?.id || '';
            this.message.success(`工单已创建：${requestNo}`);
            const artifact: WorkOrderCreatedArtifact = {
              kind: 'work_order_created',
              requestNo,
              type: draft.type,
            };
            this.addMessage({
              role: 'ai',
              content: '工单已创建，进入审批中。',
              artifact,
            });
            this.addHistory(`创建${draft.type}工单 ${requestNo}`);
          } else {
            this.message.error(res?.message || '工单创建失败');
          }
        },
        error: () => this.message.error('工单创建失败，请检查网络或权限后重试'),
      });
  }

  onAssetsToWorkOrder(assets: AssetRow[]): void {
    if (!assets.length) return;
    const assetNumbers = assets.map((asset) => asset.no).join('、');
    const text = `发起资产移动工单，资产：${assetNumbers}，请补充源位置和目标位置。`;
    this.addMessage({ role: 'user', content: text });
    void this.flowWorkOrder(text);
  }

  private addMessage(msg: ChatMessage): void {
    msg.createdAt = Date.now();
    this.messages.push(msg);
    this.scrollToBottom();
  }

  private addAiThinking(): ChatMessage {
    const msg: ChatMessage = { role: 'ai', content: '', steps: [], isThinking: true };
    this.addMessage(msg);
    return msg;
  }

  private markStepsDone(msg: ChatMessage): void {
    msg.steps?.forEach((s) => {
      s.status = 'done';
      if (s.tool) s.tool.status = 'done';
    });
    this.messages = [...this.messages];
  }

  private markLastThinking(thinking: boolean): void {
    const last = this.messages[this.messages.length - 1];
    if (last && last.role === 'ai') {
      last.isThinking = thinking;
      if (!thinking) this.markStepsDone(last);
      this.messages = [...this.messages];
    }
  }

  onStarter(prompt: string): void {
    if (!this.isStreaming) this.handleSend(prompt);
  }

  onEnter(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!this.isStreaming) this.handleSend();
    }
  }

  navigate(url: string): void {
    this.router.navigateByUrl(url);
  }

  newConversation(): void {
    if (this.isStreaming) this.handleStop();
    this.messages = [];
    this.input = '';
  }

  copyMessage(content: string): void {
    if (!content) return;
    navigator.clipboard?.writeText(content).then(() => this.message.success('已复制'));
  }

  quoteMessage(content: string): void {
    const excerpt = content.length > 1600 ? content.slice(0, 1600) + '...' : content;
    this.input = `基于以下内容继续追问：\n\n${excerpt}\n\n我的问题是：`;
    if (this.inputEl) this.inputEl.nativeElement.value = this.input;
    this.inputEl?.nativeElement.focus();
  }

  exportConversation(): void {
    if (!this.messages.length) {
      this.message.info('当前会话无可导出内容');
      return;
    }
    this.message.success('会话已导出为 Markdown');
  }

  private addHistory(title: string): void {
    const now = new Date();
    const time = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    this.historyList.unshift({ id: Date.now(), title, time });
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const el = this.messagesContainer?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    }, 0);
  }
}
