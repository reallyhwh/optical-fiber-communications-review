(() => {
  "use strict";

  const PROGRESS_PREFIX = "fiber-review:progress:";
  const USER_PROGRESS_PREFIX = (userId) => PROGRESS_PREFIX + "user:" + userId + ":";
  const LEGACY_MIGRATED_OWNER = "fiber-review:legacy-migrated-owner";
  const THEME_KEY = "fiber-review:theme";
  const root = document.documentElement;
  const appScriptUrl = document.currentScript ? document.currentScript.src : "";
  let supabaseClient = null;
  let cloudConfigured = false;
  let cloudError = "";
  let currentUser = null;
  let currentUserId = null;
  let syncStatusText = "尚未登录";
  let authMode = "login";

  try {
    if (localStorage.getItem(THEME_KEY) === "dark") root.dataset.theme = "dark";
  } catch (error) {}

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = Array.from(document.scripts).find((item) => item.src === src);
      if (existing && existing.dataset.loaded === "true") {
        resolve();
        return;
      }
      const script = existing || document.createElement("script");
      if (!existing) {
        script.src = src;
        script.async = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", () => {
        script.dataset.loaded = "true";
        resolve();
      }, { once: true });
      script.addEventListener("error", reject, { once: true });
    });
  }

  const chapterMenu = document.querySelector(".nav-menu");
  if (chapterMenu && !document.querySelector(".type-menu")) {
    const cssHref = document.querySelector('link[rel="stylesheet"]')?.getAttribute("href") || "";
    const base = cssHref.startsWith("../") ? "../" : "";
    const menu = document.createElement("details");
    menu.className = "nav-menu type-menu";
    menu.innerHTML = '<summary>题型复习</summary><div class="nav-dropdown"><a href="' + base + 'question-types.html#fill">填空题</a><a href="' + base + 'question-types.html#short">简答题</a><a href="' + base + 'question-types.html#calculation">指定大题</a></div>';
    chapterMenu.after(menu);
  }

  const typeMenu = document.querySelector(".type-menu");
  if (typeMenu && !document.querySelector(".homework-nav-link")) {
    const cssHref = document.querySelector('link[rel="stylesheet"]')?.getAttribute("href") || "";
    const base = cssHref.startsWith("../") ? "../" : "";
    const link = document.createElement("a");
    link.className = "homework-nav-link";
    link.href = base + "homework.html";
    link.textContent = "作业题库";
    typeMenu.after(link);
  }

  const homeworkNavLink = document.querySelector(".homework-nav-link");
  if (homeworkNavLink && !document.querySelector(".study-plan-nav-link")) {
    const cssHref = document.querySelector('link[rel="stylesheet"]')?.getAttribute("href") || "";
    const base = cssHref.startsWith("../") ? "../" : "";
    const link = document.createElement("a");
    link.className = "study-plan-nav-link";
    link.href = base + "review/7-day-plan.html";
    link.textContent = "7天计划";
    homeworkNavLink.after(link);
  }

  const themeToggle = document.querySelector("[data-theme-toggle]");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const value = root.dataset.theme === "dark" ? "light" : "dark";
      if (value === "dark") root.dataset.theme = "dark";
      else delete root.dataset.theme;
      try { localStorage.setItem(THEME_KEY, value); } catch (error) {}
    });
  }

  const nav = document.querySelector(".nav-inner");
  let accountTrigger = null;
  if (nav) {
    accountTrigger = document.createElement("button");
    accountTrigger.type = "button";
    accountTrigger.className = "account-trigger";
    accountTrigger.textContent = "账号 / 进度";
    const themeButton = nav.querySelector("[data-theme-toggle]");
    nav.insertBefore(accountTrigger, themeButton || null);
  }

  const authDialog = document.createElement("dialog");
  authDialog.className = "auth-dialog";
  authDialog.innerHTML =
    '<div class="auth-dialog-head"><div><div class="eyebrow">PERSONAL LEARNING</div><h2 data-auth-title>学习账号</h2></div><button class="auth-close" type="button" data-auth-close aria-label="关闭">×</button></div>' +
    '<p class="auth-hint" data-auth-hint>登录后，学习进度会自动同步到你的账号。</p>' +
    '<div class="auth-config-note" data-config-note hidden></div>' +
    '<form class="auth-form" data-auth-form>' +
      '<label>邮箱地址<input type="email" data-auth-email autocomplete="email" placeholder="name@example.com" required></label>' +
      '<label>密码<input type="password" data-auth-password autocomplete="current-password" minlength="6" placeholder="至少 6 位" required></label>' +
      '<button class="auth-submit" type="submit" data-auth-submit>登录</button>' +
      '<button class="auth-switch" type="button" data-auth-resend hidden>重新发送验证邮件</button>' +
      '<button class="auth-switch" type="button" data-auth-switch>没有账号？注册</button>' +
      '<p class="auth-message" data-auth-message role="status" aria-live="polite"></p>' +
    '</form>' +
    '<div class="auth-signed-in" data-auth-signed-in hidden>' +
      '<p class="auth-user-email" data-auth-user-email></p>' +
      '<p class="auth-sync-status" data-sync-status>正在同步…</p>' +
      '<button class="auth-signout" type="button" data-auth-signout>退出登录</button>' +
    '</div>' +
    '<p class="auth-footnote">个人学习记录只对当前账号开放。请勿将密码分享给他人。</p>';
  document.body.appendChild(authDialog);

  const authTitle = authDialog.querySelector("[data-auth-title]");
  const authHint = authDialog.querySelector("[data-auth-hint]");
  const authForm = authDialog.querySelector("[data-auth-form]");
  const authEmail = authDialog.querySelector("[data-auth-email]");
  const authPassword = authDialog.querySelector("[data-auth-password]");
  const authSubmit = authDialog.querySelector("[data-auth-submit]");
  const authSwitch = authDialog.querySelector("[data-auth-switch]");
  const authResend = authDialog.querySelector("[data-auth-resend]");
  const authMessage = authDialog.querySelector("[data-auth-message]");
  const configNote = authDialog.querySelector("[data-config-note]");
  const signedInPanel = authDialog.querySelector("[data-auth-signed-in]");
  const signedInEmail = authDialog.querySelector("[data-auth-user-email]");
  const syncStatus = authDialog.querySelector("[data-sync-status]");

  function setSyncStatus(message) {
    syncStatusText = message;
    if (syncStatus) syncStatus.textContent = message;
  }

  function setAuthMessage(message, isError) {
    if (!authMessage) return;
    authMessage.textContent = message || "";
    authMessage.classList.toggle("is-error", Boolean(isError));
  }

  function updateAccountTrigger() {
    if (!accountTrigger) return;
    if (currentUser) {
      accountTrigger.textContent = currentUser.email || "已登录";
      accountTrigger.title = currentUser.email || "个人账号";
    } else if (cloudConfigured) {
      accountTrigger.textContent = "登录 / 注册";
      accountTrigger.title = "登录后同步个人学习进度";
    } else if (cloudError) {
      accountTrigger.textContent = "云端连接异常";
      accountTrigger.title = cloudError;
    } else {
      accountTrigger.textContent = "账号 / 进度";
      accountTrigger.title = "当前使用本地进度";
    }
  }

  function renderAuthDialog() {
    const hasUser = Boolean(currentUser);
    const hasCloud = Boolean(cloudConfigured);
    authTitle.textContent = hasUser ? "个人学习账号" : (hasCloud ? (authMode === "login" ? "登录学习账号" : "注册学习账号") : "云端同步尚未配置");
    authHint.textContent = hasUser
      ? "当前账号的学习进度会自动保存到云端，并可在其他设备继续学习。"
      : (hasCloud ? "使用邮箱和密码登录。首次使用请先注册账号。" : "当前网站暂时使用本机保存。完成 Supabase 配置后，其他用户即可注册独立账号。");
    configNote.hidden = hasCloud;
    authForm.hidden = hasUser || !hasCloud;
    authResend.hidden = !hasCloud || hasUser || authMode !== "signup";
    signedInPanel.hidden = !hasUser;
    if (!hasCloud) {
      configNote.textContent = cloudError || "管理员尚未填写 Supabase 项目地址和 Publishable Key。网站内容仍可正常浏览；云端账号功能配置完成后启用。";
    }
    if (hasUser) {
      signedInEmail.textContent = currentUser.email || "已登录";
      syncStatus.textContent = syncStatusText;
    } else if (hasCloud) {
      authSubmit.textContent = authMode === "login" ? "登录" : "创建账号";
      authSwitch.textContent = authMode === "login" ? "没有账号？注册" : "已有账号？返回登录";
      authPassword.autocomplete = authMode === "login" ? "current-password" : "new-password";
    }
    updateAccountTrigger();
  }

  if (accountTrigger) {
    accountTrigger.addEventListener("click", () => {
      renderAuthDialog();
      setAuthMessage("", false);
      authDialog.showModal();
    });
  }
  authDialog.querySelector("[data-auth-close]").addEventListener("click", () => authDialog.close());
  authDialog.addEventListener("click", (event) => {
    if (event.target === authDialog) authDialog.close();
  });
  authSwitch.addEventListener("click", () => {
    authMode = authMode === "login" ? "signup" : "login";
    setAuthMessage("", false);
    renderAuthDialog();
  });

  authResend.addEventListener("click", async () => {
    if (!supabaseClient) return;
    const email = authEmail.value.trim().toLowerCase();
    if (!email) {
      setAuthMessage("请先填写注册邮箱。", true);
      authEmail.focus();
      return;
    }
    authResend.disabled = true;
    setAuthMessage("正在重新发送验证邮件…", false);
    try {
      const result = await supabaseClient.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: new URL("../../", appScriptUrl).href }
      });
      if (result.error) {
        setAuthMessage("发送失败：" + result.error.message, true);
      } else {
        setAuthMessage("验证邮件已重新发送。请查收最新邮件，旧邮件链接不要再使用。", false);
      }
    } catch (error) {
      setAuthMessage("发送失败：" + (error && error.message ? error.message : "请稍后重试。"), true);
    } finally {
      authResend.disabled = false;
    }
  });

  function activeProgressPrefix() {
    if (cloudConfigured) return currentUser ? USER_PROGRESS_PREFIX(currentUser.id) : null;
    return PROGRESS_PREFIX;
  }

  function countProgress(prefix) {
    if (!prefix) return 0;
    let total = 0;
    try {
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (key && key.startsWith(prefix) && localStorage.getItem(key) === "1") total += 1;
      }
    } catch (error) {}
    return total;
  }

  function refreshProgress() {
    const prefix = activeProgressPrefix();
    document.querySelectorAll("[data-progress]").forEach((checkbox) => {
      if (!prefix) {
        checkbox.checked = false;
        checkbox.disabled = true;
        checkbox.title = "请先登录账号，再记录个人学习进度";
        return;
      }
      checkbox.disabled = false;
      checkbox.title = "";
      try { checkbox.checked = localStorage.getItem(prefix + checkbox.dataset.progress) === "1"; }
      catch (error) { checkbox.checked = false; }
    });

    const done = countProgress(prefix);
    document.querySelectorAll("[data-progress-done]").forEach((element) => { element.textContent = done; });
    const total = Number(document.body.dataset.progressTotal || 0);
    document.querySelectorAll("[data-progress-fill]").forEach((element) => {
      element.style.width = (total ? Math.min(100, done / total * 100) : 0) + "%";
    });
    document.querySelectorAll("[data-progress-percent]").forEach((element) => {
      element.textContent = (total ? Math.round(done / total * 100) : 0) + "%";
    });
    document.querySelectorAll("[data-chapter-progress]").forEach((element) => {
      const key = element.dataset.chapterProgress;
      const chapterTotal = Number(element.dataset.chapterTotal || 0);
      const chapterDone = countProgress(prefix ? prefix + key + "-" : null);
      const output = element.querySelector("[data-chapter-done]");
      if (output) output.textContent = chapterDone + "/" + chapterTotal + " 项";
    });
    document.querySelectorAll("[data-progress-help], .progress-overview .small.muted, .section-end > div:first-child > .small.muted").forEach((element) => {
      if (cloudConfigured && !currentUser) {
        element.textContent = "请先登录账号，再记录个人学习进度。";
      } else if (cloudConfigured && currentUser) {
        element.textContent = "已关联当前账号；勾选后自动同步到云端。";
      } else {
        element.textContent = "当前为本地预览模式；配置 Supabase 后可启用多用户云端同步。";
      }
    });
  }

  document.querySelectorAll("[data-progress]").forEach((checkbox) => {
    checkbox.addEventListener("change", async () => {
      const prefix = activeProgressPrefix();
      if (!prefix) {
        checkbox.checked = false;
        renderAuthDialog();
        authDialog.showModal();
        return;
      }
      const progressKey = checkbox.dataset.progress;
      const completed = checkbox.checked;
      try { localStorage.setItem(prefix + progressKey, completed ? "1" : "0"); } catch (error) {}
      refreshProgress();

      if (cloudConfigured && currentUser && supabaseClient) {
        setSyncStatus("正在同步…");
        const userId = currentUser.id;
        const result = await supabaseClient
          .from("learning_progress")
          .upsert({
            user_id: userId,
            progress_key: progressKey,
            completed: completed,
            updated_at: new Date().toISOString()
          }, { onConflict: "user_id,progress_key" });
        if (currentUserId !== userId) return;
        if (result.error) {
          setSyncStatus("同步失败：已暂存在本机，请检查网络后重试。");
        } else {
          setSyncStatus("已同步到云端");
        }
        if (authDialog.open) renderAuthDialog();
      }
    });
  });

  async function loadUserProgress(user) {
    if (!supabaseClient || !user) return;
    const userId = user.id;
    const prefix = USER_PROGRESS_PREFIX(userId);
    setSyncStatus("正在加载个人学习进度…");
    renderAuthDialog();

    const firstRead = await supabaseClient
      .from("learning_progress")
      .select("progress_key, completed")
      .eq("user_id", userId);
    if (currentUserId !== userId) return;
    if (firstRead.error) {
      setSyncStatus("读取失败：请检查数据库表和 RLS 设置。");
      refreshProgress();
      renderAuthDialog();
      return;
    }

    let legacyKeys = [];
    try {
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (key && key.startsWith(PROGRESS_PREFIX) && !key.startsWith(PROGRESS_PREFIX + "user:")) {
          legacyKeys.push(key);
        }
      }
    } catch (error) {}

    const migratedOwner = (() => {
      try { return localStorage.getItem(LEGACY_MIGRATED_OWNER); } catch (error) { return null; }
    })();
    const declinedKey = "fiber-review:legacy-migration-declined:" + userId;
    let migrationMessage = "";

    if (legacyKeys.length && !migratedOwner && !localStorage.getItem(declinedKey)) {
      const shouldMigrate = window.confirm(
        "发现当前浏览器保存了 " + legacyKeys.length + " 项旧学习进度。是否将它们迁移到账号 " +
        (user.email || "") + "？只有在确认这些旧进度属于你本人时，才选择确定。"
      );
      if (shouldMigrate) {
        const rows = legacyKeys.map((key) => ({
          user_id: userId,
          progress_key: key.slice(PROGRESS_PREFIX.length),
          completed: localStorage.getItem(key) === "1"
        }));
        const migration = await supabaseClient
          .from("learning_progress")
          .upsert(rows, { onConflict: "user_id,progress_key", ignoreDuplicates: true });
        if (currentUserId !== userId) return;
        if (migration.error) {
          migrationMessage = "旧进度迁移失败；原记录仍保留在本机。";
        } else {
          try {
            localStorage.setItem(LEGACY_MIGRATED_OWNER, userId);
            legacyKeys.forEach((key) => localStorage.removeItem(key));
          } catch (error) {}
          migrationMessage = "旧学习进度已迁移。";
        }
      } else {
        try { localStorage.setItem(declinedKey, "1"); } catch (error) {}
      }
    }

    const latest = await supabaseClient
      .from("learning_progress")
      .select("progress_key, completed")
      .eq("user_id", userId);
    if (currentUserId !== userId) return;
    if (latest.error) {
      setSyncStatus("读取失败：当前显示本机缓存。");
      refreshProgress();
      renderAuthDialog();
      return;
    }

    try {
      const cachedKeys = [];
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (key && key.startsWith(prefix)) cachedKeys.push(key);
      }
      cachedKeys.forEach((key) => localStorage.removeItem(key));
      (latest.data || []).forEach((row) => {
        localStorage.setItem(prefix + row.progress_key, row.completed ? "1" : "0");
      });
    } catch (error) {}

    refreshProgress();
    setSyncStatus((latest.data || []).length + " 项进度已同步" + (migrationMessage ? " · " + migrationMessage : ""));
    renderAuthDialog();
  }

  function applySession(session) {
    const nextUser = session && session.user ? session.user : null;
    const nextId = nextUser ? nextUser.id : null;
    const changed = nextId !== currentUserId;
    currentUser = nextUser;
    currentUserId = nextId;
    updateAccountTrigger();
    refreshProgress();
    if (changed && currentUser) {
      Promise.resolve().then(() => loadUserProgress(currentUser));
    } else if (changed) {
      setSyncStatus("尚未登录");
      renderAuthDialog();
    } else {
      renderAuthDialog();
    }
  }

  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!supabaseClient) return;
    const email = authEmail.value.trim().toLowerCase();
    const password = authPassword.value;
    authSubmit.disabled = true;
    setAuthMessage(authMode === "login" ? "正在登录…" : "正在创建账号…", false);
    const result = authMode === "login"
      ? await supabaseClient.auth.signInWithPassword({ email, password })
      : await supabaseClient.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: new URL("../../", appScriptUrl).href }
        });
    authSubmit.disabled = false;

    if (result.error) {
      setAuthMessage(result.error.message || "操作失败，请稍后重试。", true);
      return;
    }
    if (authMode === "signup" && result.data && !result.data.session) {
      setAuthMessage("注册请求已提交。请打开邮箱中的验证邮件，完成验证后再登录。", false);
      return;
    }
    setAuthMessage("登录成功，正在加载个人进度…", false);
    authDialog.close();
  });

  authDialog.querySelector("[data-auth-signout]").addEventListener("click", async () => {
    if (!supabaseClient) return;
    const result = await supabaseClient.auth.signOut();
    if (result.error) {
      setSyncStatus("退出失败：" + result.error.message);
      renderAuthDialog();
    } else {
      authDialog.close();
    }
  });

  async function initCloudSync() {
    try {
      if (!appScriptUrl) throw new Error("无法定位网站配置文件。");
      const configUrl = new URL("supabase-config.js", appScriptUrl).href;
      await loadScript(configUrl);
      const config = window.FIBER_SUPABASE_CONFIG || {};
      const projectUrl = (config.url || "").trim();
      const publicKey = (config.publishableKey || config.anonKey || "").trim();
      if (!projectUrl || !publicKey || projectUrl.includes("YOUR_") || publicKey.includes("YOUR_")) {
        cloudConfigured = false;
        refreshProgress();
        renderAuthDialog();
        return;
      }

      await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2");
      if (!window.supabase || typeof window.supabase.createClient !== "function") {
        throw new Error("Supabase JavaScript SDK 加载失败。");
      }
      supabaseClient = window.supabase.createClient(projectUrl, publicKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
      cloudConfigured = true;
      cloudError = "";
      supabaseClient.auth.onAuthStateChange((event, session) => {
        Promise.resolve().then(() => applySession(session));
      });
      const sessionResult = await supabaseClient.auth.getSession();
      if (sessionResult.error) throw sessionResult.error;
      applySession(sessionResult.data.session);
      updateAccountTrigger();
      refreshProgress();
    } catch (error) {
      cloudConfigured = false;
      cloudError = "云端初始化失败：" + (error && error.message ? error.message : "请检查配置和网络。");
      setSyncStatus(cloudError);
      refreshProgress();
      renderAuthDialog();
    }
  }

  refreshProgress();
  updateAccountTrigger();
  initCloudSync();
})();