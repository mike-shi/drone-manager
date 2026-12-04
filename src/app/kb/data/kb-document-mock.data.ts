/** 文档上传 / 编辑 / 审核流程的 Mock 数据契约（原型阶段） */

export type KbDocStatus = 'draft' | 'pending' | 'published' | 'rejected';
export type KbClearance = '公开' | '内部' | '机密';
export type KbRole = 'user' | 'admin';

export interface KbAttachment {
  id: string;
  name: string;
  ext: string;
  sizeMB: number;
  version: string;
  addedAt: string;
}

export interface KbDocument {
  id: string;
  title: string;
  category: string;
  type: '新增文档' | '修改文档';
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
  type: '新增文档' | '修改文档';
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

export interface KbSubmitDto {
  title: string;
  category: string;
  clearance: KbClearance;
  tags: string[];
  summary: string;
  bodyHtml: string;
  attachments: KbAttachment[];
  changeReason: string;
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

export const MOCK_EDITOR_HTML = `
  <h2>第一章 总则</h2>
  <p>为规范低空空域的使用与管理，保障飞行安全与运行效率，依据相关管理规定，结合本平台实际情况，制定本规范。</p>
  <p>本规范适用于本平台内所有涉及低空空域申请、审批、监控与数据归档的业务活动。</p>
  <h2>第二章 空域分类</h2>
  <p>空域按照运行风险与管理要求划分为管制空域、监视空域与报告空域三类。各类空域的准入条件与审批流程见附录 A。</p>
  <ul><li>管制空域：需提前提交飞行计划；</li><li>监视空域：需实时报送飞行动态；</li><li>报告空域：事后备案即可。</li></ul>
`;

export const MOCK_ONLINE_HTML = `
  <h2>第一章 总则</h2>
  <p>为规范低空空域的使用与管理，保障飞行安全与运行效率，依据相关管理规定，结合本平台实际情况，制定本规范。</p>
  <h2>第二章 空域分类</h2>
  <p>空域按照运行风险与管理要求划分为管制空域、监视空域与报告空域三类。</p>
  <ul><li>管制空域：需提前 24 小时提交飞行计划；</li><li>监视空域：需实时报送飞行动态；</li><li>报告空域：事后备案即可。</li></ul>
`;

export const MOCK_DIFF_HTML = `
  <h2>第一章 总则</h2>
  <p>为规范低空空域的使用与管理，保障飞行安全与运行效率，依据相关管理规定，结合本平台实际情况，制定本规范。</p>
  <h2>第二章 空域分类</h2>
  <ul><li>管制空域：需提前 <span class="diff-add">12 小时</span><span class="diff-del">24 小时</span>提交飞行计划；</li></ul>
  <h2 class="diff-add">第三章 数据留存</h2>
  <p class="diff-add">飞行计划与审批记录应至少留存 3 年，涉密数据按密级管理要求单独归档。</p>
`;

export const MOCK_REVIEW_CHECKLIST: string[] = [
  '内容完整、无错别字',
  '密级标注正确',
  '引用与附件可访问',
  '符合知识库发布规范',
];

export const MOCK_DOCUMENTS: KbDocument[] = [
  {
    id: 'd1', title: '低空空域管理规范（2026 版）', category: '制度规范', type: '修改文档',
    status: 'pending', clearance: '内部', tags: ['空域', '规范', '2026'],
    summary: '按 2026 版要求调整管制空域计划提交时限，并新增数据留存章节。',
    owner: '林晓', ownerOrg: '空域管理部', updatedAt: '2026-12-04 09:20', submittedAt: '2026-12-04 09:20',
    baseVersion: 'v3', draftVersion: 'v4', bodyHtml: MOCK_EDITOR_HTML,
    attachments: [
      { id: 'a1', name: '空域分类附录A.pdf', ext: 'PDF', sizeMB: 1.8, version: 'v2', addedAt: '2026-12-04 09:10' },
      { id: 'a2', name: '审批流程图.xlsx', ext: 'XLSX', sizeMB: 0.32, version: 'v1', addedAt: '2026-12-04 09:12' },
    ],
    changeReason: '按 2026 版空域管理要求，将管制空域计划提交时限由 24 小时调整为 12 小时，并新增数据留存章节。',
  },
  {
    id: 'd2', title: '无人机巡检作业操作流程', category: '操作手册', type: '新增文档',
    status: 'published', clearance: '内部', tags: ['无人机', '巡检', '流程'],
    summary: '规定无人机巡检作业的准备、执行与结果归档步骤。',
    owner: '林晓', ownerOrg: '空域管理部', updatedAt: '2026-12-01 14:06',
    baseVersion: 'v2', draftVersion: 'v2', publishedVersion: 'v2', bodyHtml: MOCK_EDITOR_HTML,
    attachments: [],
  },
  {
    id: 'd3', title: '低空航线风险评估模板', category: '技术方案', type: '新增文档',
    status: 'draft', clearance: '内部', tags: ['航线', '风险'],
    summary: '用于新开航线的风险评估记录模板。',
    owner: '林晓', ownerOrg: '空域管理部', updatedAt: '2026-11-30 11:42',
    baseVersion: 'v1', draftVersion: 'v1', bodyHtml: MOCK_EDITOR_HTML, attachments: [],
  },
  {
    id: 'd4', title: '飞行计划审批时限调整说明', category: '制度规范', type: '新增文档',
    status: 'rejected', clearance: '公开', tags: ['审批', '时限'],
    summary: '说明审批时限调整的依据与影响范围。',
    owner: '林晓', ownerOrg: '空域管理部', updatedAt: '2026-11-28 16:30',
    baseVersion: 'v1', draftVersion: 'v1', bodyHtml: MOCK_EDITOR_HTML, attachments: [],
    rejectReason: '缺少制度原文引用，请补充依据后重新提交。',
  },
  {
    id: 'd5', title: '空域数据留存与归档规范', category: '制度规范', type: '修改文档',
    status: 'pending', clearance: '内部', tags: ['数据', '归档'],
    summary: '明确飞行计划与审批记录的留存期限与归档密级。',
    owner: '周敏', ownerOrg: '数据治理部', updatedAt: '2026-12-03 17:55', submittedAt: '2026-12-03 17:55',
    baseVersion: 'v1', draftVersion: 'v2', bodyHtml: MOCK_EDITOR_HTML, attachments: [],
    changeReason: '新增 3 年留存要求。',
  },
  {
    id: 'd6', title: '地面站设备配置清单', category: '操作手册', type: '新增文档',
    status: 'pending', clearance: '公开', tags: ['地面站', '设备'],
    summary: '地面站标准配置与验收清单。',
    owner: '陈昊', ownerOrg: '运行保障部', updatedAt: '2026-12-04 10:12', submittedAt: '2026-12-04 10:12',
    baseVersion: 'v1', draftVersion: 'v1', bodyHtml: MOCK_EDITOR_HTML, attachments: [],
    changeReason: '新增设备清单。',
  },
  {
    id: 'd7', title: '低空气象风险分级方法', category: '技术方案', type: '新增文档',
    status: 'draft', clearance: '内部', tags: ['气象', '风险'],
    summary: '低空气象风险的分级指标与判定方法。',
    owner: '林晓', ownerOrg: '空域管理部', updatedAt: '2026-11-26 09:15',
    baseVersion: 'v1', draftVersion: 'v1', bodyHtml: MOCK_EDITOR_HTML, attachments: [],
  },
  {
    id: 'd8', title: '应急处置预案（2025 版）', category: '制度规范', type: '修改文档',
    status: 'published', clearance: '机密', tags: ['应急', '预案'],
    summary: '异常事件处置流程与责任人清单。',
    owner: '林晓', ownerOrg: '空域管理部', updatedAt: '2026-11-20 13:20',
    baseVersion: 'v5', draftVersion: 'v5', publishedVersion: 'v5', bodyHtml: MOCK_EDITOR_HTML, attachments: [],
  },
];

export const MOCK_REVIEW_TASKS: KbReviewTask[] = [
  {
    id: 'r1', docId: 'd1', title: '低空空域管理规范（2026 版）', submitter: '林晓', submitterOrg: '空域管理部',
    type: '修改文档', versionFrom: 'v3', versionTo: 'v4', submittedAt: '2026-12-04 09:20', waiting: '4 小时',
    status: 'pending', changeReason: '将管制空域计划提交时限由 24 小时调整为 12 小时，并新增数据留存章节。',
    checklist: MOCK_REVIEW_CHECKLIST.map((label) => ({ label, checked: false })),
    onlineHtml: MOCK_ONLINE_HTML, diffHtml: MOCK_DIFF_HTML,
  },
  {
    id: 'r2', docId: 'd5', title: '空域数据留存与归档规范', submitter: '周敏', submitterOrg: '数据治理部',
    type: '修改文档', versionFrom: 'v1', versionTo: 'v2', submittedAt: '2026-12-03 17:55', waiting: '19 小时',
    status: 'pending', changeReason: '新增飞行记录 3 年留存要求。',
    checklist: MOCK_REVIEW_CHECKLIST.map((label) => ({ label, checked: false })),
    onlineHtml: MOCK_ONLINE_HTML, diffHtml: MOCK_DIFF_HTML,
  },
  {
    id: 'r3', docId: 'd6', title: '地面站设备配置清单', submitter: '陈昊', submitterOrg: '运行保障部',
    type: '新增文档', versionFrom: '—', versionTo: 'v1', submittedAt: '2026-12-04 10:12', waiting: '3 小时',
    status: 'pending', changeReason: '新增地面站标准配置清单。',
    checklist: MOCK_REVIEW_CHECKLIST.map((label) => ({ label, checked: false })),
    onlineHtml: MOCK_ONLINE_HTML, diffHtml: MOCK_DIFF_HTML,
  },
  {
    id: 'r4', docId: 'x1', title: '低空航线风险评估报告', submitter: '王倩', submitterOrg: '运行保障部',
    type: '新增文档', versionFrom: '—', versionTo: 'v1', submittedAt: '2026-12-03 08:30', waiting: '29 小时',
    status: 'pending', changeReason: '新增航线风险评估报告。',
    checklist: MOCK_REVIEW_CHECKLIST.map((label) => ({ label, checked: false })),
    onlineHtml: MOCK_ONLINE_HTML, diffHtml: MOCK_DIFF_HTML,
  },
];

export const MOCK_NOTIFICATIONS: KbNotification[] = [
  {
    id: 'n1', type: 'review', icon: 'x', kind: 'danger', title: '你的文档被驳回',
    desc: '《飞行计划审批时限调整说明》需补充制度依据后重新提交。', time: '11-28 16:32', unread: true, docId: 'd4',
  },
  {
    id: 'n2', type: 'review', icon: 'clock', kind: 'info', title: '审核进度更新',
    desc: '《低空空域管理规范（2026 版）》已进入管理员审核队列。', time: '12-04 09:22', unread: true, docId: 'd1',
  },
  {
    id: 'n3', type: 'review', icon: 'check', kind: 'success', title: '文档审核通过',
    desc: '《无人机巡检作业操作流程》已发布到知识库。', time: '12-01 14:10', unread: false, docId: 'd2',
  },
  {
    id: 'n4', type: 'system', icon: 'info', kind: 'info', title: '知识库存储容量提醒',
    desc: '当前空间已使用 68%，建议清理历史附件。', time: '11-30 08:00', unread: false,
  },
];
