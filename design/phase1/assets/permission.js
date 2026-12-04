/* Permission allocation interactions */

(() => {
  const page = document.getElementById("page-permission");
  if (!page) return;

  const notify = message => {
    if (window.KBPrototype?.showToast) {
      window.KBPrototype.showToast(message);
      return;
    }
    console.info(message);
  };

  const tabButtons = [...page.querySelectorAll("[data-permission-tab]")];
  const tabPanels = [...page.querySelectorAll("[data-permission-panel]")];

  function activateTab(name, moveFocus = false) {
    const target = tabButtons.find(button => button.dataset.permissionTab === name) ? name : "allocation";
    tabButtons.forEach(button => {
      const active = button.dataset.permissionTab === target;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
      if (active && moveFocus) button.focus();
    });
    tabPanels.forEach(panel => {
      panel.hidden = panel.dataset.permissionPanel !== target;
    });
  }

  tabButtons.forEach(button => {
    button.addEventListener("click", () => activateTab(button.dataset.permissionTab));
    button.addEventListener("keydown", event => {
      const current = tabButtons.indexOf(button);
      let next = current;
      if (event.key === "ArrowRight") next = (current + 1) % tabButtons.length;
      if (event.key === "ArrowLeft") next = (current - 1 + tabButtons.length) % tabButtons.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabButtons.length - 1;
      if (next === current) return;
      event.preventDefault();
      activateTab(tabButtons[next].dataset.permissionTab, true);
    });
  });

  page.querySelectorAll("[data-permission-jump]").forEach(button => {
    button.addEventListener("click", () => activateTab(button.dataset.permissionJump));
  });

  page.querySelectorAll("[data-permission-toast]").forEach(button => {
    button.addEventListener("click", () => notify(button.dataset.permissionToast));
  });

  page.querySelectorAll("[data-permission-simulate]").forEach(button => {
    button.addEventListener("click", () => {
      notify("权限模拟器已载入：当前可模拟组织、角色与密级组合后的可见范围");
    });
  });

  page.querySelectorAll("[data-permission-refresh]").forEach(button => {
    button.addEventListener("click", () => notify("授权列表已刷新，当前没有权限冲突"));
  });

  const grantScopeTitle = document.getElementById("grantListTitle");
  const grantScopeBreadcrumb = document.getElementById("grantScopeBreadcrumb");
  const grantScopeMeta = document.getElementById("grantScopeMeta");
  const grantDrawerScope = document.getElementById("grantDrawerScope");
  const currentScope = {
    title: "安全生产知识空间",
    code: "KS-SAFE-012",
    count: "1,286"
  };

  page.querySelectorAll("[data-grant-scope]").forEach(button => {
    button.addEventListener("click", () => {
      page.querySelectorAll("[data-grant-scope]").forEach(item => {
        item.classList.remove("is-active");
        item.removeAttribute("aria-current");
      });
      button.classList.add("is-active");
      button.setAttribute("aria-current", "true");
      currentScope.title = button.dataset.scopeTitle;
      currentScope.code = button.dataset.scopeCode;
      currentScope.count = button.dataset.scopeCount;
      grantScopeTitle.textContent = currentScope.title;
      grantScopeBreadcrumb.textContent = currentScope.title;
      grantScopeMeta.textContent = `${currentScope.code} · ${currentScope.count} 条知识 · 已应用当前空间权限策略`;
      grantDrawerScope.textContent = currentScope.title;
      notify(`已切换至「${currentScope.title}」，授权列表已按该范围刷新`);
    });
  });

  const scopeFilter = document.getElementById("permissionScopeFilter");
  scopeFilter.addEventListener("input", () => {
    const query = scopeFilter.value.trim().toLowerCase();
    page.querySelectorAll("[data-grant-scope]").forEach(button => {
      button.hidden = Boolean(query) && !button.textContent.toLowerCase().includes(query);
    });
  });

  const grantTableBody = document.getElementById("grantTableBody");
  const grantSearch = document.getElementById("grantSearch");
  const grantVisibleCount = document.getElementById("grantVisibleCount");
  const filterButtons = [...page.querySelectorAll("[data-grant-filter]")];
  let activeGrantType = "all";

  function filterGrantRows() {
    const query = grantSearch.value.trim().toLowerCase();
    let visible = 0;
    [...grantTableBody.querySelectorAll("tr")].forEach(row => {
      const typeMatch = activeGrantType === "all" || row.dataset.grantType === activeGrantType;
      const queryMatch = !query || row.textContent.toLowerCase().includes(query);
      row.hidden = !(typeMatch && queryMatch);
      if (!row.hidden) visible += 1;
    });
    grantVisibleCount.textContent = String(visible);
  }

  filterButtons.forEach(button => {
    button.addEventListener("click", () => {
      filterButtons.forEach(item => item.classList.remove("is-active"));
      button.classList.add("is-active");
      activeGrantType = button.dataset.grantFilter;
      filterGrantRows();
    });
  });
  grantSearch.addEventListener("input", filterGrantRows);

  const drawer = document.getElementById("grantDrawer");
  const form = document.getElementById("grantForm");
  const stepPanels = [...drawer.querySelectorAll("[data-grant-step]")];
  const stepperItems = [...drawer.querySelectorAll("[data-grant-stepper]")];
  const objectTypeButtons = [...drawer.querySelectorAll("[data-grant-object-type]")];
  const objectOptions = [...drawer.querySelectorAll("[data-grant-object]")];
  const objectSearch = document.getElementById("grantObjectSearch");
  const objectResults = document.getElementById("grantObjectResults");
  const selectedObjectPreview = document.getElementById("selectedObjectPreview");
  const selectedObjectName = document.getElementById("selectedObjectName");
  const selectedObjectMeta = document.getElementById("selectedObjectMeta");
  const nextButton = document.getElementById("grantNext");
  const backButton = document.getElementById("grantBack");
  const submitButton = document.getElementById("grantSubmit");
  const stepOneError = document.getElementById("grantStepOneError");
  const stepTwoError = document.getElementById("grantStepTwoError");
  const stepThreeError = document.getElementById("grantStepThreeError");
  const permissionInputs = [...drawer.querySelectorAll('input[name="grantPermission"]')];
  const validFrom = document.getElementById("grantValidFrom");
  const validUntil = document.getElementById("grantValidUntil");
  const securityLevel = document.getElementById("grantSecurityLevel");
  const classification = document.getElementById("grantClassification");
  const inheritanceMode = document.getElementById("grantInheritanceMode");
  const purpose = document.getElementById("grantPurpose");
  const crossCompany = document.getElementById("grantCrossCompany");
  const confirmCheckbox = document.getElementById("grantConfirm");
  const validationCard = document.getElementById("grantValidationCard");
  const validationTitle = document.getElementById("grantValidationTitle");
  const validationHint = document.getElementById("grantValidationHint");
  const validationList = document.getElementById("grantValidationList");
  let currentStep = 1;
  let selectedObject = null;
  let selectedType = "org";
  let editingRow = null;
  let drawerTrigger = null;
  let submitting = false;

  const typeLabels = {
    org: "组织",
    role: "角色",
    user: "个人",
    team: "虚拟团队",
    tag: "标签",
    app: "应用"
  };

  function resetErrors() {
    [stepOneError, stepTwoError, stepThreeError].forEach(error => {
      error.hidden = true;
    });
  }

  function setObjectType(type) {
    selectedType = type;
    objectTypeButtons.forEach(button => {
      button.classList.toggle("is-active", button.dataset.grantObjectType === type);
    });
    objectSearch.value = "";
    filterObjectOptions();
  }

  function filterObjectOptions() {
    const query = objectSearch.value.trim().toLowerCase();
    objectOptions.forEach(option => {
      const typeMatch = option.dataset.objectType === selectedType;
      const queryMatch = !query || option.textContent.toLowerCase().includes(query);
      option.hidden = !(typeMatch && queryMatch);
    });
  }

  function selectObject(option) {
    selectedObject = {
      name: option.dataset.objectName,
      meta: option.dataset.objectMeta,
      type: option.dataset.objectType,
      element: option
    };
    selectedType = option.dataset.objectType;
    objectOptions.forEach(item => {
      const active = item === option;
      item.classList.toggle("is-selected", active);
      item.setAttribute("aria-selected", String(active));
    });
    selectedObjectName.textContent = selectedObject.name;
    selectedObjectMeta.textContent = `${typeLabels[selectedObject.type]} · ${selectedObject.meta}`;
    selectedObjectPreview.hidden = false;
    stepOneError.hidden = true;
  }

  function clearObject() {
    selectedObject = null;
    objectOptions.forEach(item => {
      item.classList.remove("is-selected");
      item.setAttribute("aria-selected", "false");
    });
    selectedObjectPreview.hidden = true;
    selectedObjectName.textContent = "未选择";
    selectedObjectMeta.textContent = "请选择一个对象";
  }

  function getPermissions() {
    return permissionInputs.filter(input => input.checked).map(input => input.value);
  }

  function getApprovalReasons() {
    const reasons = [];
    const permissions = getPermissions();
    if (permissions.includes("导出")) reasons.push("批量导出属于敏感操作，需审批确认用途");
    if (permissions.includes("管理")) reasons.push("内容管理能力需复核对象角色与授权范围");
    if (crossCompany.checked) reasons.push("跨公司访问超出默认组织范围，需多级审批");
    if (["受控", "秘密"].includes(securityLevel.value)) reasons.push("高密级授权需要安全责任人确认");
    if (["重要数据", "核心数据"].includes(classification.value)) reasons.push("重要分类数据需复核使用范围与导出控制");
    if (selectedObject?.type === "tag") reasons.push("按标签批量授权需复核匹配知识范围");
    if (selectedObject?.type === "app") reasons.push("应用身份需确认最小可用 Scope");
    return reasons;
  }

  function updateStepper() {
    stepperItems.forEach(item => {
      const step = Number(item.dataset.grantStepper);
      item.classList.toggle("is-active", step === currentStep);
      item.classList.toggle("is-complete", step < currentStep);
      if (step === currentStep) {
        item.setAttribute("aria-current", "step");
      } else {
        item.removeAttribute("aria-current");
      }
    });
  }

  function updateReview() {
    document.getElementById("reviewScope").textContent = currentScope.title;
    document.getElementById("reviewObject").textContent = selectedObject
      ? `${selectedObject.name}（${typeLabels[selectedObject.type]}）`
      : "未选择";
    document.getElementById("reviewPermissions").textContent = getPermissions().join("、") || "未选择";
    document.getElementById("reviewSecurity").textContent = securityLevel.value;
    document.getElementById("reviewClassification").textContent = classification.value;
    document.getElementById("reviewInheritance").textContent = inheritanceMode.value;
    document.getElementById("reviewValidity").textContent = `${validFrom.value} 至 ${validUntil.value}`;
    document.getElementById("reviewPurpose").textContent = purpose.value.trim() || "未填写";

    const reasons = getApprovalReasons();
    document.getElementById("reviewDecision").textContent = reasons.length ? "审批通过后生效" : "提交后直接生效";
    validationCard.classList.toggle("requires-approval", reasons.length > 0);
    validationTitle.textContent = reasons.length ? "需要审批后生效" : "授权检查通过";
    validationHint.textContent = reasons.length
      ? "系统将提交至集团知识管理员与安全责任人审批。"
      : "权限未突破上级范围，提交后可直接生效。";
    validationList.replaceChildren();
    const checks = reasons.length
      ? reasons
      : ["组织与密级约束已取交集", "下级权限未突破上级授权", "授权变更将写入审计日志"];
    checks.forEach(text => {
      const item = document.createElement("li");
      item.textContent = text;
      validationList.append(item);
    });
    submitButton.textContent = reasons.length ? "提交审批" : "提交授权";
  }

  function setStep(step) {
    currentStep = Math.min(3, Math.max(1, step));
    resetErrors();
    stepPanels.forEach(panel => {
      panel.hidden = Number(panel.dataset.grantStep) !== currentStep;
    });
    backButton.hidden = currentStep === 1;
    nextButton.hidden = currentStep === 3;
    submitButton.hidden = currentStep !== 3;
    updateStepper();
    if (currentStep === 3) updateReview();
    drawer.querySelector(".grant-drawer-body").scrollTop = 0;
  }

  function resetDrawer() {
    form.reset();
    currentStep = 1;
    editingRow = null;
    selectedObject = null;
    selectedType = "org";
    submitting = false;
    submitButton.disabled = false;
    submitButton.classList.remove("is-loading");
    setObjectType("org");
    clearObject();
    setStep(1);
  }

  function openDrawer(row = null) {
    drawerTrigger = document.activeElement;
    resetDrawer();
    if (row) {
      editingRow = row;
      const type = row.dataset.grantType;
      const name = row.dataset.grantName;
      setObjectType(type);
      const match = objectOptions.find(option =>
        option.dataset.objectType === type && option.dataset.objectName === name
      );
      if (match) selectObject(match);
      const existingPermissions = [...row.querySelectorAll(".permission-token")]
        .map(token => token.textContent.trim())
        .filter(value => permissionInputs.some(input => input.value === value));
      permissionInputs.forEach(input => {
        input.checked = existingPermissions.length ? existingPermissions.includes(input.value) : input.value !== "下载" && input.value !== "导出" && input.value !== "管理";
      });
      const existingSecurity = row.cells[3]?.textContent.trim();
      if (["公开", "内部", "受控", "秘密"].includes(existingSecurity)) {
        securityLevel.value = existingSecurity;
      }
      const inheritanceText = row.cells[4]?.textContent.trim() || "";
      if (inheritanceText.includes("不继承")) {
        inheritanceMode.value = "不继承";
      } else if (inheritanceText.includes("仅")) {
        inheritanceMode.value = "仅本空间";
      } else {
        inheritanceMode.value = "含下级";
      }
      const expiryMatch = row.cells[5]?.textContent.match(/\d{4}-\d{2}-\d{2}/);
      if (expiryMatch) validUntil.value = expiryMatch[0];
      drawer.querySelector(".grant-drawer-head h2").textContent = "编辑知识空间授权";
    } else {
      drawer.querySelector(".grant-drawer-head h2").textContent = "新增知识空间授权";
    }
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("grant-drawer-open");
    window.setTimeout(() => drawer.querySelector(".grant-drawer-panel [data-close-grant]").focus(), 30);
  }

  function closeDrawer() {
    if (submitting) return;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("grant-drawer-open");
    if (drawerTrigger?.focus) drawerTrigger.focus();
  }

  function validateCurrentStep() {
    resetErrors();
    if (currentStep === 1 && !selectedObject) {
      stepOneError.hidden = false;
      objectSearch.focus();
      return false;
    }
    if (currentStep === 2) {
      if (!getPermissions().length) {
        stepTwoError.textContent = "请至少选择一项权限动作。";
        stepTwoError.hidden = false;
        permissionInputs[0].focus();
        return false;
      }
      if (!validFrom.value || !validUntil.value || validFrom.value > validUntil.value) {
        stepTwoError.textContent = "请设置有效日期，且失效日期不得早于生效日期。";
        stepTwoError.hidden = false;
        validUntil.focus();
        return false;
      }
      if (purpose.value.trim().length < 4) {
        stepTwoError.textContent = "请填写至少 4 个字的授权用途或变更原因。";
        stepTwoError.hidden = false;
        purpose.focus();
        return false;
      }
    }
    if (currentStep === 3 && !confirmCheckbox.checked) {
      stepThreeError.hidden = false;
      confirmCheckbox.focus();
      return false;
    }
    return true;
  }

  function objectMarkup(type, name) {
    const safeName = String(name).replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[character]);
    const icon = type === "org" ? "building" : type === "role" ? "shield" : type === "team" ? "team" : type === "tag" ? "bookmark" : type === "app" ? "grid" : "";
    const shortName = type === "user" ? safeName.slice(0, 1) : "";
    const avatar = icon ? `<svg aria-hidden="true"><use href="#icon-${icon}"></use></svg>` : shortName;
    return `<span class="object-avatar object-${type}">${avatar}</span><div><strong>${safeName}</strong><small>${typeLabels[type]} · ${currentScope.title}</small></div>`;
  }

  function createOrUpdateRow() {
    const permissions = getPermissions();
    const security = securityLevel.value;
    const statusLabel = getApprovalReasons().length ? "待审批" : "生效中";
    const statusClass = getApprovalReasons().length ? "tag-warning" : "tag-success";
    const row = editingRow || document.createElement("tr");
    row.dataset.grantType = selectedObject.type;
    row.dataset.grantName = selectedObject.name;
    row.innerHTML = `
      <td><div class="object-cell">${objectMarkup(selectedObject.type, selectedObject.name)}</div></td>
      <td><span class="tag">${typeLabels[selectedObject.type]}</span></td>
      <td><div class="permission-token-list">${permissions.map(permission => `<span class="permission-token">${permission}</span>`).join("")}</div></td>
      <td><span class="tag ${security === "公开" ? "" : "tag-warning"}">${security}</span></td>
      <td><span class="inherit-label">${inheritanceMode.value}</span></td>
      <td>${validUntil.value}</td>
      <td><span class="tag ${statusClass}">${statusLabel}</span></td>
      <td><div class="grant-row-actions"><button class="row-action" type="button" aria-label="编辑${selectedObject.name}授权" data-edit-grant><svg aria-hidden="true"><use href="#icon-edit"></use></svg></button><button class="row-action" type="button" aria-label="申请收回${selectedObject.name}授权" data-revoke-grant><svg aria-hidden="true"><use href="#icon-more"></use></svg></button></div></td>
    `;
    if (!editingRow) grantTableBody.prepend(row);
    filterGrantRows();
  }

  objectTypeButtons.forEach(button => {
    button.addEventListener("click", () => {
      clearObject();
      setObjectType(button.dataset.grantObjectType);
    });
  });
  objectSearch.addEventListener("input", filterObjectOptions);
  objectOptions.forEach(option => {
    option.addEventListener("click", () => selectObject(option));
  });
  drawer.querySelector("[data-clear-grant-object]").addEventListener("click", () => {
    clearObject();
    objectSearch.focus();
  });

  nextButton.addEventListener("click", () => {
    if (validateCurrentStep()) setStep(currentStep + 1);
  });
  backButton.addEventListener("click", () => setStep(currentStep - 1));

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!validateCurrentStep() || submitting) return;
    submitting = true;
    submitButton.disabled = true;
    const approval = getApprovalReasons().length > 0;
    submitButton.classList.add("is-loading");
    submitButton.textContent = approval ? "提交审批中" : "授权生效中";
    window.setTimeout(() => {
      createOrUpdateRow();
      submitting = false;
      drawer.classList.remove("is-open");
      drawer.setAttribute("aria-hidden", "true");
      document.body.classList.remove("grant-drawer-open");
      notify(approval
        ? `已提交「${selectedObject.name}」的授权审批，审批通过后自动生效`
        : `已为「${selectedObject.name}」新增授权并记录审计日志`
      );
      if (drawerTrigger?.focus) drawerTrigger.focus();
    }, 650);
  });

  drawer.querySelectorAll("[data-close-grant]").forEach(button => {
    button.addEventListener("click", closeDrawer);
  });
  document.querySelectorAll("[data-open-grant]").forEach(button => {
    button.addEventListener("click", () => openDrawer());
  });

  grantTableBody.addEventListener("click", event => {
    const editButton = event.target.closest("[data-edit-grant]");
    if (editButton) {
      openDrawer(editButton.closest("tr"));
      return;
    }
    const revokeButton = event.target.closest("[data-revoke-grant]");
    if (revokeButton) {
      const row = revokeButton.closest("tr");
      notify(`已提交「${row.dataset.grantName}」的收权申请，审批通过后即时收回权限`);
    }
  });

  drawer.addEventListener("keydown", event => {
    if (event.key !== "Tab") return;
    const focusable = [...drawer.querySelectorAll(".grant-drawer-panel button:not([disabled]), .grant-drawer-panel input:not([disabled]), .grant-drawer-panel select:not([disabled])")]
      .filter(element => !element.hidden && element.getClientRects().length > 0);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && drawer.classList.contains("is-open")) closeDrawer();
  });

  activateTab("allocation");
  setStep(1);
  filterGrantRows();
})();
