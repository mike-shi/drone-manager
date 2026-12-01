/** 集团知识中心第一阶段原型 Mock 数据（与 design-system/phase1 静态稿保持一致） */

export interface RecommendItem {
  label: string;
  icon: string;
  title: string;
  reason: string;
  dept: string;
  time: string;
  timeIcon: string;
  status: string;
}

export interface LatestItem {
  title: string;
  dept: string;
  kind: string;
  time: string;
}

export interface SearchResult {
  id: string;
  title: string;
  tags: { text: string; cls: string }[];
  snippet: string;
  keyword: string;
  dept: string;
  updated: string;
  fileType: string;
  views: string;
  source: string;
  clearance: string;
  kind: string;
  evidence: string;
  authority: string;
}

export interface GrantScope {
  title: string;
  code: string;
  count: string;
  icon: string;
  child?: boolean;
  active?: boolean;
}

export interface GrantItem {
  name: string;
  sub: string;
  type: string;
  typeLabel: string;
  icon: string;
  avatarCls: string;
  actions: string[];
  clearance: string;
  clearanceCls: string;
  inherit: string;
  expiry: string;
  status: string;
  statusCls: string;
  expiryWarn?: boolean;
}

export const RECOMMENDATIONS: RecommendItem[] = [
  {
    label: '制度规范', icon: 'file',
    title: '安全生产责任制管理办法（2026 修订版）',
    reason: '与您负责的安全生产目录更新相关，关键条款已完成专业校核。',
    dept: '安全监督部', time: '2 小时前', timeIcon: 'clock', status: '现行有效',
  },
  {
    label: '企业标准', icon: 'bookmark',
    title: '设备巡检标准化作业指导书',
    reason: '来自设备管理专题，包含巡检路线、关键参数与异常处置清单。',
    dept: '生产技术部', time: '昨天', timeIcon: 'clock', status: '已完成校核',
  },
  {
    label: '常见问题', icon: 'message',
    title: '差旅费用报销常见问题与办理口径',
    reason: '近 30 天被同事高频查阅，答案由财务共享中心维护。',
    dept: '财务共享中心', time: '1,286 次浏览', timeIcon: 'eye', status: '持续维护',
  },
];

export const LATEST_ITEMS: LatestItem[] = [
  { title: '集团合同管理实施细则', dept: '法律合规部', kind: '管理制度', time: '今天' },
  { title: '燃机启停操作风险提示', dept: '生产技术部', kind: '技术经验', time: '昨天' },
  { title: '固定资产处置流程指引', dept: '财务管理部', kind: '业务流程', time: '2 天前' },
];

export const QUICK_QUERIES = ['差旅费报销标准', '安全生产责任制', '设备检修规程'];

export const QUICK_LINKS = [
  { title: '安全生产', icon: 'shield', jump: '安全生产' },
  { title: '企业标准', icon: 'bookmark', jump: '企业标准' },
  { title: '规章制度', icon: 'file', jump: '规章制度' },
];

export const SEARCH_RESULTS: SearchResult[] = [
  {
    id: 'r1',
    title: '集团差旅费用管理办法（2026 版）',
    tags: [{ text: '制度', cls: 'tag-primary' }, { text: '现行有效', cls: 'tag-success' }, { text: '内部', cls: '' }],
    snippet: '第三条　员工因公务发生的城市间交通费、住宿费和伙食补助费，按照差旅费报销标准据实报销。住宿费实行分地区限额管理，超出标准部分由个人承担……',
    keyword: '差旅费报销标准',
    dept: '财务共享中心', updated: '更新于 2026-09-20', fileType: 'PDF', views: '3,426 次浏览',
    source: '知识库平台', clearance: '内部', kind: '制度',
    evidence: '匹配段落：第 3 章 费用标准', authority: '权威等级：A',
  },
  {
    id: 'r2',
    title: '差旅费用报销常见问题与办理口径',
    tags: [{ text: '知识条目', cls: 'tag-primary' }, { text: '持续维护', cls: 'tag-success' }, { text: '内部', cls: '' }],
    snippet: '问：出差期间临时改变行程，差旅费报销标准如何执行？答：因公务需要临时改变行程的，应补充审批说明。住宿费按照实际住宿地标准执行，交通费按原审批路线……',
    keyword: '差旅费报销标准',
    dept: '财务共享中心', updated: '更新于 2026-10-08', fileType: 'FAQ', views: '1,286 次浏览',
    source: '知识库平台', clearance: '内部', kind: '手册',
    evidence: '匹配段落：临时改变行程', authority: '权威等级：B',
  },
  {
    id: 'r3',
    title: '差旅费用报销操作指引',
    tags: [{ text: '操作指引', cls: 'tag-primary' }, { text: '现行有效', cls: 'tag-success' }, { text: '公开', cls: '' }],
    snippet: '第 4 步，填写费用明细并上传凭证。系统将依据差旅费报销标准自动校验住宿费限额，超标单据需填写说明并提交上一级审批。',
    keyword: '差旅费报销标准',
    dept: '财务数字化部', updated: '更新于 2026-08-14', fileType: 'DOCX', views: '928 次浏览',
    source: 'OA 公文', clearance: '公开', kind: '手册',
    evidence: '匹配段落：费用明细校验', authority: '权威等级：B',
  },
];

export const FACETS = [
  { title: '知识类型', key: 'kind', multi: true, options: [
    { label: '制度', count: '18', value: '制度' },
    { label: '标准', count: '7', value: '标准' },
    { label: '手册', count: '6', value: '手册' },
  ] },
  { title: '来源系统', key: 'source', multi: true, options: [
    { label: '知识库平台', count: '23', value: '知识库平台' },
    { label: 'OA 公文', count: '9', value: 'OA 公文' },
    { label: '浙能办', count: '4', value: '浙能办' },
  ] },
  { title: '密级', key: 'clearance', multi: true, options: [
    { label: '公开', count: '12', value: '公开' },
    { label: '内部', count: '24', value: '内部' },
    { label: '受控', count: '3', value: '受控' },
  ] },
  { title: '时间范围', key: 'time', multi: false, options: [
    { label: '不限', value: '不限' },
    { label: '近一年', value: '近一年' },
    { label: '近三年', value: '近三年' },
  ] },
];

export const GRANT_SCOPES: GrantScope[] = [
  { title: '集团知识资产', code: 'KS-GROUP-001', count: '12,684', icon: 'folder' },
  { title: '安全生产知识空间', code: 'KS-SAFE-012', count: '1,286', icon: 'shield', active: true },
  { title: '应急预案', code: 'KS-SAFE-EM-01', count: '328', icon: 'file', child: true },
  { title: '设备管理', code: 'KS-SAFE-EQ-02', count: '612', icon: 'file', child: true },
  { title: '财务共享知识空间', code: 'KS-FIN-004', count: '968', icon: 'folder' },
  { title: '生产技术知识空间', code: 'KS-PROD-007', count: '2,104', icon: 'folder' },
];

export const GRANT_ITEMS: GrantItem[] = [
  {
    name: '安全监督部', sub: '集团总部 · 42 人', type: 'org', typeLabel: '组织', icon: 'building', avatarCls: 'object-org',
    actions: ['查看', '检索', '预览', '下载'], clearance: '内部', clearanceCls: 'tag-warning', inherit: '含下级',
    expiry: '长期有效', status: '生效中', statusCls: 'tag-success',
  },
  {
    name: '安全知识专员', sub: '平台角色 · 18 人', type: 'role', typeLabel: '角色', icon: 'shield', avatarCls: 'object-role',
    actions: ['查看', '检索', '预览', '管理'], clearance: '内部', clearanceCls: 'tag-warning', inherit: '不继承',
    expiry: '2027-06-30', status: '生效中', statusCls: 'tag-success',
  },
  {
    name: '林书禾', sub: '安全监督部 · 知识专员', type: 'user', typeLabel: '个人', icon: '', avatarCls: 'object-user',
    actions: ['查看', '检索', '预览'], clearance: '受控', clearanceCls: 'tag-warning', inherit: '定向授权',
    expiry: '7 天后到期', status: '即将到期', statusCls: 'tag-warning', expiryWarn: true,
  },
  {
    name: '应急预案项目组', sub: '虚拟团队 · 16 人', type: 'team', typeLabel: '虚拟团队', icon: 'team', avatarCls: 'object-team',
    actions: ['查看', '检索', '预览', '下载'], clearance: '内部', clearanceCls: 'tag-warning', inherit: '团队范围',
    expiry: '2026-12-31', status: '生效中', statusCls: 'tag-success',
  },
  {
    name: 'ERP 智能助手', sub: '应用身份 · app-erp-ai', type: 'app', typeLabel: '应用', icon: 'grid', avatarCls: 'object-app',
    actions: ['检索', '获取片段'], clearance: '内部', clearanceCls: 'tag-warning', inherit: 'Scope 限定',
    expiry: '2027-03-31', status: '生效中', statusCls: 'tag-success',
  },
];

export const GRANT_FILTERS = [
  { label: '全部', value: 'all' },
  { label: '组织', value: 'org' },
  { label: '角色', value: 'role' },
  { label: '个人', value: 'user' },
  { label: '团队', value: 'team' },
  { label: '标签', value: 'tag' },
  { label: '应用', value: 'app' },
];

export const RULE_DIMENSIONS = [
  { icon: 'building', title: '组织维度', desc: '按集团、公司、部门或虚拟团队授权；沿组织树继承，下级只能收紧，不能突破上级范围。' },
  { icon: 'users', title: '个人维度', desc: '支持个人知识空间、点对点共享和定向授权；授权可设置有效期，到期自动回收。' },
  { icon: 'shield', title: '角色维度', desc: '角色决定可执行的操作，不直接决定可见内容；外部应用仅授予完成业务所需的最小 Scope。' },
  { icon: 'lock', title: '内容维度', desc: '公开、内部、受控、秘密四级密级；与组织授权取交集，按密级就高不就低执行。' },
];

export const PERMISSION_RULES = [
  '没有授权即不可见，所有鉴权在服务端完成。',
  '检索、摘要、引用、预览、图谱和导出均须过滤。',
  '新知识默认仅创建者与指定范围可见，按最小权限授权。',
  '高密级、跨公司访问与批量导出必须进入审批流程。',
  '任何授权、收权与密级变更均须留痕。',
  '权限解释不得泄露无权内容的标题或存在性。',
];

export const MATRIX_ROLES = ['普通员工', '知识专员', '审核员', '业务专家', '组织管理员', '集团管理员'];

export const MATRIX_ROWS: { ability: string; states: { text: string; cls: string; icon?: string }[] }[] = [
  { ability: '浏览与检索', states: [
    { text: '允许', cls: 'allow', icon: 'check' }, { text: '允许', cls: 'allow', icon: 'check' }, { text: '允许', cls: 'allow', icon: 'check' },
    { text: '允许', cls: 'allow', icon: 'check' }, { text: '允许', cls: 'allow', icon: 'check' }, { text: '允许', cls: 'allow', icon: 'check' },
  ] },
  { ability: '上传知识', states: [
    { text: '允许', cls: 'allow', icon: 'check' }, { text: '允许', cls: 'allow', icon: 'check' }, { text: '按范围', cls: 'partial' },
    { text: '按范围', cls: 'partial' }, { text: '允许', cls: 'allow', icon: 'check' }, { text: '允许', cls: 'allow', icon: 'check' },
  ] },
  { ability: '审核发布', states: [
    { text: '禁止', cls: 'deny' }, { text: '提交', cls: 'partial' }, { text: '允许', cls: 'allow', icon: 'check' },
    { text: '专业校核', cls: 'partial' }, { text: '允许', cls: 'allow', icon: 'check' }, { text: '允许', cls: 'allow', icon: 'check' },
  ] },
  { ability: '授权与收权', states: [
    { text: '禁止', cls: 'deny' }, { text: '禁止', cls: 'deny' }, { text: '禁止', cls: 'deny' },
    { text: '禁止', cls: 'deny' }, { text: '本组织', cls: 'partial' }, { text: '允许', cls: 'allow', icon: 'check' },
  ] },
  { ability: '审计查看', states: [
    { text: '禁止', cls: 'deny' }, { text: '禁止', cls: 'deny' }, { text: '审核记录', cls: 'partial' },
    { text: '禁止', cls: 'deny' }, { text: '本组织', cls: 'partial' }, { text: '允许', cls: 'allow', icon: 'check' },
  ] },
  { ability: '应用 API 调用', states: [
    { text: '禁止', cls: 'deny' }, { text: '工具授权', cls: 'partial' }, { text: '禁止', cls: 'deny' },
    { text: '禁止', cls: 'deny' }, { text: 'Scope', cls: 'partial' }, { text: '允许', cls: 'allow', icon: 'check' },
  ] },
];

export const APPROVAL_ITEMS = [
  { applicant: '周明远', object: '电力股份安全部', content: '跨公司查看', rule: '跨公司', time: '今天 13:28' },
  { applicant: '林书禾', object: '应急预案项目组', content: '批量导出', rule: '敏感操作', time: '今天 10:12' },
  { applicant: '系统管理员', object: '供应链知识助手', content: '新增 API Scope', rule: '应用权限', time: '昨天 17:46' },
];

export const AUDIT_LOGS = [
  { time: '15:42', operator: '陈予安', type: '新增授权', object: '应急预案项目组', summary: '增加“下载”权限，有效期至 2026-12-31', result: '成功' },
  { time: '14:18', operator: '陈予安', type: '收紧权限', object: '安全知识专员', summary: '移除“批量导出”，权限即时生效', result: '成功' },
  { time: '11:03', operator: '系统任务', type: '到期回收', object: '外部应用 · app-legacy', summary: '授权到期，自动回收全部 Scope', result: '成功' },
];

/* ============ 知识目录页 ============ */
export interface DirectoryNode {
  id: string;
  parentId: string | null;
  title: string;
  count: string;
  crumb: string;
  expanded?: boolean;
}

/** 多级目录树（最多 5 层），parentId 建立层级关系 */
export const DIRECTORY_NODES: DirectoryNode[] = [
  { id: 'root', parentId: null, title: '集团知识资产', count: '12,684', crumb: '首页 / 知识目录', expanded: true },
  { id: 'zhengdu', parentId: 'root', title: '制度规范', count: '3,286', crumb: '首页 / 知识目录 / 制度规范', expanded: true },
  { id: 'anquan', parentId: 'zhengdu', title: '安全生产', count: '1,286', crumb: '首页 / 知识目录 / 制度规范 / 安全生产', expanded: true },
  { id: 'yingji', parentId: 'anquan', title: '应急预案', count: '328', crumb: '首页 / 知识目录 / 制度规范 / 安全生产 / 应急预案', expanded: true },
  { id: 'yingji-zonghe', parentId: 'yingji', title: '综合应急预案', count: '96', crumb: '首页 / 知识目录 / 制度规范 / 安全生产 / 应急预案 / 综合应急预案' },
  { id: 'shebei', parentId: 'anquan', title: '设备管理', count: '612', crumb: '首页 / 知识目录 / 制度规范 / 安全生产 / 设备管理' },
  { id: 'zuoye', parentId: 'anquan', title: '作业规程', count: '346', crumb: '首页 / 知识目录 / 制度规范 / 安全生产 / 作业规程' },
  { id: 'guizhang', parentId: 'zhengdu', title: '规章制度', count: '1,460', crumb: '首页 / 知识目录 / 制度规范 / 规章制度' },
  { id: 'hegui', parentId: 'zhengdu', title: '合规管理', count: '540', crumb: '首页 / 知识目录 / 制度规范 / 合规管理' },
  { id: 'biaozhun', parentId: 'root', title: '企业标准', count: '2,418', crumb: '首页 / 知识目录 / 企业标准' },
  { id: 'jishu-bz', parentId: 'biaozhun', title: '技术标准', count: '1,204', crumb: '首页 / 知识目录 / 企业标准 / 技术标准' },
  { id: 'guanli-bz', parentId: 'biaozhun', title: '管理标准', count: '898', crumb: '首页 / 知识目录 / 企业标准 / 管理标准' },
  { id: 'liucheng', parentId: 'root', title: '业务流程', count: '2,106', crumb: '首页 / 知识目录 / 业务流程' },
  { id: 'caiwu-lc', parentId: 'liucheng', title: '财务管理', count: '675', crumb: '首页 / 知识目录 / 业务流程 / 财务管理' },
  { id: 'caigou-lc', parentId: 'liucheng', title: '采购管理', count: '522', crumb: '首页 / 知识目录 / 业务流程 / 采购管理' },
  { id: 'jingyan', parentId: 'root', title: '技术经验', count: '4,874', crumb: '首页 / 知识目录 / 技术经验' },
];

export interface DirectoryItem {
  id: string;
  kind: string;
  icon: string;
  title: string;
  desc: string;
  dept: string;
  time: string;
  status: string;
  statusCls: string;
  clearance: string;
}

export const DIRECTORY_ITEMS: DirectoryItem[] = [
  { id: 'd1', kind: '制度', icon: 'file', title: '安全生产责任制管理办法（2026 修订版）', desc: '明确集团各级单位、部门及岗位的安全生产职责、考核方式与责任追究机制，适用于集团及所属企业。', dept: '安全监督部', time: '2026-10-18', status: '现行有效', statusCls: 'tag-success', clearance: '内部' },
  { id: 'd2', kind: '制度', icon: 'file', title: '生产安全事故应急预案管理规范', desc: '规范综合预案、专项预案与现场处置方案的编制、评审、发布、演练和修订要求。', dept: '安全监督部', time: '2026-09-26', status: '现行有效', statusCls: 'tag-success', clearance: '受控' },
  { id: 'd3', kind: '标准', icon: 'bookmark', title: '设备巡检标准化作业指导书', desc: '覆盖汽机、锅炉、电气等主要设备巡检路线、关键参数、判断标准及异常处置要求。', dept: '生产技术部', time: '2026-09-12', status: '现行有效', statusCls: 'tag-success', clearance: '内部' },
  { id: 'd4', kind: '手册', icon: 'bookmark', title: '燃机运行操作手册（第三分册）', desc: '包含燃机启停操作步骤、运行监视参数、常见报警处置和典型操作票示例。', dept: '运行管理部', time: '2026-08-30', status: '现行有效', statusCls: 'tag-success', clearance: '受控' },
  { id: 'd5', kind: '音视频', icon: 'layers', title: '有限空间作业安全培训（视频）', desc: '通过典型作业场景演示有限空间风险辨识、气体检测、监护和应急救援流程。', dept: '安全培训中心', time: '00:28:36', status: '已完成转写', statusCls: 'tag-success', clearance: '内部' },
];

export const DIRECTORY_FILTERS = ['全部', '制度', '标准', '手册', '音视频'];

/* ============ 知识预览页 ============ */
export interface PreviewMeta { label: string; value: string; tag?: boolean; }
export const PREVIEW_META: PreviewMeta[] = [
  { label: '责任部门', value: '财务共享中心' },
  { label: '知识目录', value: '制度规范 / 财务管理' },
  { label: '密级', value: '内部', tag: true },
  { label: '来源系统', value: '知识库平台' },
  { label: '当前版本', value: 'V3.2 · 2026-09-20' },
  { label: '有效期限', value: '长期有效，年度复审' },
];
export const RELATED_ITEMS = [
  '差旅费用报销常见问题与办理口径',
  '集团费用报销审批权限表',
  '差旅费用报销操作指引',
];

/* ============ 身份与组织页 ============ */
export interface OrgNode {
  title: string;
  level: number;
  count: string;
  icon: string;
  code: string;
  leader: string;
  parent: string;
}
export const ORG_NODES: OrgNode[] = [
  { title: '集团总部', level: 1, count: '1,286', icon: 'building', code: 'GROUP-000', leader: '陈予安', parent: '—' },
  { title: '浙江能源股份有限公司', level: 2, count: '628', icon: 'building', code: 'ZNE-1000', leader: '周明远', parent: '集团总部' },
  { title: '集团财务共享中心', level: 3, count: '68', icon: 'users', code: 'ZNE-1010', leader: '许嘉宁', parent: '浙江能源股份有限公司' },
  { title: '安全监督部', level: 3, count: '42', icon: 'users', code: 'ZNE-1020', leader: '林书禾', parent: '浙江能源股份有限公司' },
  { title: '生产技术部', level: 3, count: '56', icon: 'users', code: 'ZNE-1030', leader: '沈知远', parent: '浙江能源股份有限公司' },
  { title: '浙江浙能电力股份有限公司', level: 2, count: '386', icon: 'building', code: 'ZNE-2000', leader: '郑立新', parent: '集团总部' },
  { title: '浙江浙能燃气股份有限公司', level: 2, count: '272', icon: 'building', code: 'ZNE-3000', leader: '何文彬', parent: '集团总部' },
  { title: '虚拟团队', level: 2, count: '186', icon: 'team', code: 'VIRTUAL', leader: '动态维护', parent: '集团总部' },
];

export interface Member {
  avatar: string;
  name: string;
  dept: string;
  position: string;
  role: string;
  status: string;
  statusCls: string;
}
export const ORG_MEMBERS: Member[] = [
  { avatar: '施', name: '施胡炜', dept: '知识管理部', position: '知识运营主管', role: '集团知识管理员', status: '已同步', statusCls: 'tag-success' },
  { avatar: '周', name: '周明远', dept: '综合办公室', position: '部门负责人', role: '公司管理员', status: '已同步', statusCls: 'tag-success' },
  { avatar: '林', name: '林书禾', dept: '安全监督部', position: '安全管理专员', role: '知识专员', status: '已同步', statusCls: 'tag-success' },
  { avatar: '沈', name: '沈知远', dept: '生产技术部', position: '汽机专工', role: '业务专家', status: '信息待确认', statusCls: 'tag-warning' },
  { avatar: '许', name: '许嘉宁', dept: '财务共享中心', position: '财务审核员', role: '审核员', status: '已同步', statusCls: 'tag-success' },
];

