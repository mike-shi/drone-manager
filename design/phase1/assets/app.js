/* Group Knowledge Hub prototype interactions. */

    (() => {
      const pageMeta = {
        home: "首页",
        directory: "知识目录",
        search: "统一检索",
        preview: "知识预览",
        organization: "身份与组织",
        permission: "权限中心"
      };
      const views = [...document.querySelectorAll("[data-page]")];
      const navItems = [...document.querySelectorAll("[data-page-link]")];
      const topbarTitle = document.getElementById("topbarTitle");
      const toast = document.getElementById("toast");
      const toastText = document.getElementById("toastText");
      const drawer = document.getElementById("prototypeNotes");
      let toastTimer;

      const safeStorage = {
        get(key) {
          try {
            return localStorage.getItem(key);
          } catch {
            return null;
          }
        },
        set(key, value) {
          try {
            localStorage.setItem(key, value);
          } catch {
            // The prototype remains functional when storage is unavailable.
          }
        }
      };

      function applyInitialTheme() {
        const savedTheme = safeStorage.get("kb-prototype-theme");
        const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
        const theme = savedTheme || (prefersDark ? "dark" : "light");
        document.documentElement.dataset.theme = theme;
      }

      function showToast(message) {
        toastText.textContent = message;
        toast.classList.add("is-visible");
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 3200);
      }

      function closeNav() {
        document.body.classList.remove("nav-open");
      }

      function activatePage(pageId, updateHistory = true) {
        const nextPage = pageMeta[pageId] ? pageId : "home";
        views.forEach(view => {
          const isActive = view.dataset.page === nextPage;
          view.classList.toggle("is-active", isActive);
          view.setAttribute("aria-hidden", String(!isActive));
        });
        navItems.forEach(item => {
          if (item.dataset.pageLink === nextPage) {
            item.setAttribute("aria-current", "page");
          } else {
            item.removeAttribute("aria-current");
          }
        });
        topbarTitle.textContent = pageMeta[nextPage];
        closeNav();
        if (updateHistory && window.location.hash !== `#${nextPage}`) {
          history.pushState({ page: nextPage }, "", `#${nextPage}`);
        }
        window.scrollTo({ top: 0, behavior: "auto" });
        document.getElementById("mainContent").focus({ preventScroll: true });
      }

      function navigateFromHash() {
        const pageId = window.location.hash.slice(1) || "home";
        activatePage(pageId, false);
      }

      function openSearch(query = "") {
        activatePage("search");
        const input = document.getElementById("searchPageInput");
        if (query) {
          input.value = query;
          document.getElementById("searchQueryLabel").textContent = query;
          document.getElementById("searchResultCount").textContent = "36";
          const empty = document.getElementById("searchEmpty");
          const list = document.getElementById("searchResultList");
          const isEmpty = /不存在|无结果|不可见/.test(query);
          empty.classList.toggle("is-visible", isEmpty);
          list.hidden = isEmpty;
        }
        window.setTimeout(() => input.focus(), 40);
      }

      function openPreview() {
        activatePage("preview");
      }

      function openNotes() {
        drawer.classList.add("is-open");
        drawer.setAttribute("aria-hidden", "false");
        drawer.querySelector(".drawer-panel [data-close-notes]").focus();
      }

      function closeNotes() {
        drawer.classList.remove("is-open");
        drawer.setAttribute("aria-hidden", "true");
        document.querySelector("[data-open-notes]").focus();
      }

      document.querySelectorAll("[data-page-link]").forEach(button => {
        button.addEventListener("click", () => activatePage(button.dataset.pageLink));
      });

      document.querySelectorAll("[data-open-search]").forEach(button => {
        button.addEventListener("click", () => openSearch(""));
      });

      document.querySelectorAll("[data-open-preview]").forEach(button => {
        button.addEventListener("click", openPreview);
      });

      document.querySelectorAll("[data-search-form]").forEach(form => {
        form.addEventListener("submit", event => {
          event.preventDefault();
          const input = form.querySelector("[data-search-input]");
          openSearch(input.value.trim() || "差旅费报销标准");
        });
      });

      document.querySelectorAll("[data-quick-query]").forEach(button => {
        button.addEventListener("click", () => openSearch(button.dataset.quickQuery));
      });

      document.querySelectorAll("[data-toast]").forEach(button => {
        button.addEventListener("click", () => showToast(button.dataset.toast));
      });

      document.querySelectorAll("[data-favorite]").forEach(button => {
        button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", () => {
          const selected = button.getAttribute("aria-pressed") === "true";
          button.setAttribute("aria-pressed", String(!selected));
          button.setAttribute("aria-label", selected ? "收藏" : "取消收藏");
          button.classList.toggle("is-active", !selected);
          button.style.color = selected ? "" : "var(--primary)";
          showToast(selected ? "已取消收藏" : "已加入我的收藏");
        });
      });

      drawer.addEventListener("keydown", event => {
        if (event.key !== "Tab") return;
        const focusable = [...drawer.querySelectorAll("button:not([disabled]), a[href], input, select, textarea")]
          .filter(element => element.getClientRects().length > 0);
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

      document.querySelectorAll("[data-tree-toggle]").forEach(button => {
        button.addEventListener("click", () => {
          const expanded = button.getAttribute("aria-expanded") === "true";
          const next = button.closest(".tree-branch")?.querySelector(".tree-children");
          button.setAttribute("aria-expanded", String(!expanded));
          if (next) next.hidden = expanded;
        });
      });

      document.querySelectorAll("[data-tree-node]").forEach(button => {
        button.addEventListener("click", () => {
          document.querySelectorAll("[data-tree-node]").forEach(node => node.classList.remove("is-active"));
          button.classList.add("is-active");
          document.getElementById("directoryTitle").textContent = button.dataset.title;
          document.getElementById("directoryCount").textContent = button.dataset.count;
          document.getElementById("directoryBreadcrumb").innerHTML =
            `<span>${button.dataset.crumb}</span>`;
        });
      });

      document.querySelectorAll("[data-directory-filter]").forEach(button => {
        button.addEventListener("click", () => {
          document.querySelectorAll("[data-directory-filter]").forEach(item => item.classList.remove("is-active"));
          button.classList.add("is-active");
          const filter = button.dataset.directoryFilter;
          document.querySelectorAll("#directoryList [data-kind]").forEach(row => {
            row.hidden = filter !== "全部" && row.dataset.kind !== filter;
          });
        });
      });

      document.querySelectorAll("[data-directory-jump]").forEach(button => {
        button.addEventListener("click", () => {
          activatePage("directory");
          const node = [...document.querySelectorAll("[data-tree-node]")]
            .find(item => item.dataset.title === button.dataset.directoryJump);
          if (node) node.click();
        });
      });

      document.querySelectorAll("[data-org-node]").forEach(button => {
        button.addEventListener("click", () => {
          document.querySelectorAll("[data-org-node]").forEach(node => node.classList.remove("is-active"));
          button.classList.add("is-active");
          document.getElementById("orgDetailTitle").textContent = button.dataset.orgTitle;
        });
      });

      document.querySelectorAll("[data-open-nav]").forEach(button => {
        button.addEventListener("click", () => document.body.classList.add("nav-open"));
      });
      document.querySelectorAll("[data-close-nav]").forEach(button => {
        button.addEventListener("click", closeNav);
      });

      document.querySelectorAll("[data-open-notes]").forEach(button => {
        button.addEventListener("click", openNotes);
      });
      document.querySelectorAll("[data-close-notes]").forEach(button => {
        button.addEventListener("click", closeNotes);
      });

      document.querySelector("[data-theme-toggle]").addEventListener("click", () => {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        safeStorage.set("kb-prototype-theme", next);
        showToast(next === "dark" ? "已切换为深色主题" : "已切换为浅色主题");
      });

      document.addEventListener("keydown", event => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
          event.preventDefault();
          openSearch("");
        }
        if (event.key === "Escape") {
          closeNav();
          if (drawer.classList.contains("is-open")) closeNotes();
        }
      });

      window.KBPrototype = {
        activatePage,
        openPreview,
        showToast
      };

      window.addEventListener("popstate", navigateFromHash);
      applyInitialTheme();
      navigateFromHash();
    })();
