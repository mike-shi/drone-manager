/** 文档上传 / 编辑 / 审核流程的数据契约（与后端 kb-document-mock.data.ts 保持一致） */

export type KbDocStatus = 'draft' | 'pending' | 'published' | 'rejected';
export type KbClearance = '公开' | '内部' | '机密';
export type KbRole = 'user' | 'admin';
export type KbChangeType = '新增文档' | '修改文档';

export interface KbAttachment {
  id: string;
  name: string;
  ext: string;
  sizeMB: number;
  version: string;
  addedAt: string;
  /** 后端可访问地址 */
  url?: string;
}

export interface KbDocument {
  id: string;
  title: string;
  category: string;
  type: KbChangeType;
  status: KbDocStatus;
  clearance: KbClearance;
  tags: string[];
  summary: string;
  owner: string;
  ownerOrg: string;
  updatedAt: string;
  submittedAt?: string;
  baseVersion: string;
  draftVersion: string;
  publishedVersion?: string;
  bodyHtml: string;
  /** 线上版本正文；后端提供该字段时，已发布文档可切换查看线上版与提交稿 */
  onlineHtml?: string;
  attachments: KbAttachment[];
  changeReason?: string;
  rejectReason?: string;
}

export interface KbReviewCheck {
  label: string;
  checked: boolean;
}

export interface KbReviewTask {
  id: string;
  docId: string;
  title: string;
  submitter: string;
  submitterOrg: string;
  type: KbChangeType;
  versionFrom: string;
  versionTo: string;
  submittedAt: string;
  waiting: string;
  status: 'pending' | 'approved' | 'rejected';
  changeReason: string;
  checklist: KbReviewCheck[];
  onlineHtml: string;
  diffHtml: string;
  comment?: string;
}

export interface KbNotification {
  id: string;
  type: 'review' | 'system';
  icon: string;
  kind: 'success' | 'danger' | 'info';
  title: string;
  desc: string;
  time: string;
  unread: boolean;
  docId?: string;
  toUser?: string;
}

export interface KbVersionEvent {
  version: string;
  label: string;
  time: string;
  operator: string;
  status: KbDocStatus | 'archived';
}

export interface KbDocumentStats {
  pending: number;
  published: number;
  rejected: number;
  draft: number;
  pendingOverdue: number;
}

export interface KbReviewStats {
  pending: number;
  processedToday: number;
  approvedToday: number;
  rejectedToday: number;
  avgHours: number;
  overdue: number;
}

/** 附件入参：id/addedAt/url 由后端生成，提交时只传元信息 */
export interface KbAttachmentInput {
  name: string;
  ext: string;
  sizeMB: number;
  version: string;
}

export interface KbSubmitDto {
  title: string;
  category: string;
  clearance: KbClearance;
  tags: string[];
  summary: string;
  bodyHtml: string;
  attachments: KbAttachment[];
  changeReason?: string;
}

export const STATUS_LABELS: Record<KbDocStatus, string> = {
  draft: '草稿',
  pending: '待审核',
  published: '已发布',
  rejected: '被驳回',
};

export const STATUS_CLASSES: Record<KbDocStatus, string> = {
  draft: 'badge-draft',
  pending: 'badge-pending',
  published: 'badge-published',
  rejected: 'badge-rejected',
};
