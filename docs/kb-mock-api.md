# 集团知识中心 Mock 接口文档

> **版本**：v1.0（第一阶段原型）  
> **更新日期**：2026-12-01  
> **数据源**：`src/app/kb/data/kb-mock.data.ts`、`src/app/kb/data/kb-auth.service.ts`  
> **适用页面**：P101 首页 / P102 知识目录 / P401 统一检索 / P402 知识预览 / P801 身份与组织 / P802 权限中心

---

## 1. 文档约定

### 1.1 接口类型

本项目原型阶段有两类接口，文档中统一按 REST 风格描述：

| 类型 | 说明 | 数据源 | 是否发起网络请求 |
|------|------|--------|------------------|
| **真实 HTTP 接口** | 认证模块，已对接后端 | `kb-auth.service.ts` | 是（经 `/api` 代理） |
| **本地 Mock 接口** | 其余业务数据，原型以 TypeScript 常量就地提供 | `kb-mock.data.ts` | 否（组件直接 import） |

> 本地 Mock 接口没有真实 HTTP 端点，文中的「建议端点」是供后端正式实现时对齐的 REST 契约，前端可在接入时把常量 import 替换为对应请求。

### 1.2 通用响应结构

真实 HTTP 接口（认证）成功响应：

```json
{ "code": 200, "message": "success", "data": { "info": { "token": "<JWT>" } } }
```

错误响应存在两种格式，前端均已兼容：

```json
// 格式 A：业务错误码（HTTP 200）
{ "code": 400, "message": "手机号或密码错误" }

// 格式 B：NestJS 默认错误（HTTP 4xx）
{ "message": "用户已存在", "error": "Conflict", "statusCode": 409 }
```

本地 Mock 接口的响应即对应导出常量的值，无需外层包装。

### 1.3 字段类型与通用枚举

| 记号 | 含义 |
|------|------|
| `string` | 字符串 |
| `number` | 数字 |
| `boolean` | 布尔值 |
| `T[]` | 数组 |
| `?` | 可选字段 |

通用枚举取值：

- **状态样式类 `statusCls`**：`tag-success`（正常）/ `tag-warning`（需注意）/ `tag-danger`（异常）
- **标签样式类 `cls`**：`tag-primary` / `tag-success` / `tag-warning` / `""`（默认）
- **知识类型 `kind`**：`制度` / `标准` / `手册` / `音视频`
- **密级 `clearance`**：`公开` / `内部` / `受控` / `秘密`
- **授权对象类型 `type`**：`org`（组织）/ `role`（角色）/ `user`（个人）/ `team`（虚拟团队）/ `tag`（标签）/ `app`（应用）

---

## 2. 接口总览

| 编号 | 模块 | 接口名称 | 数据来源常量 | 建议端点 | 消费页面 |
|------|------|----------|--------------|----------|----------|
| A-01 | 认证 | 登录 | —（真实 HTTP） | `POST /api/user/login` | `/login` |
| A-02 | 认证 | 注册 | —（真实 HTTP） | `POST /api/user/register` | `/register` |
| H-01 | 首页 | 为你推荐 | `RECOMMENDATIONS` | `GET /api/kb/home/recommendations` | P101 |
| H-02 | 首页 | 最新发布 | `LATEST_ITEMS` | `GET /api/kb/home/latest` | P101 |
| H-03 | 首页 | 热门查询 | `QUICK_QUERIES` | `GET /api/kb/home/quick-queries` | P101 |
| H-04 | 首页 | 快捷入口 | `QUICK_LINKS` | `GET /api/kb/home/quick-links` | P101 |
| S-01 | 检索 | 检索结果 | `SEARCH_RESULTS` | `GET /api/kb/search/results` | P401 |
| S-02 | 检索 | 分面筛选定义 | `FACETS` | `GET /api/kb/search/facets` | P401 |
| D-01 | 目录 | 目录树 | `DIRECTORY_NODES` | `GET /api/kb/directory/nodes` | P102 |
| D-02 | 目录 | 目录知识列表 | `DIRECTORY_ITEMS` | `GET /api/kb/directory/items` | P102 |
| D-03 | 目录 | 类型筛选项 | `DIRECTORY_FILTERS` | `GET /api/kb/directory/filters` | P102 |
| V-01 | 预览 | 知识元信息 | `PREVIEW_META` | `GET /api/kb/preview/meta` | P402 |
| V-02 | 预览 | 相关知识 | `RELATED_ITEMS` | `GET /api/kb/preview/related` | P402 |
| P-01 | 权限 | 授权范围（知识空间） | `GRANT_SCOPES` | `GET /api/kb/permission/scopes` | P802 |
| P-02 | 权限 | 授权列表 | `GRANT_ITEMS` | `GET /api/kb/permission/grants` | P802 |
| P-03 | 权限 | 授权对象类型筛选 | `GRANT_FILTERS` | `GET /api/kb/permission/grant-filters` | P802 |
| P-04 | 权限 | 继承与规则维度 | `RULE_DIMENSIONS` | `GET /api/kb/permission/rule-dimensions` | P802 |
| P-05 | 权限 | 权限铁律 | `PERMISSION_RULES` | `GET /api/kb/permission/rules` | P802 |
| P-06 | 权限 | 角色列表 | `MATRIX_ROLES` | `GET /api/kb/permission/roles` | P802 |
| P-07 | 权限 | 角色能力矩阵 | `MATRIX_ROWS` | `GET /api/kb/permission/matrix` | P802 |
| P-08 | 权限 | 待审批列表 | `APPROVAL_ITEMS` | `GET /api/kb/permission/approvals` | P802 |
| P-09 | 权限 | 审计日志 | `AUDIT_LOGS` | `GET /api/kb/permission/audit-logs` | P802 |
| O-01 | 组织 | 组织树 | `ORG_NODES` | `GET /api/kb/organization/nodes` | P801 |
| O-02 | 组织 | 组织成员 | `ORG_MEMBERS` | `GET /api/kb/organization/members` | P801 |
| O-03 | 组织 | 组织指标卡 | `metrics`（组件内联） | `GET /api/kb/organization/metrics` | P801 |

---

## 3. 认证接口（真实 HTTP）

> 后端地址：`http://47.114.102.203`。开发环境由 `proxy.conf.json` 将 `/api` 反向代理到该地址；生产环境需由 Nginx/网关做同域代理（后端预检未返回 `Access-Control-Allow-Origin`，浏览器直连会被 CORS 拦截）。

### A-01 登录

- **方法/路径**：`POST /api/user/login`
- **服务方法**：`KbAuthService.login(mobile, password)`
- **请求参数**（JSON Body）：

| 字段 | 类型 | 必填 | 说明 | 示例 |
|------|------|------|------|------|
| mobile | string | 是 | 11 位手机号 | `13049153466` |
| password | string | 是 | 密码，至少 6 位 | `123456` |

- **成功响应**：

```json
{
  "code": 200,
  "message": "success",
  "data": { "info": { "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...." } }
}
```

- **失败响应**：`{"message":"手机号或密码错误"}`（可能包装在 `code != 200` 中，也可能是 NestJS 错误格式）
- **前端处理**：
  - 校验 `code === 200` 且 `data.info.token` 存在，否则抛出错误
  - 勾选"保持登录"→ token 存 `localStorage`；否则存 `sessionStorage`（key：`kb_auth_token`）
  - 从 JWT payload 解析 `nickname` 用于成功提示
  - 成功后跳转 `/kb/home`

**请求示例**：

```bash
curl -X POST http://47.114.102.203/user/login \
  -H 'Content-Type: application/json' \
  -d '{"mobile":"13049153466","password":"123456"}'
```

### A-02 注册

- **方法/路径**：`POST /api/user/register`
- **服务方法**：`KbAuthService.register(mobile, nickname, password, passwordRepeat)`
- **请求参数**（JSON Body）：

| 字段 | 类型 | 必填 | 说明 | 示例 |
|------|------|------|------|------|
| mobile | string | 是 | 11 位手机号 | `13049153466` |
| nickname | string | 是 | 昵称，2–32 字符 | `斯提芬大狗` |
| password | string | 是 | 密码，至少 6 位 | `123456` |
| passwordRepeat | string | 是 | 确认密码，须与 password 一致 | `123456` |

- **成功响应**：`code` 为 `0/200/201` 均视为成功（无强制 data 结构）
- **失败响应**：HTTP 409 `{"message":"用户已存在","error":"Conflict","statusCode":409}`
- **前端处理**：成功后切回登录模式并把手机号回填到登录表单；失败信息显示在错误摘要中并自动聚焦

**请求示例**：

```bash
curl -X POST http://47.114.102.203/user/register \
  -H 'Content-Type: application/json' \
  -d '{"mobile":"13000000000","nickname":"测试用户","password":"123456","passwordRepeat":"123456"}'
```

---

## 4. 首页模块（P101）

### H-01 为你推荐

- **建议端点**：`GET /api/kb/home/recommendations`　**数据源**：`RECOMMENDATIONS: RecommendItem[]`
- **字段定义**：

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| label | string | 知识类型标签 | `制度规范` |
| icon | string | 图标名（file/bookmark/message） | `file` |
| title | string | 知识标题 | `安全生产责任制管理办法（2026 修订版）` |
| reason | string | 推荐理由 | `与您负责的安全生产目录更新相关……` |
| dept | string | 责任部门 | `安全监督部` |
| time | string | 时间/热度描述 | `2 小时前` |
| timeIcon | string | 时间图标（clock/eye） | `clock` |
| status | string | 状态描述 | `现行有效` |

- **响应示例**：

```json
[
  {
    "label": "制度规范", "icon": "file",
    "title": "安全生产责任制管理办法（2026 修订版）",
    "reason": "与您负责的安全生产目录更新相关，关键条款已完成专业校核。",
    "dept": "安全监督部", "time": "2 小时前", "timeIcon": "clock", "status": "现行有效"
  }
]
```

### H-02 最新发布

- **建议端点**：`GET /api/kb/home/latest`　**数据源**：`LATEST_ITEMS: LatestItem[]`
- **字段定义**：

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| title | string | 知识标题 | `集团合同管理实施细则` |
| dept | string | 发布部门 | `法律合规部` |
| kind | string | 知识类型 | `管理制度` |
| time | string | 发布时间描述 | `今天` |

- **响应示例**：

```json
[
  { "title": "集团合同管理实施细则", "dept": "法律合规部", "kind": "管理制度", "time": "今天" },
  { "title": "燃机启停操作风险提示", "dept": "生产技术部", "kind": "技术经验", "time": "昨天" }
]
```

### H-03 热门查询

- **建议端点**：`GET /api/kb/home/quick-queries`　**数据源**：`QUICK_QUERIES: string[]`
- **响应示例**：

```json
["差旅费报销标准", "安全生产责任制", "设备检修规程"]
```

### H-04 快捷入口

- **建议端点**：`GET /api/kb/home/quick-links`　**数据源**：`QUICK_LINKS`
- **字段定义**：

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| title | string | 入口名称 | `安全生产` |
| icon | string | 图标名 | `shield` |
| jump | string | 跳转目标（目录名） | `安全生产` |

- **响应示例**：

```json
[
  { "title": "安全生产", "icon": "shield", "jump": "安全生产" },
  { "title": "企业标准", "icon": "bookmark", "jump": "企业标准" },
  { "title": "规章制度", "icon": "file", "jump": "规章制度" }
]
```

---

## 5. 检索模块（P401）

### S-01 检索结果

- **建议端点**：`GET /api/kb/search/results?q={keyword}&facet...`　**数据源**：`SEARCH_RESULTS: SearchResult[]`
- **请求参数**（前端当前在客户端实现过滤）：

| 参数 | 类型 | 说明 | 示例 |
|------|------|------|------|
| q | string | 检索关键词，来自 URL query；默认 `差旅费报销标准` | `差旅费报销标准` |

- **字段定义**：

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| id | string | 结果唯一标识 | `r1` |
| title | string | 知识标题 | `集团差旅费用管理办法（2026 版）` |
| tags | `{text:string, cls:string}[]` | 标签数组（类型/状态/密级） | `[{"text":"制度","cls":"tag-primary"}]` |
| snippet | string | 命中摘要（含高亮关键词） | `第三条　员工因公务发生的城市间交通费……` |
| keyword | string | 命中关键词 | `差旅费报销标准` |
| dept | string | 责任部门 | `财务共享中心` |
| updated | string | 更新时间描述 | `更新于 2026-09-20` |
| fileType | string | 文件类型 | `PDF` |
| views | string | 浏览量描述 | `3,426 次浏览` |
| source | string | 来源系统 | `知识库平台` |
| clearance | string | 密级 | `内部` |
| kind | string | 知识类型（用于筛选） | `制度` |
| evidence | string | 证据链/命中位置说明 | `匹配段落：第 3 章 费用标准` |
| authority | string | 权威等级 | `权威等级：A` |

- **响应示例**（节选一条）：

```json
{
  "id": "r1",
  "title": "集团差旅费用管理办法（2026 版）",
  "tags": [
    { "text": "制度", "cls": "tag-primary" },
    { "text": "现行有效", "cls": "tag-success" },
    { "text": "内部", "cls": "" }
  ],
  "snippet": "第三条　员工因公务发生的城市间交通费、住宿费和伙食补助费，按照差旅费报销标准据实报销……",
  "keyword": "差旅费报销标准",
  "dept": "财务共享中心",
  "updated": "更新于 2026-09-20",
  "fileType": "PDF",
  "views": "3,426 次浏览",
  "source": "知识库平台",
  "clearance": "内部",
  "kind": "制度",
  "evidence": "匹配段落：第 3 章 费用标准",
  "authority": "权威等级：A"
}
```

- **前端处理逻辑**（对接时需在服务端实现）：
  - 分面过滤：`kind` / `source` / `clearance` 多选取交集；`time` 单选目前仅 UI 状态、未参与过滤
  - 排序：`按相关度`（默认原顺序）/ `按更新时间`（`updated` 倒序）/ `按权威等级`（`authority` 升序）
  - 高亮：对 `snippet` 中的关键词做转义后包裹 `<mark>`（前端已做 XSS 转义）
  - 空状态：关键词包含 `不存在|无结果|不可见` 或过滤后无结果
  - 结果计数：无筛选时原型固定显示 `36`（占位值），有筛选时显示实际条数

### S-02 分面筛选定义

- **建议端点**：`GET /api/kb/search/facets`　**数据源**：`FACETS`
- **字段定义**：

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| title | string | 分面标题 | `知识类型` |
| key | string | 对应筛选键 | `kind` |
| multi | boolean | 是否多选 | `true` |
| options | `{label, count?, value}[]` | 选项列表 | 见下 |

- **响应示例**（节选）：

```json
[
  {
    "title": "知识类型", "key": "kind", "multi": true,
    "options": [
      { "label": "制度", "count": "18", "value": "制度" },
      { "label": "标准", "count": "7", "value": "标准" },
      { "label": "手册", "count": "6", "value": "手册" }
    ]
  },
  { "title": "时间范围", "key": "time", "multi": false,
    "options": [
      { "label": "不限", "value": "不限" },
      { "label": "近一年", "value": "近一年" }
    ] }
]
```

---

## 6. 知识目录模块（P102）

### D-01 目录树

- **建议端点**：`GET /api/kb/directory/nodes`　**数据源**：`DIRECTORY_NODES: DirectoryNode[]`
- **字段定义**：

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| id | string | 节点唯一 ID | `yingji` |
| parentId | string \| null | 父节点 ID，`null` 表示根节点 | `anquan` |
| title | string | 节点标题 | `应急预案` |
| count | string | 条目数（带千分位） | `328` |
| crumb | string | 面包屑路径 | `首页 / 知识目录 / 制度规范 / 安全生产 / 应急预案` |
| expanded | boolean | 初始是否展开（可选） | `true` |

- **响应示例**（节选）：

```json
[
  { "id": "root", "parentId": null, "title": "集团知识资产", "count": "12,684", "crumb": "首页 / 知识目录", "expanded": true },
  { "id": "zhengdu", "parentId": "root", "title": "制度规范", "count": "3,286", "crumb": "首页 / 知识目录 / 制度规范", "expanded": true },
  { "id": "yingji-zonghe", "parentId": "yingji", "title": "综合应急预案", "count": "96", "crumb": "首页 / 知识目录 / 制度规范 / 安全生产 / 应急预案 / 综合应急预案" }
]
```

- **前端处理逻辑**：按 `parentId` 递归构建层级（最多 5 层）；输入关键词时切换为扁平筛选模式（仅按 `title.includes` 匹配，忽略折叠状态）；节点切换联动右侧标题、条目数与面包屑。

### D-02 目录知识列表

- **建议端点**：`GET /api/kb/directory/items?nodeId={id}&kind={type}`　**数据源**：`DIRECTORY_ITEMS: DirectoryItem[]`
- **请求参数**：`nodeId`（当前目录节点，原型未据此过滤）、`kind`（类型筛选）

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| id | string | 条目 ID | `d1` |
| kind | string | 知识类型 | `制度` |
| icon | string | 图标名 | `file` |
| title | string | 标题 | `安全生产责任制管理办法（2026 修订版）` |
| desc | string | 摘要描述 | `明确集团各级单位、部门及岗位的安全生产职责……` |
| dept | string | 责任部门 | `安全监督部` |
| time | string | 日期/时长 | `2026-10-18` |
| status | string | 状态 | `现行有效` |
| statusCls | string | 状态样式类 | `tag-success` |
| clearance | string | 密级 | `内部` |

- **响应示例**：

```json
{
  "id": "d1", "kind": "制度", "icon": "file",
  "title": "安全生产责任制管理办法（2026 修订版）",
  "desc": "明确集团各级单位、部门及岗位的安全生产职责、考核方式与责任追究机制。",
  "dept": "安全监督部", "time": "2026-10-18",
  "status": "现行有效", "statusCls": "tag-success", "clearance": "内部"
}
```

### D-03 类型筛选项

- **建议端点**：`GET /api/kb/directory/filters`　**数据源**：`DIRECTORY_FILTERS: string[]`
- **响应示例**：`["全部", "制度", "标准", "手册", "音视频"]`

---

## 7. 知识预览模块（P402）

### V-01 知识元信息

- **建议端点**：`GET /api/kb/preview/meta?title={title}`　**数据源**：`PREVIEW_META: PreviewMeta[]`
- **请求参数**：`title` — 知识标题，来自 URL query（`/kb/preview?title=...`）

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| label | string | 属性名 | `责任部门` |
| value | string | 属性值 | `财务共享中心` |
| tag | boolean | 是否以标签样式展示（可选） | `true` |

- **响应示例**：

```json
[
  { "label": "责任部门", "value": "财务共享中心" },
  { "label": "知识目录", "value": "制度规范 / 财务管理" },
  { "label": "密级", "value": "内部", "tag": true },
  { "label": "来源系统", "value": "知识库平台" },
  { "label": "当前版本", "value": "V3.2 · 2026-09-20" },
  { "label": "有效期限", "value": "长期有效，年度复审" }
]
```

> 正文内容（条款）原型内联在 `preview.component.html` 模板中，按标题是否含「差旅」切换两套正文分支，未作为独立 mock 常量。后端正式实现建议补充 `GET /api/kb/preview/content?title={title}` 返回结构化正文。

### V-02 相关知识

- **建议端点**：`GET /api/kb/preview/related?title={title}`　**数据源**：`RELATED_ITEMS: string[]`
- **响应示例**：

```json
[
  "差旅费用报销常见问题与办理口径",
  "集团费用报销审批权限表",
  "差旅费用报销操作指引"
]
```

---

## 8. 权限中心模块（P802）

### P-01 授权范围（知识空间）

- **建议端点**：`GET /api/kb/permission/scopes`　**数据源**：`GRANT_SCOPES: GrantScope[]`

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| title | string | 知识空间名称 | `安全生产知识空间` |
| code | string | 空间编码 | `KS-SAFE-012` |
| count | string | 知识条目数 | `1,286` |
| icon | string | 图标名 | `shield` |
| child | boolean | 是否子空间（可选） | `true` |
| active | boolean | 初始选中（可选） | `true` |

```json
[
  { "title": "集团知识资产", "code": "KS-GROUP-001", "count": "12,684", "icon": "folder" },
  { "title": "安全生产知识空间", "code": "KS-SAFE-012", "count": "1,286", "icon": "shield", "active": true },
  { "title": "应急预案", "code": "KS-SAFE-EM-01", "count": "328", "icon": "file", "child": true }
]
```

### P-02 授权列表

- **建议端点**：`GET /api/kb/permission/grants?scopeId={code}&type={type}&q={keyword}`　**数据源**：`GRANT_ITEMS: GrantItem[]`

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| name | string | 授权对象名称 | `安全监督部` |
| sub | string | 补充描述 | `集团总部 · 42 人` |
| type | string | 对象类型（见枚举） | `org` |
| typeLabel | string | 类型显示名 | `组织` |
| icon | string | 图标名 | `building` |
| avatarCls | string | 头像样式类 | `object-org` |
| actions | string[] | 已授权操作列表 | `["查看","检索","预览","下载"]` |
| clearance | string | 密级 | `内部` |
| clearanceCls | string | 密级样式类 | `tag-warning` |
| inherit | string | 继承方式 | `含下级` |
| expiry | string | 有效期 | `长期有效` |
| status | string | 状态 | `生效中` |
| statusCls | string | 状态样式类 | `tag-success` |
| expiryWarn | boolean | 是否到期预警（可选） | `true` |

```json
{
  "name": "安全监督部", "sub": "集团总部 · 42 人", "type": "org", "typeLabel": "组织",
  "icon": "building", "avatarCls": "object-org",
  "actions": ["查看", "检索", "预览", "下载"],
  "clearance": "内部", "clearanceCls": "tag-warning", "inherit": "含下级",
  "expiry": "长期有效", "status": "生效中", "statusCls": "tag-success"
}
```

> 操作项枚举 `actions`：`查看` / `检索` / `预览` / `下载` / `管理` / `获取片段`。前端「新增授权」在组件内本地构造同结构对象并插入列表顶部，正式实现应改为 `POST /api/kb/permission/grants`。

### P-03 授权对象类型筛选

- **建议端点**：`GET /api/kb/permission/grant-filters`　**数据源**：`GRANT_FILTERS`
- **响应示例**：

```json
[
  { "label": "全部", "value": "all" }, { "label": "组织", "value": "org" },
  { "label": "角色", "value": "role" }, { "label": "个人", "value": "user" },
  { "label": "团队", "value": "team" }, { "label": "标签", "value": "tag" },
  { "label": "应用", "value": "app" }
]
```

### P-04 继承与规则维度

- **建议端点**：`GET /api/kb/permission/rule-dimensions`　**数据源**：`RULE_DIMENSIONS`

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| icon | string | 图标名 | `building` |
| title | string | 维度名称 | `组织维度` |
| desc | string | 规则说明 | `按集团、公司、部门或虚拟团队授权……` |

```json
[
  { "icon": "building", "title": "组织维度", "desc": "按集团、公司、部门或虚拟团队授权；沿组织树继承，下级只能收紧，不能突破上级范围。" },
  { "icon": "users", "title": "个人维度", "desc": "支持个人知识空间、点对点共享和定向授权；授权可设置有效期，到期自动回收。" }
]
```

### P-05 权限铁律

- **建议端点**：`GET /api/kb/permission/rules`　**数据源**：`PERMISSION_RULES: string[]`
- **响应示例**：

```json
[
  "没有授权即不可见，所有鉴权在服务端完成。",
  "检索、摘要、引用、预览、图谱和导出均须过滤。",
  "新知识默认仅创建者与指定范围可见，按最小权限授权。",
  "高密级、跨公司访问与批量导出必须进入审批流程。",
  "任何授权、收权与密级变更均须留痕。",
  "权限解释不得泄露无权内容的标题或存在性。"
]
```

### P-06 角色列表

- **建议端点**：`GET /api/kb/permission/roles`　**数据源**：`MATRIX_ROLES: string[]`
- **响应示例**：`["普通员工", "知识专员", "审核员", "业务专家", "组织管理员", "集团管理员"]`

### P-07 角色能力矩阵

- **建议端点**：`GET /api/kb/permission/matrix`　**数据源**：`MATRIX_ROWS`
- **字段定义**：`states` 数组顺序与 `MATRIX_ROLES` 一一对应（6 个角色）

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| ability | string | 能力名称 | `浏览与检索` |
| states | `{text:string, cls:string, icon?:string}[]` | 各角色对应状态 | 见下 |

- `states[].cls` 枚举：`allow`（允许）/ `partial`（按范围）/ `deny`（禁止）；`icon` 通常为 `check`

```json
{
  "ability": "审核发布",
  "states": [
    { "text": "禁止", "cls": "deny" },
    { "text": "提交", "cls": "partial" },
    { "text": "允许", "cls": "allow", "icon": "check" },
    { "text": "专业校核", "cls": "partial" },
    { "text": "允许", "cls": "allow", "icon": "check" },
    { "text": "允许", "cls": "allow", "icon": "check" }
  ]
}
```

### P-08 待审批列表

- **建议端点**：`GET /api/kb/permission/approvals`　**数据源**：`APPROVAL_ITEMS`

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| applicant | string | 申请人 | `周明远` |
| object | string | 申请对象 | `电力股份安全部` |
| content | string | 申请内容 | `跨公司查看` |
| rule | string | 触发规则 | `跨公司` |
| time | string | 申请时间 | `今天 13:28` |

```json
[
  { "applicant": "周明远", "object": "电力股份安全部", "content": "跨公司查看", "rule": "跨公司", "time": "今天 13:28" }
]
```

### P-09 审计日志

- **建议端点**：`GET /api/kb/permission/audit-logs`　**数据源**：`AUDIT_LOGS`

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| time | string | 时间 | `15:42` |
| operator | string | 操作人 | `陈予安` |
| type | string | 操作类型 | `新增授权` |
| object | string | 操作对象 | `应急预案项目组` |
| summary | string | 变更摘要 | `增加"下载"权限，有效期至 2026-12-31` |
| result | string | 结果 | `成功` |

```json
[
  { "time": "15:42", "operator": "陈予安", "type": "新增授权", "object": "应急预案项目组", "summary": "增加“下载”权限，有效期至 2026-12-31", "result": "成功" }
]
```

---

## 9. 身份与组织模块（P801）

### O-01 组织树

- **建议端点**：`GET /api/kb/organization/nodes`　**数据源**：`ORG_NODES: OrgNode[]`

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| title | string | 组织名称 | `浙江能源股份有限公司` |
| level | number | 层级（1 为集团） | `2` |
| count | string | 成员数 | `628` |
| icon | string | 图标名（building/users/team） | `building` |
| code | string | 组织编码 | `ZNE-1000` |
| leader | string | 负责人 | `周明远` |
| parent | string | 上级组织名称，`—` 表示根 | `集团总部` |

```json
[
  { "title": "集团总部", "level": 1, "count": "1,286", "icon": "building", "code": "GROUP-000", "leader": "陈予安", "parent": "—" },
  { "title": "虚拟团队", "level": 2, "count": "186", "icon": "team", "code": "VIRTUAL", "leader": "动态维护", "parent": "集团总部" }
]
```

> 前端按 `parent` 字段匹配构建层级，`虚拟团队`（code=`VIRTUAL`）为特殊组织节点；提供 `searchText` 按 `title` 扁平筛选。

### O-02 组织成员

- **建议端点**：`GET /api/kb/organization/members?orgCode={code}`　**数据源**：`ORG_MEMBERS: Member[]`

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| avatar | string | 头像文字（姓氏） | `施` |
| name | string | 姓名 | `施胡炜` |
| dept | string | 所属部门 | `知识管理部` |
| position | string | 岗位 | `知识运营主管` |
| role | string | 平台角色 | `集团知识管理员` |
| status | string | 同步状态 | `已同步` |
| statusCls | string | 状态样式类 | `tag-success` |

```json
{
  "avatar": "施", "name": "施胡炜", "dept": "知识管理部",
  "position": "知识运营主管", "role": "集团知识管理员",
  "status": "已同步", "statusCls": "tag-success"
}
```

### O-03 组织指标卡

- **建议端点**：`GET /api/kb/organization/metrics`　**数据源**：`metrics`（内联于 `organization.component.ts`）

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| label | string | 指标名称 | `已同步组织` |
| value | string | 指标值 | `1,286` |
| note | string | 补充说明 | `同步正常` |

```json
[
  { "label": "已同步组织", "value": "1,286", "note": "同步正常" },
  { "label": "组织成员", "value": "29,807", "note": "覆盖 4 家二级单位" },
  { "label": "虚拟团队", "value": "186", "note": "12 个本月新增" },
  { "label": "待处理异常", "value": "3", "note": "需管理员确认" }
]
```

---

## 10. 对接说明与约束

### 10.1 接入方式

1. 后端按第 2 节「建议端点」实现 REST 接口；响应结构参照各接口示例。
2. 前端在 `src/app/kb/data/` 下新增对应的 `*ApiService`（参照 `kb-auth.service.ts` 的写法），注入 `HttpClient`。
3. 逐页把组件中的常量 import 替换为服务调用，页面组件仅保留交互状态（筛选、折叠、收藏等）。
4. 生产环境需把 `/api` 反向代理到后端服务；认证接口尤其依赖同域代理（后端未开放 CORS）。

### 10.2 权限铁律（贯穿所有接口）

- 所有鉴权必须在**服务端**完成，前端仅做展示适配；无权限内容不得泄露标题或存在性。
- 检索、摘要、引用、预览、图谱和导出结果均需按用户权限过滤。
- 高密级访问、跨公司访问与批量导出须走审批流程；授权/收权/密级变更须留痕。
- 媒体资源 URL 应短时签发，检索结果不应在客户端长期缓存。

### 10.3 原型阶段占位说明

以下接口在原型中以 toast 或本地状态占位，正式实现需补充：

| 场景 | 当前行为 | 建议接口 |
|------|----------|----------|
| 收藏知识 | 组件内 `Set` 本地维护 | `POST/DELETE /api/kb/favorites/{id}` |
| 新增授权 | 本地构造对象插入列表 | `POST /api/kb/permission/grants` |
| 收回授权 | toast 提示 | `DELETE /api/kb/permission/grants/{id}` |
| 下载/导出 | toast 提示 | `POST /api/kb/preview/download` |
| 组织同步/编辑/成员导入 | toast 提示 | `POST /api/kb/organization/sync` 等 |
| 权限模拟器 | toast 提示 | `POST /api/kb/permission/simulate` |
| 预览正文 | 模板内联 | `GET /api/kb/preview/content` |

---

> 本文档随 `src/app/kb/data/kb-mock.data.ts` 与 `kb-auth.service.ts` 同步维护；mock 数据结构变更后请更新对应字段表与示例。
