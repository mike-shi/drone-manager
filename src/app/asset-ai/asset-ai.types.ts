export type ChatRole = 'user' | 'ai';

export interface ChatToolCall {
  id: string;
  name: string;
  args: string;
  status: 'calling' | 'done';
}

export interface ChatStep {
  type: 'reasoning' | 'tool';
  content?: string;
  tool?: ChatToolCall;
  status: 'loading' | 'done';
}

export interface ChatMessage {
  role: ChatRole;
  content: string;
  _expanded?: boolean;
  steps?: ChatStep[];
  isThinking?: boolean;
  artifact?: ChatArtifact;
  createdAt?: number;
}

export type ArtifactKind = 'query_result' | 'work_order_draft' | 'work_order_created';

export interface AssetRow {
  no: string;
  name: string;
  location: string;
  model: string;
  owner: string;
  status: string;
  ciData?: any;
  _refs?: any;
}

export interface QueryResultArtifact {
  kind: 'query_result';
  title: string;
  filters: { label: string; tone: string }[];
  rows: AssetRow[];
  total: number;
  summary: string;
}

export interface WorkOrderSlot {
  name: string;
  label: string;
  value: any;
  required: boolean;
}

export interface WorkOrderDraftArtifact {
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

export interface WorkOrderCreatedArtifact {
  kind: 'work_order_created';
  requestNo: string;
  type: string;
}

export type ChatArtifact = QueryResultArtifact | WorkOrderDraftArtifact | WorkOrderCreatedArtifact;

export interface ChatStreamDelta {
  reasoningContent?: string;
  toolCalls?: any[];
  answerContent?: string;
  artifact?: ChatArtifact;
}

export interface StreamCallbacks {
  onOpen?: () => void;
  onDelta?: (delta: ChatStreamDelta) => void;
  onClose?: () => void;
  onError?: (error: any) => void;
}

export interface WorkOrderType {
  label: string;
  procCode: string;
  keywords: string[];
}
