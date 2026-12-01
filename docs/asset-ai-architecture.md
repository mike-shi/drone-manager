# 资产智能问答架构设计与流程说明

## 1. 文档信息

| 项目 | 内容 |
| --- | --- |
| 模块 | `src/app/asset-ai` |
| 路由 | `/ai-asset` |
| 技术栈 | Angular 15.2 + TypeScript 4.9 + RxJS 7 + ng-zorro-antd 15 |
| 页面角色 | 资产管理专员 / 资产助手 |
| 当前运行模式 | 本地 Mock 优先，可切换正式后端 |
| 文档定位 | 当前代码实现说明 + 正式架构建议 |

## 2. 模块目标

资产智能问答模块通过自然语言为用户完成以下资产管理工作：

- 查询物理机、虚拟机等资产台账。
- 查看个人资产态势统计。
- 生成并提交资产移动、上架、下架、出库、入库和安全接入工单。
- 生成资产统计与趋势类 Markdown 报表。
- 展示模型分析过程、工具调用过程和结构化业务结果。
- 在接口不可用时通过 Mock 数据完成离线演示和需求验证。

## 3. 当前实现概览

当前模块不是完整的独立 Agent 平台，而是由前端页面承担大部分交互编排的原型架构：

```mermaid
flowchart LR
  Router[App Router /ai-asset] --> Module[AssetAiModule]
  Module --> Page[AssetAiComponent]
  Page --> UI[聊天与侧栏模板]
  Page --> Service[AssetAiService]
  Service --> Mock[Mock 数据与模拟流]
  Service --> HTTP[HttpClient / fetch]
  Page --> ResultCard[资产结果卡片]
  Page --> DraftCard[工单草稿卡片]
  Page --> Bpmn[BPMN 流程预览]
  HTTP --> CMDB[CMDB 资产接口]
  HTTP --> ITAM[ITAM 流程接口]
  HTTP --> Chat[ITCM 聊天 SSE]
```

特点：

- 页面层集中实现意图识别、流式消费、状态更新和业务分支。
- 服务层提供资产查询、统计、流程发起和聊天流式调用。
- Mock 模式通过相同服务接口返回本地数据，页面无需区分数据来源。
- 查询结果和工单结果通过 Artifact 挂到消息上，再由专用卡片渲染。

## 4. 代码组成与职责

| 文件 | 当前职责 |
| --- | --- |
| `asset-ai.module.ts` | 声明页面、卡片、Markdown Pipe，导入 ng-zorro 组件 |
| `asset-ai-routing.module.ts` | 模块空路径路由 |
| `asset-ai.component.ts` | 页面状态、意图识别、会话流、查询、工单、报表、聊天编排 |
| `asset-ai.component.html` | 聊天区、输入区、资产态势、快捷入口和 Artifact 渲染分支 |
| `asset-ai.component.scss` | 页面和响应式视觉样式 |
| `asset-ai.service.ts` | HTTP/SSE 封装、Mock 切换和流事件解析 |
| `asset-ai.types.ts` | 消息、工具步骤和 Artifact 数据契约 |
| `asset-ai.mock.ts` | Mock 资产、统计数据、流程配置和查询函数 |
| `asset-result-card` | 资产表格、CSV 导出、勾选资产和转工单 |
| `work-order-draft-card` | 工单字段编辑、槽位进度和提交 |
| `bpmn-preview` | 根据工单类型生成静态 BPMN 预览 |
| `markdown.pipe.ts` | 将 Markdown 转为 HTML |

## 5. 路由与模块加载

应用根路由将空路径重定向到 `ai-asset`：

```text
/
  → /ai-asset
  → 懒加载 AssetAiModule
  → 空子路径加载 AssetAiComponent
```

这种方式的优点是资产智能问答不会进入首屏主包，只有在进入页面时加载其依赖和卡片组件。

## 6. 逻辑分层

### 6.1 当前逻辑分层

```text
展示层
  AssetAiComponent HTML
  AssetResultCard
  WorkOrderDraftCard
  BpmnPreview

交互编排层
  detectIntent
  runStream
  flowSearch / flowWorkOrder / flowReport / flowChat
  queueDelta / flushDeltas / applyDeltas

服务层
  AssetAiService
  searchAssets
  getAssetStatistics
  startProcess
  streamChat

数据层
  Mock 数据
  HttpClient
  fetch SSE

契约层
  ChatMessage
  QueryResultArtifact
  WorkOrderDraftArtifact
  WorkOrderCreatedArtifact
  ChatStreamDelta
```

### 6.2 分层评价

当前结构与原型目标匹配，可以快速验证页面和流程。正式产品建议进一步拆分：

- 将 `AssetAiComponent` 中的业务编排迁移到 `AssetAgentFacade`。
- 将意图、槽位和风险判断迁移到后端 Agent Orchestrator。
- 将 SSE 解析和重连封装为独立 `AgentStreamClient`。
- 将查询卡片和工单卡片的数据适配器独立出来。
- 将当前单会话状态扩展为多会话 Store。

## 7. 核心数据契约

### 7.1 ChatMessage

```ts
interface ChatMessage {
  role: 'user' | 'ai';
  content: string;
  _expanded?: boolean;
  steps?: ChatStep[];
  isThinking?: boolean;
  artifact?: ChatArtifact;
  createdAt?: number;
}
```

一条 AI 消息可以同时包含：

- `steps`：可展示的分析摘要和工具调用。
- `content`：Markdown 文本回答。
- `artifact`：结构化业务结果。
- `isThinking`：当前是否仍在处理。

### 7.2 ChatStreamDelta

```ts
interface ChatStreamDelta {
  reasoningContent?: string;
  toolCalls?: any[];
  answerContent?: string;
  artifact?: ChatArtifact;
}
```

当前前端实际处理 `reasoningContent`、`toolCalls` 和 `answerContent`。`artifact` 字段已经在流契约中预留，但当前资产查询结果由前端收到工具调用后自行创建。

### 7.3 AssetRow

```ts
interface AssetRow {
  no: string;
  name: string;
  location: string;
  model: string;
  owner: string;
  status: string;
  ciData?: any;
  _refs?: any;
}
```

`AssetRow` 是页面展示层的标准资产模型，不直接依赖后端原始字段。

### 7.4 QueryResultArtifact

```ts
interface QueryResultArtifact {
  kind: 'query_result';
  title: string;
  filters: Array<{ label: string; tone: string }>;
  rows: AssetRow[];
  total: number;
  summary: string;
}
```

用于驱动资产结果表格、筛选标签、CSV 导出和转工单入口。

### 7.5 WorkOrderDraftArtifact

```ts
interface WorkOrderDraftArtifact {
  kind: 'work_order_draft';
  type: string;
  procCode: string;
  startDate: string;
  endDate: string;
  assets: AssetRow[];
  from: string;
  to: string;
  owner: string;
  remark: string;
  slots: WorkOrderSlot[];
}
```

用于驱动工单草稿表单、槽位完成度、BPMN 预览和提交动作。

## 8. 页面信息架构

```text
资产智能问答
├── 左侧聊天区
│   ├── Agent 状态
│   ├── 新建 / 导出
│   ├── 空状态与快捷问题
│   ├── 用户消息
│   ├── AI 消息
│   │   ├── 分析过程
│   │   ├── 工具调用
│   │   ├── Markdown 回答
│   │   ├── 资产结果卡
│   │   ├── 工单草稿卡
│   │   └── 工单创建成功卡
│   └── 输入框 / 停止按钮
└── 右侧业务区
    ├── 我的资产态势
    ├── 快捷入口
    └── 最近会话
```

## 9. 页面启动流程

```mermaid
sequenceDiagram
  participant U as 用户
  participant R as Angular Router
  participant P as AssetAiComponent
  participant S as AssetAiService
  participant D as Mock/CMDB

  U->>R: 打开 /ai-asset
  R->>P: 懒加载 AssetAiModule
  P->>P: 初始化消息、用户和 Mock 状态
  P->>S: getAssetStatistics()
  S->>D: Mock 统计或真实统计接口
  D-->>S: 在库/在用/维修/报废/借出
  S-->>P: 更新 operationStats
  P-->>U: 渲染聊天页与资产态势
```

启动阶段只加载资产统计，不自动创建会话消息，也不请求聊天模型。

## 10. 用户发送消息流程

### 10.1 主流程

```mermaid
flowchart TD
  A[用户点击发送或回车] --> B{输入是否为空或正在流式}
  B -- 是 --> Z[忽略本次提交]
  B -- 否 --> C[写入用户消息并清空输入框]
  C --> D[detectIntent 识别意图]
  D -->|search| E[flowSearch]
  D -->|workorder| F[flowWorkOrder]
  D -->|report| G[flowReport]
  D -->|chat| H[flowChat]
  E --> I[创建 AI 占位消息]
  F --> I
  G --> I
  H --> I
  I --> J[runStream 发起流式请求]
```

### 10.2 意图识别

当前意图完全由前端正则判断：

| 意图 | 主要规则 | 示例 |
| --- | --- | --- |
| `workorder` | 创建/发起/新建等动作 + 工单/流程/资产操作 | 创建资产移动流程 |
| `search` | 查看/查询/搜索 + 资产/物理机/虚拟机等 | 查看在库物理机 |
| `report` | 报表/统计/趋势/变动/汇总/清单 | 本月资产变动情况 |
| `chat` | 未命中以上规则 | 你好 |

报表规则优先于工单规则，避免“生成报废资产清单”被误判为工单。

当前限制：

- 同义词和多语言覆盖有限。
- 复杂条件、否定句和上下文追问依赖正则，稳定性有限。
- 意图、槽位和工具策略没有统一 Agent 决策协议。

正式版本建议由后端返回 `answer / clarify / call_tool / reject` 决策，前端只按结构化结果渲染。

## 11. 统一流式处理

### 11.1 runStream 职责

`runStream` 是所有业务场景共用的流式入口，负责：

- 建立 `AbortController`。
- 组装 system 与 user 消息。
- 设置连接状态文案。
- 接收 reasoning、tool call 和 answer 增量。
- 将增量排队并按 32ms 批量刷新。
- 流完成后关闭思考状态。
- 将错误转换为统一系统提示。

### 11.2 流式时序

```mermaid
sequenceDiagram
  participant U as 用户
  participant P as AssetAiComponent
  participant S as AssetAiService
  participant C as Mock/ITCM

  U->>P: 提交问题
  P->>P: addAiThinking()
  P->>S: streamChat(scene, messages, callbacks, signal)
  S->>C: 建立 Mock/SSE 流
  C-->>S: onOpen
  S-->>P: onOpen
  C-->>S: reasoningContent
  S-->>P: onDelta
  P->>P: queueDelta + 32ms 批量刷新
  C-->>S: toolCalls
  S-->>P: onDelta + onToolCall
  C-->>S: answerContent
  S-->>P: onDelta
  C-->>S: 流结束
  S-->>P: onClose
  P->>P: flush / finalize / 结束 loading
```

### 11.3 增量渲染

```text
SSE delta
  → deltaQueue.push()
  → 32ms 内首次启动 timer
  → flushDeltas()
  → applyDeltas()
  → 更新当前 AI 消息
  → 重新赋值 messages 数组
  → Angular 执行变更检测
  → 滚动到最新消息
```

批量刷新减少高频 Token 导致的模板更新和滚动抖动。

### 11.4 reasoning、tool、answer 的渲染规则

- 连续 reasoning 增量合并到当前 reasoning step。
- 出现 tool call 后，将前一个 reasoning step 标记完成。
- 工具调用按 ID 合并，参数增量继续追加。
- 首次出现 answer 后，将所有工具标记完成并开始输出正文。
- 最终关闭所有 loading 状态。

### 11.5 停止与销毁

- 用户点击停止：调用 `AbortController.abort()`。
- 组件销毁：取消当前流并触发 `takeUntil(destroy$)`。
- Abort 错误不会展示为系统异常。

当前限制：

- 停止流不会自动取消已经发起的资产查询 Observable。
- 没有 Run ID、事件序号和服务端恢复能力。
- 浏览器刷新后无法恢复中断会话。

## 12. 资产查询流程

### 12.1 查询时序

```mermaid
sequenceDiagram
  participant U as 用户
  participant P as AssetAiComponent
  participant Chat as Mock/ITCM
  participant S as AssetAiService
  participant DB as Mock/CMDB
  participant Card as AssetResultCard

  U->>P: 查看在库的物理机
  P->>Chat: ASSET_QUERY
  Chat-->>P: reasoningContent
  Chat-->>P: toolCall asset_search
  P->>S: searchAssets(physicalmachine, [], page 1/50, me)
  S->>DB: Mock 查询或 CMDB POST
  DB-->>S: rows
  S-->>P: Observable result
  P->>P: mapAssetRows
  P->>P: 构建 QueryResultArtifact
  P->>P: aiMsg.artifact = artifact
  Chat-->>P: answerContent
  P-->>Card: artifact
  Card-->>U: 表格/筛选/CSV/转工单
```

### 12.2 关键步骤

1. `flowSearch` 创建 AI 思考消息。
2. 以 `ASSET_QUERY` 场景调用 `runStream`。
3. 模拟流或正式模型发出 `asset_search` 工具调用。
4. `queryExecuted` 保证一条消息只执行一次查询。
5. 根据用户文本判断 `physicalmachine` 或 `virtualmachine`。
6. 调用 `searchAssets` 获取资产数据。
7. `mapAssetRows` 兼容 `ciData` 和 `_refs` 两种数据形态。
8. 构建 `query_result` Artifact。
9. 将 Artifact 挂到 AI 消息。
10. 主模板检测到 `kind === 'query_result'` 后渲染资产卡。

### 12.3 当前 Mock 查询

Mock 模式下的查询链路：

```text
ciTypeKey
  → getMockAssets()
  → 选择物理机或虚拟机数据
  → 按 page.size 截断
  → delay(240ms)
  → 返回 { success, data: { rows, total, page, size } }
```

当前 Mock 中：

- 物理机 6 条。
- 虚拟机 3 条。
- 支持单页最多 50 条。
- 不执行真实条件过滤。

### 12.4 正式查询接口

当前服务层预留的正式接口：

```http
POST {CMDB_PATH}/ci-info/me/search/{ciTypeKey}
POST {CMDB_PATH}/ci-info/search/{ciTypeKey}
```

请求体：

```json
{
  "conditions": []
}
```

分页参数通过 query string 发送：

```text
?page=1&size=50
```

### 12.5 当前查询设计限制

- 用户输入没有转换为 `conditions`，目前始终发送空条件。
- “在库、在用、维修”等状态词只参与意图判断，没有进入查询条件。
- 资产类型只识别物理机、服务器和虚拟机，其他类型默认物理机。
- 返回条数使用映射后的行数，不使用后端 `total`。
- 资产查询取消和用户停止流不是同一个取消链路。

正式接入建议：

- 后端工具 `asset_search` 负责从自然语言生成结构化条件。
- 前端只消费标准化工具结果或由后端生成的 `query_result` Artifact。
- Artifact 应包含 `total`、分页游标、查询条件和数据时间。
- 正式环境应限制单页大小和最大导出数量。

## 13. 资产卡渲染与转工单

### 13.1 渲染

主模板通过以下条件选择资产结果卡：

```html
<newcmdb-asset-result-card
  *ngIf="msg.artifact && msg.artifact.kind === 'query_result'"
  [artifact]="msg.artifact"
  (createWorkOrder)="onAssetsToWorkOrder($event)">
</newcmdb-asset-result-card>
```

卡片负责：

- 展示标题和筛选标签。
- 展示资产编号、名称、位置、型号、责任人和状态。
- 单选、全选和半选状态。
- CSV 导出。
- 将勾选资产通过 `createWorkOrder` 事件传给父组件。

### 13.2 查询结果转工单

```mermaid
flowchart LR
  A[勾选资产] --> B[click 选中行发起工单]
  B --> C[AssetResultCard 过滤选中行为 AssetRow]
  C --> D[emit createWorkOrder]
  D --> E[父组件拼接资产编号]
  E --> F[flowWorkOrder]
  F --> G[生成工单草稿]
```

父组件会把选中资产编号拼接为一条新的用户消息，再进入工单流程。用户仍需补充源位置和目标位置。

## 14. 工单流程

### 14.1 工单类型

当前支持六类流程：

| 类型 | 流程编码 |
| --- | --- |
| 资产移动 | `EQUIP_MOVEMENT` |
| 资产上架 | `EQUIP_ON_SHELF` |
| 资产下架 | `EQUIP_OFF_SHELF` |
| 资产出库 | `OUT_BOUND` |
| 资产入库 | `WAREHOUSE_ENTRY` |
| 安全接入 | `SECURITY_ASSESSMENT` |

### 14.2 槽位抽取

当前在工作区本地抽取以下槽位：

- 工单类型。
- 开始日期。
- 结束日期。
- 资产编号。
- 源位置。
- 目标位置。

日期通过 `YYYY-M-D` 正则识别，并标准化为 `YYYY-MM-DD`。资产编号通过类似 `PC-1001` 的正则识别。位置支持“机房A到机房B”等简单表达。

### 14.3 草稿生成流程

```mermaid
sequenceDiagram
  participant U as 用户
  participant P as AssetAiComponent
  participant Chat as Mock/ITCM
  participant Card as WorkOrderDraftCard

  U->>P: 创建资产移动流程
  P->>P: extractWorkOrderSlots
  P->>Chat: WORK_ORDER_CREATE
  Chat-->>P: 分析摘要与建议
  P->>P: onComplete 创建 WorkOrderDraftArtifact
  P-->>Card: 渲染工单草稿
  U->>Card: 补充位置/责任人/备注
  Card-->>P: submit 事件
  P->>P: startProcess
```

### 14.4 工单提交

提交请求包含：

```json
{
  "code": "EQUIP_MOVEMENT",
  "formJson": {
    "type": "资产移动",
    "startDate": "2026-09-10",
    "endDate": "2026-10-01",
    "from": "机房A",
    "to": "机房B",
    "owner": "",
    "remark": "",
    "assets": ["PC-1001"]
  },
  "deptId": "<当前组织>",
  "companyId": "<当前组织>"
}
```

Mock 模式返回：

```text
AI-YYYYMMDD-NNN
```

成功后将 `work_order_created` Artifact 作为新 AI 消息插入，并展示工单号和工单中心入口。

### 14.5 当前工单设计限制

- 槽位抽取依赖简单正则，不支持复杂中文表达。
- 未识别到工单类型时默认资产移动。
- 工单必填校验和槽位进度没有完全统一。
- 责任人仍是文本输入，没有人员选择器。
- BPMN 预览是所有类型共用的静态示意图，未读取真实流程定义。
- 当前用户身份被清空，正式模式下 `orgId` 会为空，影响 `deptId/companyId`。

正式版本建议：

- 后端返回工单类型、流程定义和必填字段 Schema。
- 前端根据 Schema 动态渲染草稿表单。
- 提交前执行名称、权限、配置和有效期校验。
- 高风险工单增加二次确认。

## 15. 报表与普通问答流程

### 15.1 资产报表

`ASSET_REPORT` 场景通过流式模型生成 Markdown，当前不调用独立报表工具。

当前 Mock 返回资产运营概览，包括在库、在用、维修、报废和借出数量。正式版本建议：

- 后端根据时间范围和资产范围调用统计工具。
- Artifact 携带指标、维度、时间口径和数据更新时间。
- Markdown 只负责解释，图表和指标使用结构化组件。

### 15.2 普通问答

普通问答使用默认资产助手 Prompt。当前没有工具调用，Mock 模式下返回模式说明和可执行指令引导。

正式版本建议通过 Agent 决策层区分：

- 普通说明：直接回答。
- 实时资产问题：调用工具。
- 缺少必填信息：追问。
- 越权或高风险请求：拒答。

## 16. Mock 与正式链路切换

### 16.1 开关

环境配置：

```ts
api: {
  baseUrl: '/api',
  useMock: true
}
```

服务层通过 `isMockMode` 在方法内部切换：

```text
searchAssets
  → Mock 数据 / CMDB

getAssetStatistics
  → Mock 统计 / CMDB

startProcess
  → Mock 工单号 / ITAM

streamChat
  → Mock 事件脚本 / ITCM SSE
```

### 16.2 Mock 流

Mock 流根据场景生成事件脚本：

| 场景 | 事件 |
| --- | --- |
| `ASSET_QUERY` | reasoning → tool call → answer |
| `WORK_ORDER_CREATE` | reasoning → answer |
| `ASSET_REPORT` | reasoning → Markdown 报表 |
| 默认会话 | reasoning → 通用回答 |

支持 AbortSignal。停止后清除定时器，不再继续发送事件。

### 16.3 正式模式必须补齐

当前独立工作区中的正式模式仍使用占位配置：

```ts
const ITAM_PATH = 'AppGlobals.itamPath';
const CMDB_PATH = 'AppGlobals.cmdbPath';
const CHAT_ENDPOINT = '/itcm/api/v1/chat/completions';

Authorization: 'token'
```

关闭 Mock 前必须完成：

1. 注入真实 CMDB、ITAM 和 ITCM 地址。
2. 恢复统一鉴权拦截器或真实 Token 获取。
3. 恢复组织、用户和权限信息。
4. 确认跨域、Cookie、CSRF 和网关 SSE 配置。
5. 确认后端 Artifact 和工具事件协议。

## 17. 状态与并发

### 17.1 页面状态

| 状态 | 作用 |
| --- | --- |
| `messages` | 当前会话消息列表 |
| `input` | 输入框内容 |
| `isStreaming` | 是否存在活跃 AI Run |
| `loadingText` | 连接、意图、工具、思考阶段文案 |
| `historyList` | 当前内存中的最近操作记录 |
| `operationStats` | 资产态势 |
| `currentUser` | 当前用户与组织信息 |
| `abortController` | 当前流取消控制 |
| `deltaQueue` | 待应用流增量 |
| `flushTimer` | 32ms 批量刷新定时器 |

### 17.2 状态机

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Connecting: 用户发送
  Connecting --> Streaming: 收到首个增量
  Streaming --> ToolRunning: toolCalls
  ToolRunning --> Streaming: 工具结果/回答
  Streaming --> Completed: onClose
  Connecting --> Failed: onError
  Streaming --> Failed: onError
  ToolRunning --> Failed: onError
  Connecting --> Cancelled: 用户停止
  Streaming --> Cancelled: 用户停止
  ToolRunning --> Cancelled: 用户停止
  Completed --> Idle
  Failed --> Idle
  Cancelled --> Idle
```

### 17.3 当前并发规则

- `isStreaming` 为全局页面级状态。
- 同一时间只允许一个聊天流。
- 开始新流之前会中止旧流。
- 每个查询消息通过 `queryExecuted` 防止重复查询。

当前没有多会话并行运行、Run ID、事件序号和重连去重机制。

## 18. 异常与兜底

### 18.1 聊天流异常

统一显示：

```text
[系统错误] 请求失败，请检查网络或稍后再试。
```

并关闭思考状态。

### 18.2 资产查询异常

在 AI 消息中追加：

```text
[资产查询失败，请检查网络或权限后重试]
```

### 18.3 工单异常

- 业务返回 `success=false`：显示后端错误消息。
- 网络或权限异常：显示工单创建失败提示。

### 18.4 建议增强

- 错误码区分网络、鉴权、权限、限流、工具超时和内容审核。
- 工具失败不影响已生成的解释文本。
- 保留已接收的流式内容，支持重试。
- 查询和工单操作使用 `finalize` 确保 loading 一定结束。
- 使用 Snackbar + 消息内错误块，而不是只用全局提示。

## 19. 安全与内容渲染

### 19.1 当前 Markdown

当前通过 `marked` 转换后使用：

```ts
this.sanitizer.bypassSecurityTrustHtml(html)
```

这意味着模型输出 HTML 不会经过 Angular 默认清洗，存在 XSS 风险。

正式版本必须：

- 禁用原始 HTML。
- 使用 DOMPurify 或严格白名单清洗。
- 限制链接协议和图片域名。
- 对引用来源和卡片字段做运行时校验。
- 不信任模型直接返回的 URL、脚本、样式或 iframe。

### 19.2 权限与隐私

- 资产查询应同时校验当前用户资产范围。
- 工单提交应由后端校验组织、角色和流程权限。
- 不应将完整 Prompt、Token、SQL 或敏感工具参数展示给前端。
- 当前展示的思考过程应是后端生成的执行摘要，不展示模型原始思维链。

## 20. 当前架构风险清单

| 风险 | 影响 | 优先级 |
| --- | --- | --- |
| 正式 API 路径和 Token 为占位值 | 关闭 Mock 后无法请求 | P0 |
| 当前用户组织信息为空 | 工单 deptId/companyId 无效 | P0 |
| Markdown 绕过安全清洗 | XSS 风险 | P0 |
| 查询条件始终为空 | 查询结果不符合用户意图 | P0 |
| 意图和槽位仅由前端正则判断 | 覆盖不足、难以维护 | P1 |
| 停止流不会取消查询请求 | 停止后仍可能更新页面 | P1 |
| SSE 无 Run ID/序号/重连 | 无法可靠恢复和去重 | P1 |
| 历史会话仅存内存 | 刷新丢失、无法选择历史会话 | P1 |
| 导出按钮仅提示成功 | 未真正导出文件 | P2 |
| BPMN 为静态示意 | 与真实流程配置不一致 | P2 |
| 资产总数使用当前页行数 | 分页和总数不准确 | P2 |

## 21. 目标架构建议

```mermaid
flowchart TD
  UI[聊天与卡片组件] --> Facade[AssetAgentFacade]
  Facade --> Store[Conversation Store]
  Facade --> Stream[AgentStreamClient]
  Stream --> BFF[Java AI BFF]
  BFF --> Agent[Agent Orchestrator]
  Agent --> Model[LLM]
  Agent --> CMDBTool[资产查询工具]
  Agent --> ITAMTool[工单工具]
  Agent --> ReportTool[统计报表工具]

  BFF --> Events[SSE 结构化事件]
  Events --> Stream
  Stream --> Facade

  Facade --> Renderer[Artifact Renderer]
  Renderer --> AssetCard[资产卡]
  Renderer --> DraftCard[工单草稿卡]
  Renderer --> CitationCard[引用/依据卡]
  Renderer --> ClarifyCard[追问卡]
  Renderer --> RefusalCard[拒答卡]
```

目标职责：

### 21.1 Java BFF / Agent Orchestrator

- 识别意图、上下文和用户权限。
- 决定 `answer / clarify / call_tool / reject`。
- 维护工具白名单和调用参数 Schema。
- 生成查询条件并执行 CMDB/ITAM 工具。
- 生成标准化 Artifact。
- 统一内容审核、日志和配额。
- 负责会话持久化和上下文裁剪。

### 21.2 Vue/Angular 前端

- 管理会话和消息展示。
- 消费标准 SSE 事件。
- 渲染文本、思考摘要、工具状态和 Artifact。
- 处理停止、重试、空状态、错误和多端适配。
- 不直接决定业务权限，不直接拼装高风险工具请求。

### 21.3 统一 SSE 事件建议

| 事件 | 用途 |
| --- | --- |
| `run_started` | 标识 Run 开始 |
| `step_delta` | 可展示执行摘要 |
| `tool_call_started` | 工具开始 |
| `tool_call_completed` | 工具结束、空结果或失败 |
| `content_delta` | Markdown 正文增量 |
| `artifact` | 资产结果、工单草稿、引用或拒答卡 |
| `clarification` | 必填信息缺失 |
| `refusal` | 安全或权限拒答 |
| `run_error` | 可重试或终止错误 |
| `run_completed` | 本轮结束 |

所有事件建议包含：

```text
schemaVersion
conversationId
runId
messageId
seq
timestamp
```

## 22. 建议实施顺序

### P0：保障可演示与安全

1. 继续默认启用 Mock，确保离线可运行。
2. 修复 Markdown 安全清洗。
3. 明确控制台配置中的 Mock/正式模式提示。
4. 将资产查询、工单提交统一为可取消请求。

### P1：接入真实 Agent

1. 后端输出结构化 Agent Decision。
2. 后端执行 `asset_search`、`work_order_create` 和报表工具。
3. 前端改为消费后端 Artifact，不再从前端工具名推导业务结果。
4. SSE 增加 RunID、事件序号、心跳和错误码。

### P1：完善会话

1. 会话列表和历史消息持久化。
2. 支持会话切换、重命名和删除。
3. 支持停止后继续或重新生成。
4. 恢复用户与组织上下文。

### P2：富交互

1. 动态工单表单 Schema。
2. 引用卡和资产依据卡。
3. 报表图表组件。
4. 真实流程 BPMN。
5. CSV/会话文件导出。

## 23. 验收建议

### 23.1 资产查询

- “查看在库的物理机”返回物理机资产卡。
- “查询虚拟机”返回虚拟机资产卡。
- 卡片支持勾选、全选、CSV 导出。
- 查询失败不破坏当前会话。
- 用户停止后不再追加文本或卡片。

### 23.2 工单

- 从快捷问题生成完整草稿。
- 从资产卡勾选资产后进入工单流程。
- 缺少位置时不能提交。
- 提交成功后显示 Mock/正式工单号。
- 工单类型、资产和位置正确写入请求。

### 23.3 流式体验

- 提交后立即出现 AI 占位消息。
- 思考、工具、回答阶段有明确状态。
- 文本按增量显示而非一次性出现。
- 停止按钮能终止生成。
- 网络异常有可理解提示。

### 23.4 安全

- 模型输出脚本和危险 HTML 被清洗。
- 正式接口使用真实鉴权。
- 用户只能查询权限范围内资产。
- 高风险工单由后端二次校验。

## 24. 结论

当前资产智能问答模块已经具备可演示的完整闭环：

```text
输入问题
  → 意图分流
  → 流式思考与工具事件
  → Mock/真实资产查询
  → Artifact 卡片渲染
  → 勾选资产
  → 工单草稿
  → Mock/真实工单提交
  → 创建成功反馈
```

它适合做客户评审、需求验证和交互原型。正式上线前，核心工作不是继续增加前端分支，而是把意图、权限、工具、查询条件和 Artifact 生成收敛到 Java BFF/Agent Orchestrator，并补齐多会话持久化、SSE 可靠性和 Markdown 安全。

