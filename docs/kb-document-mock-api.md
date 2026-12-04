# 知识库文档上传 / 编辑 / 审核 API 接入文档

> **版本**：v2.0（真实后端接入）
> **更新日期**：2026-12-04
> **前端服务**：`src/app/kb/data/kb-document.service.ts`（统一 HTTP 客户端、响应解包、JWT 注入、错误提示）
> **后端实现**：`blog-serve/src/modules/kb/controllers/document.controller.ts`、`review.controller.ts`、`notification.controller.ts`
> **适用页面**：`/kb/documents` 我的文档 / `/kb/documents/upload` 上传文档 / `/kb/documents/edit/:id` 编辑文档 / `/kb/review` 审核中心 / `/kb/review/:id` 审核详情 / `/kb/notifications` 通知中心
> **设计稿**：`design/index.html`、`design/README.md`

---

## 1. 文档约定

### 1.1 接口类型

所有业务数据均由 NestJS 后端提供，前端不再使用本地 Mock 数据。`KbDocumentService` 用 `BehaviorSubject` 缓存列表/统计/通知，写操作成功后自动刷新相关缓存，页面只订阅服务 Observable。

| 类型 | 数据源 | 是否发起网络请求 |
|---|---|---|
| 文档 / 审核 / 通知接口 | `kb-document.service.ts` → `GET/POST/PATCH/DELETE /api/kb/**` | 是 |
| 认证接口（沿用第一阶段） | `kb-auth.service.ts` → `/api/user/login`、`/api/user/register` | 是 |

> 所有端点统一走现有 `/api` 前缀。开发环境由 `proxy.conf.json` 代理，生产环境由 Nginx 反代到同一后端，浏览器直连会被 CORS 拦截。

### 1.2 通用响应结构

后端接入时沿用现有 `TransformInterceptor` 包装：

```json
{ "code": 200, "data": <业务数据>, "message": "success" }
```

错误响应兼容两种格式：

```json
// 业务错误码（HTTP 200）
{ "code": 400, "message": "驳回原因不能为空" }

// NestJS 默认错误（HTTP 4xx）
{ "message": "Forbidden resource", "error": "Forbidden", "statusCode": 403 }
```

前端 `KbDocumentService` 统一解包 `data` 字段，页面收到的是业务数据；业务错误码与 HTTP 错误都会转成可读的 toast 提示。

### 1.3 鉴权与角色

| 接口类别 | 要求 |
|---|---|
| 全部 `/api/kb/**` 端点（含文档列表、详情、版本、通知等 GET） | 后端 `AuthGuard('jwt')` 全局生效，必须携带 `Authorization: Bearer <JWT>`；`KbDocumentService` 已对所有请求统一注入 |
| 写操作（创建、更新、提交、撤回、审核、已读） | 同上，且需有效 JWT |
| 审核类 `/kb/review/**` | 额外通过 `AdminGuard` 校验管理员角色；普通用户返回 403 |
| 数据归属 | 普通用户只能看/改自己的文档与通知；管理员可见全部文档 |

**管理员角色如何设置（当前后端未提供改角色接口）**

角色来源于 `user` 表的 `role` 字段（`'user'` / `'admin'`），注册用户默认为 `'user'`。登录时 `UserService.certificate()` 把该字段写入 JWT，`JwtStrategy.validate()` 与后端 `AdminGuard` 均以 JWT 中的 `role` 判定；前端 `KbAuthService.getRole()` 与 `adminGuard` 也读同一个字段。因此**改完数据库后，用户必须重新登录**才会拿到新的角色令牌。

设置步骤（生产环境）：

```bash
# 1. 登录 ECS
ssh -i /path/to/key.pem root@47.114.102.203
cd /var/www/blog-serve

# 2. 读取 .env 中的数据库连接信息
grep -E '^DB_(HOST|USERNAME|DATABASE)=' .env

# 3. 查询当前用户角色
mysql -h <DB_HOST> -u <DB_USERNAME> -p<DB_PASSWORD> <DB_DATABASE> \
  -e "SELECT id, mobile, nickname, role FROM user;"

# 4. 将指定用户设为管理员（按手机号定位）
mysql -h <DB_HOST> -u <DB_USERNAME> -p<DB_PASSWORD> <DB_DATABASE> \
  -e "UPDATE user SET role='admin' WHERE mobile='13049153466';"

# 5. 撤销管理员
mysql -h <DB_HOST> -u <DB_USERNAME> -p<DB_PASSWORD> <DB_DATABASE> \
  -e "UPDATE user SET role='user' WHERE mobile='13049153466';"
```

> 已在联调中把测试账号 `13049153466` 设为管理员并验证：重新登录后 JWT 带 `role=admin`，`/api/kb/review/**` 全部返回 200，通过/驳回动作均可执行。如需还原为普通用户，执行上面的撤销命令后重新登录即可。

### 1.4 通用枚举

| 枚举 | 取值 | 说明 |
|---|---|---|
| `status` | `draft` / `pending` / `published` / `rejected` | 草稿 / 待审核 / 已发布 / 被驳回 |
| `clearance` | `公开` / `内部` / `机密` | 密级 |
| `type` | `新增文档` / `修改文档` | 变更类型 |
| `kind` | `success` / `danger` / `info` | 通知样式 |
| `notification.type` | `review` / `system` | 审核结果 / 系统提醒 |

---

## 2. 接口总览

| 编号 | 模块 | 接口名称 | 端点（后端已实现） | 前端服务方法 / 消费页面 |
|---|---|---|---|---|
| D-11 | 文档 | 我的文档列表 | `GET /api/kb/documents` | `getDocuments()` / 我的文档 |
| D-12 | 文档 | 文档统计卡 | `GET /api/kb/documents/stats` | `stats$` / 我的文档 |
| D-13 | 文档 | 文档详情 | `GET /api/kb/documents/:id` | `getDocument()` / 编辑、审核详情 |
| D-14 | 文档 | 创建草稿 | `POST /api/kb/documents` | `createDraft()` / 上传文档 |
| D-15 | 文档 | 更新草稿 | `PATCH /api/kb/documents/:id` | `updateDraft()` / 编辑文档 |
| D-16 | 文档 | 提交审核 | `POST /api/kb/documents/:id/submit` | `submitDocument()` / 上传、编辑 |
| D-17 | 文档 | 撤回申请 | `POST /api/kb/documents/:id/withdraw` | `withdrawDocument()` / 我的文档 |
| D-18 | 文档 | 版本记录 | `GET /api/kb/documents/:id/versions` | `getVersions()` / 编辑文档 |
| D-19 | 附件 | 添加附件 | `POST /api/kb/documents/:id/attachments` | `addAttachment()`（multipart）/ 上传、编辑 |
| D-20 | 附件 | 移除附件 | `DELETE /api/kb/documents/:id/attachments/:attachmentId` | `removeAttachment()` / 编辑文档 |
| R-11 | 审核 | 审核任务列表 | `GET /api/kb/review/tasks` | `getReviewTasks()` / 审核中心 |
| R-12 | 审核 | 审核统计卡 | `GET /api/kb/review/stats` | `reviewStats$` / 审核中心 |
| R-13 | 审核 | 审核任务详情 | `GET /api/kb/review/tasks/:id` | `getReviewTask()` / 审核详情 |
| R-14 | 审核 | 切换检查项 | `PATCH /api/kb/review/tasks/:id/checklist/:index` | `toggleCheck()` / 审核详情 |
| R-15 | 审核 | 通过审核 | `POST /api/kb/review/tasks/:id/approve` | `approveTask()` / 审核详情 |
| R-16 | 审核 | 驳回申请 | `POST /api/kb/review/tasks/:id/reject` | `rejectTask()` / 审核详情 |
| N-11 | 通知 | 通知列表 | `GET /api/kb/notifications` | `getNotifications()` / 通知中心、顶栏 |
| N-12 | 通知 | 标记单条已读 | `PATCH /api/kb/notifications/:id/read` | `markNoteRead()` / 通知中心 |
| N-13 | 通知 | 全部标为已读 | `PATCH /api/kb/notifications/read-all` | `markAllRead()` / 通知中心 |

---

## 3. 核心数据结构

### 3.1 KbDocument（文档）

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 文档 ID，如 `d1` |
| title | string | 标题 |
| category | string | 分类：制度规范 / 技术方案 / 操作手册 |
| type | string | 新增文档 / 修改文档 |
| status | string | 状态枚举，见 1.4 |
| clearance | string | 密级 |
| tags | string[] | 标签 |
| summary | string | 摘要 |
| owner | string | 提交人 |
| ownerOrg | string | 提交人组织 |
| updatedAt | string | 更新时间 `YYYY-MM-DD HH:mm` |
| submittedAt? | string | 提交审核时间 |
| baseVersion | string | 当前线上版本，如 `v3` |
| draftVersion | string | 草稿版本，如 `v4` |
| publishedVersion? | string | 已发布版本 |
| bodyHtml | string | 富文本正文（后端需做 XSS 净化） |
| attachments | KbAttachment[] | 附件列表 |
| changeReason? | string | 变更说明 |
| rejectReason? | string | 驳回原因 |

示例（取自 `MOCK_DOCUMENTS[0]`）：

```json
{
  "id": "d1",
  "title": "低空空域管理规范（2026 版）",
  "category": "制度规范",
  "type": "修改文档",
  "status": "pending",
  "clearance": "内部",
  "tags": ["空域", "规范", "2026"],
  "summary": "按 2026 版要求调整管制空域计划提交时限，并新增数据留存章节。",
  "owner": "林晓",
  "ownerOrg": "空域管理部",
  "updatedAt": "2026-12-04 09:20",
  "submittedAt": "2026-12-04 09:20",
  "baseVersion": "v3",
  "draftVersion": "v4",
  "bodyHtml": "<h2>第一章 总则</h2><p>...</p>",
  "attachments": [
    { "id": "a1", "name": "空域分类附录A.pdf", "ext": "PDF", "sizeMB": 1.8, "version": "v2", "addedAt": "2026-12-04 09:10" }
  ],
  "changeReason": "将管制空域计划提交时限由 24 小时调整为 12 小时，并新增数据留存章节。"
}
```

### 3.2 KbAttachment（附件）

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 附件 ID |
| name | string | 文件名 |
| ext | string | 扩展名大写，如 `PDF` |
| sizeMB | number | 大小（MB） |
| version | string | 附件版本 |
| addedAt | string | 添加时间 |

### 3.3 KbSubmitDto（创建/更新入参）

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| title | string | 是 | 标题 |
| category | string | 是 | 分类 |
| clearance | string | 是 | 密级 |
| tags | string[] | 否 | 标签 |
| summary | string | 否 | 摘要 |
| bodyHtml | string | 是 | 富文本正文 |
| attachments | KbAttachment[] | 否 | 附件列表 |
| changeReason | string | 提交时必填 | 变更说明 |

### 3.4 KbReviewTask（审核任务）

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 任务 ID，如 `r1` |
| docId | string | 关联文档 ID；`x1` 表示文档不在「我的文档」中 |
| title | string | 文档标题 |
| submitter / submitterOrg | string | 提交人与组织 |
| type | string | 新增文档 / 修改文档 |
| versionFrom / versionTo | string | 版本迁移，如 `v3 → v4` |
| submittedAt / waiting | string | 提交时间与等待时长 |
| status | string | `pending` / `approved` / `rejected` |
| changeReason | string | 作者填写的变更说明 |
| checklist | KbReviewCheck[] | 4 项审核检查项 |
| onlineHtml | string | 当前线上版本正文（只读） |
| diffHtml | string | 带 `.diff-add` / `.diff-del` 标记的对比 HTML |
| comment? | string | 审核意见 |

### 3.5 KbNotification（通知）

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 通知 ID |
| type | string | `review` / `system` |
| icon | string | SVG symbol 名后缀，如 `check` / `x` / `clock` |
| kind | string | `success` / `danger` / `info` |
| title / desc | string | 标题与描述 |
| time | string | 时间 |
| unread | boolean | 是否未读 |
| docId? | string | 关联文档 ID |

---

## 4. 文档接口

### D-11 我的文档列表

- **方法/路径**：`GET /api/kb/documents`
- **前端调用**：`KbDocumentService.getDocuments()`
- **Query 参数**：

| 字段 | 类型 | 说明 |
|---|---|---|
| status | string? | `draft` / `pending` / `published` / `rejected` |
| q | string? | 标题关键字 |
| category | string? | 分类 |

- **响应**：`data` 为 `KbDocument[]`，按 `updatedAt` 倒序。

```json
{ "code": 200, "message": "success", "data": [ { "id": "d1", "status": "pending" } ] }
```

### D-12 文档统计卡

- **方法/路径**：`GET /api/kb/documents/stats`
- **前端调用**：`KbDocumentService.getStats()`
- **响应字段**：`pending`、`published`、`rejected`、`draft`、`pendingOverdue`。

```json
{ "code": 200, "data": { "pending": 3, "published": 2, "rejected": 1, "draft": 2, "pendingOverdue": 1 }, "message": "success" }
```

### D-13 文档详情

- **方法/路径**：`GET /api/kb/documents/:id`
- **前端调用**：`KbDocumentService.getDocument(id)`
- **响应**：`data` 为单个 `KbDocument`；不存在时返回 `null`。

### D-14 创建草稿

- **方法/路径**：`POST /api/kb/documents`
- **前端调用**：`KbDocumentService.createDraft(dto)`
- **Body**：`KbSubmitDto`
- **响应**：`data` 为新建的 `KbDocument`，`status = draft`，ID 由后端生成。
- **约束**：标题、分类、正文必填；附件单个 ≤ 100MB，格式 PDF / Word / Markdown / Excel。

### D-15 更新草稿

- **方法/路径**：`PATCH /api/kb/documents/:id`
- **前端调用**：`KbDocumentService.updateDraft(id, patch)`
- **Body**：`KbSubmitDto` 的部分字段
- **约束**：仅 `status = draft | rejected` 的文档可编辑；`published` 文档必须先创建新的草稿版本。

### D-16 提交审核

- **方法/路径**：`POST /api/kb/documents/:id/submit`
- **前端调用**：`KbDocumentService.submitDocument(id, changeReason)`
- **Body**：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| changeReason | string | 是 | 变更说明，管理员可见 |

- **状态流转**：
  - 草稿 → 待审核，生成审核任务（R-11）
  - 已驳回 → 待审核，复用原任务或新建任务
  - 同时生成一条 `review` 类型通知（N-11）
- **响应示例**：

```json
{
  "code": 200,
  "message": "success",
  "data": { "id": "d1", "status": "pending", "submittedAt": "2026-12-04 13:50", "taskId": "task-1" }
}
```

### D-17 撤回申请

- **方法/路径**：`POST /api/kb/documents/:id/withdraw`
- **前端调用**：`KbDocumentService.withdrawDocument(id)`
- **约束**：仅 `status = pending` 可撤回；撤回后回到 `draft`，不生成通知。
- **副作用**：删除对应 `pending` 审核任务。

### D-18 版本记录

- **方法/路径**：`GET /api/kb/documents/:id/versions`
- **前端调用**：`KbDocumentService.getVersions(id)`
- **响应**：`KbVersionEvent[]`。

```json
{
  "code": 200,
  "data": [
    { "version": "v4", "label": "提交版本", "time": "2026-12-04 09:20", "operator": "林晓", "status": "pending" },
    { "version": "v3", "label": "线上版本", "time": "2026-11-28 10:00", "operator": "知识库管理员", "status": "published" }
  ],
  "message": "success"
}
```

### D-19 添加附件

- **方法/路径**：`POST /api/kb/documents/:id/attachments`
- **前端调用**：`KbDocumentService.addAttachment(id, file)`
- **Body**：`multipart/form-data`，字段 `file`
- **响应**：`data` 为 `KbAttachment`，包含后端生成的可访问 URL（原型中省略）。

### D-20 移除附件

- **方法/路径**：`DELETE /api/kb/documents/:id/attachments/:attachmentId`
- **前端调用**：`KbDocumentService.removeAttachment(id, attachmentId)`
- **响应**：`data: { removed: true }`。

---

## 5. 审核接口（管理员）

### R-11 审核任务列表

- **方法/路径**：`GET /api/kb/review/tasks`
- **前端调用**：`KbDocumentService.getReviewTasks()`
- **Query 参数**：`status`（`pending` / `approved` / `rejected` / `all`）、`q`、`type`
- **响应**：`data` 为 `KbReviewTask[]`，待审核按 `waiting` 降序（超时优先）。

```json
{
  "code": 200,
  "data": [
    {
      "id": "r1",
      "docId": "d1",
      "title": "低空空域管理规范（2026 版）",
      "submitter": "林晓",
      "type": "修改文档",
      "versionFrom": "v3",
      "versionTo": "v4",
      "submittedAt": "2026-12-04 09:20",
      "waiting": "4 小时",
      "status": "pending"
    }
  ],
  "message": "success"
}
```

### R-12 审核统计卡

- **方法/路径**：`GET /api/kb/review/stats`
- **前端属性**：`KbDocumentService.reviewStats`
- **响应字段**：`pending`、`processedToday`、`approvedToday`、`rejectedToday`、`avgHours`、`overdue`。

### R-13 审核任务详情

- **方法/路径**：`GET /api/kb/review/tasks/:id`
- **前端调用**：`KbDocumentService.getReviewTask(id)`
- **响应**：`data` 为单个 `KbReviewTask`，包含 `onlineHtml` 与 `diffHtml`。
- **安全要求**：`diffHtml` 由后端基于两个版本生成并对用户内容做 HTML 转义；前端不拼接不可信 HTML。

### R-14 切换检查项

- **方法/路径**：`PATCH /api/kb/review/tasks/:id/checklist/:index`
- **前端调用**：`KbDocumentService.toggleCheck(taskId, index)`
- **响应**：`data` 为更新后的 `checklist`。
- **说明**：检查项不强制全部勾选才能通过，由管理员判断。

### R-15 通过审核

- **方法/路径**：`POST /api/kb/review/tasks/:id/approve`
- **前端调用**：`KbDocumentService.approveTask(id, comment)`
- **Body**：`{ "comment": "审核意见（可空）" }`
- **状态流转与副作用**：
  1. 任务 `status → approved`
  2. 文档 `status → published`，`baseVersion = versionTo`，`publishedVersion = versionTo`
  3. 生成通知「文档审核通过」给提交人
- **核心规则**：审核通过前读者看到旧版本；通过后新版本才上线。

### R-16 驳回申请

- **方法/路径**：`POST /api/kb/review/tasks/:id/reject`
- **前端调用**：`KbDocumentService.rejectTask(id, reason)`
- **Body**：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| reason | string | 是 | 驳回原因，会展示给作者 |

- **状态流转与副作用**：
  1. 任务 `status → rejected`
  2. 文档 `status → rejected`，写入 `rejectReason`
  3. 生成通知「你的文档被驳回」给提交人
- **错误响应**：`{ "code": 400, "message": "驳回原因不能为空" }`。

---

## 6. 通知接口

### N-11 通知列表

- **方法/路径**：`GET /api/kb/notifications`
- **前端调用**：`KbDocumentService.getNotifications()`
- **Query 参数**：`type`（`review` / `system`）、`unreadOnly`
- **响应**：`data` 为 `KbNotification[]`，未读优先、时间倒序。

```json
{
  "code": 200,
  "data": [
    {
      "id": "n2",
      "type": "review",
      "icon": "clock",
      "kind": "info",
      "title": "审核进度更新",
      "desc": "《低空空域管理规范（2026 版）》已进入管理员审核队列。",
      "time": "12-04 09:22",
      "unread": true,
      "docId": "d1"
    }
  ],
  "message": "success"
}
```

### N-12 标记单条已读

- **方法/路径**：`PATCH /api/kb/notifications/:id/read`
- **前端调用**：`KbDocumentService.markNoteRead(id)`
- **响应**：`data` 为更新后的 `KbNotification`。

### N-13 全部标为已读

- **方法/路径**：`PATCH /api/kb/notifications/read-all`
- **前端调用**：`KbDocumentService.markAllRead()`
- **响应**：`data: { updated: <数量> }`。
- **无障碍要求**：顶栏角标数量变化时用 `role="status" aria-atomic="true"` 播报「N 条未读通知」，而不是只念数字。

---

## 7. 状态机对照表

| 操作 | 文档前置状态 | 文档后置状态 | 审核任务 | 通知 |
|---|---|---|---|---|
| 创建草稿 | — | draft | 无 | 无 |
| 更新草稿 | draft / rejected | 不变 | 无 | 无 |
| 提交审核 | draft / rejected | pending | 新建/复用 pending | 审核申请已提交 |
| 撤回 | pending | draft | 删除 pending | 无 |
| 通过 | pending | published | approved | 文档审核通过 |
| 驳回 | pending | rejected | rejected | 你的文档被驳回 |

## 8. 前端接入说明与验证记录

1. **角色来源**：`KbAuthService.getRole()` 从 JWT payload 读取 `role`；原型期的「普通用户/管理员」手动切换已移除，审核导航仅在 `role === 'admin'` 时显示。后端 `AdminGuard` 是最终权限边界。
2. **附件上传**：上传页选择真实 `File`，草稿创建后按 D-19 以 `multipart/form-data` 串行上传；编辑页同样走 D-19/D-20。后端原型阶段只保存附件元信息与可访问 URL，不落二进制。
3. **提交顺序**：上传页按「创建草稿 → 上传附件 → 提交审核」串行调用，避免审核任务先于附件生成。编辑页按「更新草稿 → 提交审核」串行调用。
4. **缓存刷新**：提交、撤回、通过、驳回后服务自动重载文档/统计/通知；审核操作后额外重载审核任务列表。
5. **错误提示**：业务码非 200、NestJS 4xx、网络异常统一转为 toast；失败时不跳转、不改变本地状态。
6. **只读验证（2026-12-04）**：带 JWT 请求 `/api/kb/documents`、`/documents/stats`、`/documents/:id`、`/notifications` 均返回 `code: 200`；`/api/kb/review/tasks`、`/review/stats` 对普通用户返回 `403 需要管理员权限`，与文档一致。
7. **待验证**：管理员通过/驳回链路需 `role=admin` 的账号；当前测试账号为普通用户，已通过后端源码与 HTTP 契约核对参数和行为。
8. **安全建议**：富文本正文应由服务端净化（防 XSS），`diffHtml` 继续由后端生成；状态流转保持服务端事务；如后续接邮件/企业微信，通知新增 `channels` 字段即可。
