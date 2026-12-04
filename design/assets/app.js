/* Knowledge Base document review prototype — interaction layer.
   Pure front-end demo: state lives in memory, no backend calls. */

(function () {
  'use strict';

  var documents = [
    { id: 'd1', title: '低空空域管理规范（2026 版）', cat: '制度规范', version: 'v3 → v4', status: 'pending', updater: '林晓', time: '2026-12-04 09:20', type: '修改文档' },
    { id: 'd2', title: '无人机巡检作业操作流程', cat: '操作手册', version: 'v2', status: 'published', updater: '林晓', time: '2026-12-01 14:06', type: '新增文档' },
    { id: 'd3', title: '低空航线风险评估模板', cat: '技术方案', version: 'v1', status: 'draft', updater: '林晓', time: '2026-11-30 11:42', type: '新增文档' },
    { id: 'd4', title: '飞行计划审批时限调整说明', cat: '制度规范', version: 'v1', status: 'rejected', updater: '林晓', time: '2026-11-28 16:30', type: '新增文档' },
    { id: 'd5', title: '空域数据留存与归档规范', cat: '制度规范', version: 'v2', status: 'pending', updater: '林晓', time: '2026-12-03 17:55', type: '修改文档' },
    { id: 'd6', title: '地面站设备配置清单', cat: '操作手册', version: 'v1', status: 'pending', updater: '林晓', time: '2026-12-04 10:12', type: '新增文档' },
    { id: 'd7', title: '低空气象风险分级方法', cat: '技术方案', version: 'v1', status: 'draft', updater: '林晓', time: '2026-11-26 09:15', type: '新增文档' },
    { id: 'd8', title: '应急处置预案（2025 版）', cat: '制度规范', version: 'v5', status: 'published', updater: '林晓', time: '2026-11-20 13:20', type: '修改文档' }
  ];

  var reviewTasks = [
    { id: 'r1', title: '低空空域管理规范（2026 版）', submitter: '林晓', type: '修改文档', time: '2026-12-04 09:20', wait: '4 小时', status: 'pending', docId: 'd1' },
    { id: 'r2', title: '空域数据留存与归档规范', submitter: '周敏', type: '修改文档', time: '2026-12-03 17:55', wait: '19 小时', status: 'pending', docId: 'd5' },
    { id: 'r3', title: '地面站设备配置清单', submitter: '陈昊', type: '新增文档', time: '2026-12-04 10:12', wait: '3 小时', status: 'pending', docId: 'd6' },
    { id: 'r4', title: '低空航线风险评估报告', submitter: '王倩', type: '新增文档', time: '2026-12-03 08:30', wait: '29 小时', status: 'pending', docId: 'x1' }
  ];

  var notes = [
    { id: 'n1', type: 'review', icon: 'x', kind: 'danger', title: '你的文档被驳回', desc: '《飞行计划审批时限调整说明》需补充制度依据后重新提交。', time: '11-28 16:32', unread: true },
    { id: 'n2', type: 'review', icon: 'clock', kind: 'info', title: '审核进度更新', desc: '《低空空域管理规范（2026 版）》已进入管理员审核队列。', time: '12-04 09:22', unread: true },
    { id: 'n3', type: 'review', icon: 'check-circle', kind: 'success', title: '文档审核通过', desc: '《无人机巡检作业操作流程》已发布到知识库。', time: '12-01 14:10', unread: false },
    { id: 'n4', type: 'system', icon: 'info', kind: 'info', title: '知识库存储容量提醒', desc: '当前空间已使用 68%，建议清理历史附件。', time: '11-30 08:00', unread: false }
  ];

  var statusMeta = {
    draft: { label: '草稿', cls: 'badge--draft' },
    pending: { label: '待审核', cls: 'badge--pending' },
    published: { label: '已发布', cls: 'badge--published' },
    rejected: { label: '被驳回', cls: 'badge--rejected' }
  };

  var currentRole = 'user';
  var currentDocFilter = 'all';
  var currentReviewFilter = 'pending';
  var currentNoteFilter = 'all';
  var activeReviewTask = null;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function icon(name, style) {
    return '<svg' + (style ? ' style="' + style + '"' : '') + ' aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  }

  function badge(status) {
    var m = statusMeta[status] || statusMeta.draft;
    return '<span class="badge ' + m.cls + '">' + m.label + '</span>';
  }

  function toast(message, type) {
    var stack = $('#toastStack');
    var el = document.createElement('div');
    el.className = 'toast toast--' + (type || 'info');
    el.innerHTML = icon(type === 'success' ? 'check-circle' : type === 'danger' ? 'alert' : 'info') + '<div>' + message + '</div>';
    stack.appendChild(el);
    window.setTimeout(function () {
      el.style.opacity = '0';
      el.style.transition = 'opacity 220ms ease';
      window.setTimeout(function () { el.remove(); }, 240);
    }, 3200);
  }

  function showPage(name) {
    $$('[data-page-panel]').forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-page-panel') !== name;
    });
    var navKey = name === 'review-detail' ? 'review' : name;
    $$('.nav-item[data-page]').forEach(function (item) {
      item.classList.toggle('is-active', item.getAttribute('data-page') === navKey);
    });
    var crumbs = {
      documents: '我的文档', upload: '上传文档', edit: '编辑文档',
      review: '审核中心', 'review-detail': '审核详情', notifications: '通知中心'
    };
    $('#crumb').textContent = crumbs[name] || '我的文档';
    if (location.hash.slice(1) !== name) history.replaceState(null, '', '#' + name);
    $('#bellPopover').hidden = true;
    $('#bellBtn').setAttribute('aria-expanded', 'false');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setRole(role) {
    currentRole = role;
    $$('[data-role]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-role') === role);
    });
    $$('.admin-only').forEach(function (el) { el.hidden = role !== 'admin'; });
    $('#avatar').textContent = role === 'admin' ? '管' : '林';
    $('#avatar').title = role === 'admin' ? '管理员' : '林晓';
    toast(role === 'admin' ? '已切换为管理员，可见审核中心' : '已切换为普通用户', 'info');
    if (role !== 'admin' && ($('#page-review').hidden === false || $('#page-review-detail').hidden === false)) {
      showPage('documents');
    }
  }

  function openModal(opts) {
    var root = $('#modalRoot');
    root.innerHTML =
      '<div class="modal-backdrop" role="presentation">' +
        '<div class="modal' + (opts.wide ? ' modal--wide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="modalTitle">' +
          '<div class="modal__head"><h2 class="modal__title" id="modalTitle">' + opts.title + '</h2>' +
          '<button class="icon-btn" type="button" data-close-modal aria-label="关闭">' + icon('x') + '</button></div>' +
          '<div class="modal__body">' + opts.body + '</div>' +
          '<div class="modal__foot">' + (opts.foot || '<button class="btn btn--secondary" type="button" data-close-modal>关闭</button>') + '</div>' +
        '</div>' +
      '</div>';
    var first = root.querySelector('input, textarea, button');
    if (first) first.focus();
    return root;
  }

  function closeModal() { $('#modalRoot').innerHTML = ''; }

  function renderDocs() {
    var q = ($('#docSearch') && $('#docSearch').value || '').trim().toLowerCase();
    var rows = documents.filter(function (d) {
      var matchStatus = currentDocFilter === 'all' || d.status === currentDocFilter;
      var matchQuery = !q || d.title.toLowerCase().indexOf(q) >= 0;
      return matchStatus && matchQuery;
    });
    $('#docRows').innerHTML = rows.map(function (d) {
      var actions = '';
      if (d.status === 'pending') {
        actions = '<button class="link-btn" type="button" data-doc-action="view" data-id="' + d.id + '">查看</button>' +
          '<button class="link-btn link-btn--danger" type="button" data-doc-action="withdraw" data-id="' + d.id + '">撤回</button>';
      } else if (d.status === 'rejected') {
        actions = '<button class="link-btn" type="button" data-doc-action="edit" data-id="' + d.id + '">修改重提</button>' +
          '<button class="link-btn" type="button" data-doc-action="history" data-id="' + d.id + '">记录</button>';
      } else {
        actions = '<button class="link-btn" type="button" data-doc-action="view" data-id="' + d.id + '">查看</button>' +
          '<button class="link-btn" type="button" data-doc-action="edit" data-id="' + d.id + '">编辑</button>';
      }
      return '<tr>' +
        '<td><div class="doc-title-cell"><span class="doc-title-cell__icon">' + icon('file') + '</span><div>' +
          '<div class="data-table__title">' + d.title + '</div><div class="data-table__sub">' + d.type + ' · ' + d.id.toUpperCase() + '</div>' +
        '</div></div></td>' +
        '<td>' + d.cat + '</td><td class="mono">' + d.version + '</td><td>' + badge(d.status) + '</td>' +
        '<td>' + d.updater + '<div class="data-table__sub">' + d.time + '</div></td>' +
        '<td><div class="data-table__actions">' + actions + '</div></td></tr>';
    }).join('') || '<tr><td colspan="6"><div class="empty">' + icon('inbox') + '<strong>没有符合条件的文档</strong>试试切换状态或清空搜索词</div></td></tr>';

    $('#docTotal').textContent = rows.length;
    var pending = documents.filter(function (d) { return d.status === 'pending'; }).length;
    var rejected = documents.filter(function (d) { return d.status === 'rejected'; }).length;
    $('#statPending').textContent = pending;
    $('#tabPending').textContent = pending;
    $('#statRejected').textContent = rejected;
    $('#tabRejected').textContent = rejected;
  }

  function renderReview() {
    var rows = reviewTasks.filter(function (t) {
      return currentReviewFilter === 'all' || t.status === currentReviewFilter;
    });
    $('#reviewRows').innerHTML = rows.map(function (t) {
      var typeBadge = t.type === '新增文档' ? 'badge--info' : 'badge--pending';
      return '<tr>' +
        '<td><div class="doc-title-cell"><span class="doc-title-cell__icon">' + icon('file') + '</span><div>' +
        '<div class="data-table__title">' + t.title + '</div><div class="data-table__sub">' + t.id.toUpperCase() + '</div>' +
        '</div></div></td>' +
        '<td>' + t.submitter + '</td><td><span class="badge ' + typeBadge + '">' + t.type + '</span></td>' +
        '<td>' + t.time + '</td><td>' + (t.wait.indexOf('29') === 0 ? '<strong style="color:var(--rejected)">' + t.wait + '</strong>' : t.wait) + '</td>' +
        '<td><div class="data-table__actions"><button class="link-btn" type="button" data-review-action="open" data-id="' + t.id + '">审核</button></div></td></tr>';
    }).join('') || '<tr><td colspan="6"><div class="empty">' + icon('inbox') + '<strong>没有待处理任务</strong>所有申请都已审核完成</div></td></tr>';
    $('#reviewTotal').textContent = rows.length;
    var pending = reviewTasks.filter(function (t) { return t.status === 'pending'; }).length;
    $('#navPending').textContent = pending;
    $('#statReviewPending').textContent = pending;
    $('#reviewTabPending').textContent = pending;
  }

  function renderNotes() {
    var unread = notes.filter(function (n) { return n.unread; }).length;
    $('#noteUnread').textContent = unread;
    $('#navUnread').textContent = unread;
    $('#bellDot').textContent = unread;
    $('#bellDot').hidden = unread === 0;

    var list = notes.filter(function (n) {
      if (currentNoteFilter === 'unread') return n.unread;
      if (currentNoteFilter === 'all') return true;
      return n.type === currentNoteFilter;
    });
    $('#noteList').innerHTML = list.map(function (n) {
      return '<div class="note-item' + (n.unread ? ' is-unread' : '') + '" data-note-id="' + n.id + '" tabindex="0" role="button">' +
        '<span class="note-item__icon note-item__icon--' + n.kind + '">' + icon(n.icon) + '</span>' +
        '<div><div class="note-item__title">' + n.title + '</div><div class="note-item__desc">' + n.desc + '</div></div>' +
        '<span class="note-item__time">' + n.time + '</span>' + (n.unread ? '<span class="note-item__dot"></span>' : '') + '</div>';
    }).join('') || '<div class="empty">' + icon('inbox') + '<strong>暂无通知</strong>审核结果会显示在这里</div>';

    $('#popoverNotes').innerHTML = notes.slice(0, 3).map(function (n) {
      return '<div class="note-item' + (n.unread ? ' is-unread' : '') + '" data-note-id="' + n.id + '" tabindex="0" role="button">' +
        '<span class="note-item__icon note-item__icon--' + n.kind + '">' + icon(n.icon) + '</span>' +
        '<div><div class="note-item__title">' + n.title + '</div><div class="note-item__desc">' + n.desc + '</div></div></div>';
    }).join('');
  }

  function addNote(type, iconName, kind, title, desc) {
    notes.unshift({ id: 'n' + Date.now(), type: type, icon: iconName, kind: kind, title: title, desc: desc, time: '刚刚', unread: true });
    renderNotes();
  }

  function markNoteRead(id) {
    var n = notes.find(function (x) { return x.id === id; });
    if (n) n.unread = false;
    renderNotes();
  }

  function validateField(inputId) {
    var input = $('#' + inputId);
    if (!input) return true;
    var field = input.closest('.field');
    if (!field) return true;
    var ok = !!input.value.trim();
    field.classList.toggle('is-invalid', !ok);
    input.setAttribute('aria-invalid', ok ? 'false' : 'true');
    return ok;
  }

  function submitDocument() {
    var isUpload = !$('#page-upload').hidden;
    var ok = true;
    if (isUpload) {
      ok = validateField('upTitle') && validateField('upCat');
      if (!ok) {
        toast('请补全标题和分类后再提交', 'danger');
        return;
      }
    } else {
      ok = validateField('editReason');
      if (!ok) {
        toast('请填写变更说明后再提交', 'danger');
        return;
      }
    }

    var title = isUpload ? $('#upTitle').value.trim() : $('#edTitle').value.trim();
    openModal({
      title: '确认提交审核',
      body: '<div class="notice notice--info">' + icon('info') + '<div>提交后内容进入管理员审核队列。<strong>在审核通过前，读者不会看到本次新增或修改。</strong></div></div>' +
        '<dl class="meta-list" style="margin-top:18px">' +
        '<div><dt>文档</dt><dd>' + title + '</dd></div>' +
        '<div><dt>变更类型</dt><dd>' + (isUpload ? '新增文档 · v1' : '修改已发布文档 · v3 → v4') + '</dd></div>' +
        '<div><dt>审核人</dt><dd>知识库管理员</dd></div></dl>' +
        '<label class="check-row" style="margin-top:16px"><input type="checkbox" id="submitConfirm">我已确认内容符合发布规范</label>',
      foot: '<button class="btn btn--secondary" type="button" data-close-modal>取消</button>' +
        '<button class="btn btn--primary" type="button" id="confirmSubmit">确认提交</button>'
    });
  }

  function confirmSubmit() {
    var check = $('#submitConfirm');
    if (!check || !check.checked) {
      toast('请先确认内容符合发布规范', 'warning');
      return;
    }
    var isUpload = !$('#page-upload').hidden;
    var doc = documents.find(function (d) { return d.id === (isUpload ? 'd-new' : 'd1'); });
    if (!doc) {
      doc = { id: 'd-new', title: isUpload ? $('#upTitle').value.trim() : $('#edTitle').value.trim(), cat: '制度规范', version: 'v1', status: 'pending', updater: '林晓', time: '2026-12-04 13:50', type: '新增文档' };
      documents.unshift(doc);
    } else {
      doc.status = 'pending';
      doc.time = '2026-12-04 13:50';
    }
    addNote('review', 'clock', 'info', '审核申请已提交', '《' + doc.title + '》已进入管理员审核队列。');
    closeModal();
    renderDocs();
    showPage('documents');
    toast('已提交审核，等待管理员处理', 'success');
  }

  function openReviewDetail(id) {
    var task = reviewTasks.find(function (t) { return t.id === id; });
    if (!task) return;
    activeReviewTask = task;
    $('#reviewDetailDesc').textContent = task.title + ' · ' + task.type + ' · ' + (task.type === '新增文档' ? '草稿 v1' : '草稿 v4');
    showPage('review-detail');
  }

  function approveReview() {
    if (!activeReviewTask) return;
    openModal({
      title: '通过审核',
      body: '<div class="notice notice--success">' + icon('check-circle') + '<div>通过后草稿内容将发布到知识库。<strong>若为修改文档，线上版本会从 v3 更新为 v4。</strong></div></div>' +
        '<p style="font-size:13px;color:var(--text-secondary);margin:16px 0 0">建议先在检查项中确认内容合规。通过后会通知提交人。</p>',
      foot: '<button class="btn btn--secondary" type="button" data-close-modal>取消</button>' +
        '<button class="btn btn--success" type="button" id="approveConfirm">确认通过</button>'
    });
  }

  function approveConfirm() {
    var task = activeReviewTask;
    if (!task) return;
    task.status = 'approved';
    var doc = documents.find(function (d) { return d.id === task.docId; });
    if (doc) doc.status = 'published';
    addNote('review', 'check-circle', 'success', '文档审核通过', '《' + task.title + '》已发布，读者现在可以看到最新版本。');
    closeModal();
    renderReview();
    renderDocs();
    showPage('review');
    toast('审核已通过，文档已发布', 'success');
  }

  function rejectReview() {
    if (!activeReviewTask) return;
    openModal({
      title: '驳回申请',
      body: '<div class="notice notice--danger">' + icon('alert') + '<div>驳回后内容不会发布。作者会收到通知，并可修改后重新提交。</div></div>' +
        '<div class="field" style="margin-top:16px"><label class="field__label" for="rejectReason">驳回原因<span class="req">*</span></label>' +
        '<textarea class="textarea" id="rejectReason" placeholder="请写明需要修改的内容与依据"></textarea>' +
        '<div class="field__error">请填写驳回原因</div></div>',
      foot: '<button class="btn btn--secondary" type="button" data-close-modal>取消</button>' +
        '<button class="btn btn--danger-solid" type="button" id="rejectConfirm">确认驳回</button>'
    });
  }

  function rejectConfirm() {
    var reason = $('#rejectReason');
    if (!reason || !reason.value.trim()) {
      reason.closest('.field').classList.add('is-invalid');
      toast('请填写驳回原因', 'danger');
      return;
    }
    var task = activeReviewTask;
    task.status = 'rejected';
    var doc = documents.find(function (d) { return d.id === task.docId; });
    if (doc) doc.status = 'rejected';
    addNote('review', 'x', 'danger', '申请已驳回', '《' + task.title + '》：' + reason.value.trim());
    closeModal();
    renderReview();
    renderDocs();
    showPage('review');
    toast('已驳回并通知提交人', 'warning');
  }

  function viewDoc(id) {
    var doc = documents.find(function (d) { return d.id === id; });
    if (!doc) return;
    openModal({
      title: '文档详情与审核记录',
      wide: true,
      body: '<dl class="meta-list">' +
        '<div><dt>标题</dt><dd>' + doc.title + '</dd></div>' +
        '<div><dt>状态</dt><dd>' + badge(doc.status) + '</dd></div>' +
        '<div><dt>版本</dt><dd class="mono">' + doc.version + '</dd></div>' +
        '<div><dt>分类</dt><dd>' + doc.cat + '</dd></div></dl>' +
        '<div class="notice notice--info" style="margin-top:16px">' + icon('info') + '<div>审核期间读者看到的仍是线上版本；通过后才替换为新版本。</div></div>' +
        '<ol class="timeline" style="margin-top:20px">' +
        '<li><span class="timeline__dot timeline__dot--pending"></span><div><strong>' + statusMeta[doc.status].label + '</strong><div class="timeline__meta">' + doc.time + ' · ' + doc.updater + '</div></div></li>' +
        '<li><span class="timeline__dot timeline__dot--published"></span><div><strong>线上版本稳定展示</strong><div class="timeline__meta">新版本审核通过后更新</div></div></li></ol>',
      foot: '<button class="btn btn--secondary" type="button" data-close-modal>关闭</button>' +
        (doc.status === 'rejected' ? '<button class="btn btn--primary" type="button" data-close-modal data-page="edit">修改并重新提交</button>' : '<button class="btn btn--primary" type="button" data-close-modal data-page="edit">编辑文档</button>')
    });
  }

  function bindEvents() {
    document.addEventListener('click', function (e) {
      var target = e.target.closest('button, [role="button"], .note-item');
      if (!target) return;

      if (target.hasAttribute('data-close-modal')) { closeModal(); }

      var pageBtn = target.closest('[data-page]');
      if (pageBtn) { showPage(pageBtn.getAttribute('data-page')); return; }

      var extBtn = target.closest('[data-external]');
      if (extBtn) { toast('本原型聚焦上传与审核流程，' + extBtn.getAttribute('data-external') + '页沿用现有设计稿', 'info'); return; }

      if (target.closest('[data-role]')) { setRole(target.getAttribute('data-role')); return; }
      if (target.closest('#themeToggle')) {
        var dark = document.documentElement.getAttribute('data-theme') === 'dark';
        document.documentElement.setAttribute('data-theme', dark ? 'light' : 'dark');
        $('#themeToggle use').setAttribute('href', dark ? '#i-sun' : '#i-moon');
        return;
      }
      if (target.closest('#bellBtn')) {
        var pop = $('#bellPopover');
        pop.hidden = !pop.hidden;
        $('#bellBtn').setAttribute('aria-expanded', String(!pop.hidden));
        return;
      }

      var docTab = target.closest('[data-filter]');
      if (docTab) {
        currentDocFilter = docTab.getAttribute('data-filter');
        $$('[data-filter]').forEach(function (t) {
          var on = t === docTab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', String(on));
        });
        renderDocs();
        return;
      }

      var reviewTab = target.closest('[data-review-filter]');
      if (reviewTab) {
        currentReviewFilter = reviewTab.getAttribute('data-review-filter');
        $$('[data-review-filter]').forEach(function (t) { t.classList.toggle('is-active', t === reviewTab); });
        renderReview();
        return;
      }

      var noteTab = target.closest('[data-note-filter]');
      if (noteTab) {
        currentNoteFilter = noteTab.getAttribute('data-note-filter');
        $$('[data-note-filter]').forEach(function (t) { t.classList.toggle('is-active', t === noteTab); });
        renderNotes();
        return;
      }

      var docAction = target.closest('[data-doc-action]');
      if (docAction) {
        var id = docAction.getAttribute('data-id');
        var action = docAction.getAttribute('data-doc-action');
        if (action === 'view') viewDoc(id);
        if (action === 'edit') showPage('edit');
        if (action === 'withdraw') {
          var d = documents.find(function (x) { return x.id === id; });
          if (d) d.status = 'draft';
          renderDocs();
          toast('已撤回申请，文档回到草稿状态', 'warning');
        }
        if (action === 'history') viewDoc(id);
        return;
      }

      var reviewAction = target.closest('[data-review-action]');
      if (reviewAction) { openReviewDetail(reviewAction.getAttribute('data-id')); return; }

      if (target.closest('[data-submit-doc]')) { submitDocument(); return; }
      if (target.closest('#confirmSubmit')) { confirmSubmit(); return; }
      if (target.closest('#approveBtn')) { approveReview(); return; }
      if (target.closest('#approveConfirm')) { approveConfirm(); return; }
      if (target.closest('#rejectBtn')) { rejectReview(); return; }
      if (target.closest('#rejectConfirm')) { rejectConfirm(); return; }

      if (target.closest('[data-draft]')) { toast('草稿已保存，仅自己可见', 'success'); return; }
      if (target.closest('[data-preview]')) {
        openModal({ title: '正文预览', wide: true, body: $('#docPreview').outerHTML, foot: '<button class="btn btn--secondary" type="button" data-close-modal>关闭</button>' });
        return;
      }
      if (target.closest('#reviewGuide')) {
        openModal({ title: '审核规范', body: '<div class="notice notice--info">' + icon('info') + '<div>逐项确认内容完整性与密级标注；数值变更需与制度原文核对；驳回时必须给出可执行的修改意见。</div></div>', foot: '<button class="btn btn--secondary" type="button" data-close-modal>知道了</button>' });
        return;
      }
      if (target.closest('#addAttach')) { toast('附件已加入待上传列表（原型演示）', 'info'); return; }
      if (target.closest('[data-remove-file]')) { target.closest('.file-row').remove(); toast('附件已移除', 'info'); return; }
      if (target.closest('#uploadZone')) {
        var list = $('#fileList');
        list.insertAdjacentHTML('beforeend', '<div class="file-row"><span class="file-row__icon">' + icon('file') + '</span><div><div class="file-row__name">新建附件_' + (list.children.length + 1) + '.pdf</div><div class="file-row__meta">PDF · 1.2 MB · 上传完成</div></div><button class="link-btn link-btn--danger file-row__action" type="button" data-remove-file>移除</button></div>');
        $('#step1').classList.add('is-done');
        $('#step2').classList.add('is-active');
        toast('文件已添加', 'success');
        return;
      }

      var cmd = target.closest('[data-cmd]');
      if (cmd) {
        var raw = cmd.getAttribute('data-cmd');
        var parts = raw.split(':');
        document.execCommand(parts[0], false, parts[1]);
        $('#editor').focus();
        return;
      }

      var note = target.closest('[data-note-id]');
      if (note) {
        markNoteRead(note.getAttribute('data-note-id'));
        $('#bellPopover').hidden = true;
        toast('已标记为已读', 'info');
        return;
      }

      if (target.closest('#readAll')) {
        notes.forEach(function (n) { n.unread = false; });
        renderNotes();
        toast('全部通知已标为已读', 'success');
      }
    });

    document.addEventListener('change', function (e) {
      if (e.target.id === 'diffToggle') {
        document.body.classList.toggle('show-diff', e.target.checked);
      }
      if (e.target.id === 'upTitle' || e.target.id === 'upCat' || e.target.id === 'editReason') {
        validateField(e.target.id);
      }
      if (e.target.classList.contains('review-check')) {
        var checks = $$('.review-check');
        var checked = checks.filter(function (c) { return c.checked; }).length;
        e.target.closest('.card').querySelector('.card__head span').textContent = checked + ' / ' + checks.length + ' 已确认';
      }
    });

    var search = $('#docSearch');
    if (search) search.addEventListener('input', renderDocs);

    var zone = $('#uploadZone');
    if (zone) {
      zone.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zone.click(); }
      });
      ['dragenter', 'dragover'].forEach(function (evt) {
        zone.addEventListener(evt, function (e) { e.preventDefault(); zone.classList.add('is-dragover'); });
      });
      ['dragleave', 'drop'].forEach(function (evt) {
        zone.addEventListener(evt, function (e) { e.preventDefault(); zone.classList.remove('is-dragover'); });
      });
    }
  }

  function init() {
    renderDocs();
    renderReview();
    renderNotes();
    bindEvents();
    var valid = ['documents', 'upload', 'edit', 'review', 'review-detail', 'notifications'];
    var hash = location.hash.slice(1);
    if (valid.indexOf(hash) >= 0 && hash !== 'documents') showPage(hash);
  }

  init();
})();
