// MyAnimeAlert Cloud Auth & Two-Way Sync (Supabase)
const SUPABASE_URL = "https://nwkikdsuuirkyhipkwsh.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Zl66OJmA9Rv3z4bqr_t2Gw_EkLmZChT";
const LAST_SYNCED_USER_KEY = "simulalert_last_synced_user_id";

window.MyAnimeAlertSync = (() => {
  let sb = null;
  let currentUser = null;
  let currentUsername = "";
  let syncDebounceTimer = null;
  let isApplyingRemote = false;
  let isPasswordRecoveryActive = false;

  function isConfigured() {
    return Boolean(
      window.supabase &&
      SUPABASE_URL.startsWith("https://") &&
      SUPABASE_ANON_KEY &&
      !SUPABASE_ANON_KEY.includes("YOUR_SUPABASE")
    );
  }

  function setStatusText(text, type = "") {
    const el = document.getElementById("auth-status-msg");
    if (!el) return;
    el.textContent = text;
    el.classList.remove("status-ok", "status-err");
    if (type) el.classList.add(type);
  }

  function updateNavbarAccountUI() {
    const btn = document.getElementById("account-btn");
    const label = document.getElementById("account-btn-label");
    if (!btn || !label) return;

    if (currentUser) {
      const display = currentUsername || (currentUser.email ? currentUser.email.split("@")[0] : "Account");
      label.textContent = display;
      btn.classList.add("signed-in");
      btn.title = `Synced as ${currentUser.email}`;
    } else {
      label.textContent = "Sign In";
      btn.classList.remove("signed-in");
      btn.title = "Sign in to sync wishlist & progress";
    }
  }

  function renderAccountView() {
    const loggedOutView = document.getElementById("auth-logged-out-view");
    const recoveryView = document.getElementById("auth-recovery-view");
    const loggedInView = document.getElementById("auth-logged-in-view");
    const emailDisplay = document.getElementById("account-email-display");
    const userDisplay = document.getElementById("account-username-display");
    if (!loggedOutView || !loggedInView) return;

    if (isPasswordRecoveryActive && currentUser) {
      loggedOutView.classList.add("hidden");
      if (recoveryView) recoveryView.classList.remove("hidden");
      loggedInView.classList.add("hidden");
      return;
    }

    if (recoveryView) recoveryView.classList.add("hidden");

    if (currentUser) {
      loggedOutView.classList.add("hidden");
      loggedInView.classList.remove("hidden");
      if (emailDisplay) emailDisplay.textContent = currentUser.email || "";
      if (userDisplay) {
        userDisplay.textContent = currentUsername || (currentUser.email ? currentUser.email.split("@")[0] : "User");
      }
    } else {
      loggedOutView.classList.remove("hidden");
      loggedInView.classList.add("hidden");
    }
  }

  function switchAuthMode(mode) {
    isPasswordRecoveryActive = false;
    document.querySelectorAll(".auth-tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.authMode === mode);
    });
    const usernameRow = document.getElementById("auth-username-row");
    const emailRow = document.getElementById("auth-email-row");
    const passwordRow = document.getElementById("auth-password-row");
    const submitBtn = document.getElementById("auth-submit-btn");

    if (usernameRow) usernameRow.classList.toggle("hidden", mode !== "signup");
    if (emailRow) emailRow.classList.remove("hidden");
    if (passwordRow) passwordRow.classList.toggle("hidden", mode === "reset");

    const usernameInput = document.getElementById("auth-username");
    const emailInput = document.getElementById("auth-email");
    const passwordInput = document.getElementById("auth-password");
    if (usernameInput) usernameInput.required = mode === "signup";
    if (emailInput) emailInput.required = true;
    if (passwordInput) passwordInput.required = mode !== "reset";

    if (submitBtn) {
      if (mode === "signup") submitBtn.textContent = "Create Account & Sync";
      else if (mode === "reset") submitBtn.textContent = "Send Reset Link";
      else submitBtn.textContent = "Sign In";
    }
    setStatusText("");
    renderAccountView();
  }

  function openAuthModal(defaultMode = "signin") {
    const modal = document.getElementById("auth-modal");
    if (!modal) return;
    if (!isPasswordRecoveryActive) {
      switchAuthMode(defaultMode);
    }
    renderAccountView();
    if (!isConfigured()) {
      setStatusText("Add your Supabase URL & Anon Key in sync.js to enable cloud sync.", "status-err");
    }
    modal.classList.remove("hidden");
  }

  async function closeAuthModal() {
    const wasRecovery = isPasswordRecoveryActive;
    isPasswordRecoveryActive = false;
    const newPassEl = document.getElementById("auth-new-password");
    const confirmPassEl = document.getElementById("auth-confirm-password");
    if (newPassEl) newPassEl.value = "";
    if (confirmPassEl) confirmPassEl.value = "";
    document.getElementById("auth-modal")?.classList.add("hidden");
    setStatusText("");

    if (wasRecovery && sb) {
      try {
        await sb.auth.signOut();
      } catch (_) {}
      currentUser = null;
      currentUsername = "";
      if (typeof window.setSignedInThemePerks === "function") {
        window.setSignedInThemePerks(false);
      }
      updateNavbarAccountUI();
    }

    renderAccountView();
  }

  function getLocalSnapshot() {
    return {
      saved_items: JSON.parse(localStorage.getItem("simulalert_saved_items") || "{}"),
      progress: JSON.parse(localStorage.getItem("simulalert_progress") || "{}"),
      prefs: {
        lang: localStorage.getItem("simulalert_lang") || "en",
        theme: localStorage.getItem("simulalert_theme") || "dark",
        gridMode: localStorage.getItem("simulalert_grid_layout_mode") || "auto",
        animeTheme: localStorage.getItem("simulalert_anime_theme") || "frieren",
        wallpaperEnabled: JSON.parse(localStorage.getItem("simulalert_wallpaper_enabled") ?? "true"),
        wallpaperDim: localStorage.getItem("simulalert_wallpaper_dim") || "medium",
        customWallpaperUrl: localStorage.getItem("simulalert_custom_wallpaper") || ""
      }
    };
  }

  function clearStaleLocalUserStateIfNeeded(userId) {
    const previousUserId = localStorage.getItem(LAST_SYNCED_USER_KEY);
    if (previousUserId && previousUserId !== userId) {
      localStorage.removeItem("simulalert_saved_items");
      localStorage.removeItem("simulalert_progress");
      localStorage.removeItem("simulalert_custom_wallpaper");
    }
    localStorage.setItem(LAST_SYNCED_USER_KEY, userId);
  }

  async function pullAndMergeCloudData() {
    if (!sb || !currentUser || (typeof navigator !== "undefined" && !navigator.onLine)) return;

    try {
      clearStaleLocalUserStateIfNeeded(currentUser.id);

      const { data, error } = await sb
        .from("user_sync")
        .select("username, saved_items, progress, prefs")
        .eq("user_id", currentUser.id)
        .maybeSingle();

      if (error) {
        console.warn("MyAnimeAlert sync pull error:", error.message);
        return;
      }

      const local = getLocalSnapshot();

      if (!data) {
        const fallbackUser =
          currentUsername ||
          currentUser.user_metadata?.username ||
          (currentUser.email ? currentUser.email.split("@")[0] : `user_${currentUser.id.slice(0, 6)}`);
        currentUsername = fallbackUser;
        await pushNow(true);
        updateNavbarAccountUI();
        renderAccountView();
        return;
      }

      currentUsername = data.username || currentUsername;
      isApplyingRemote = true;
      try {
        const mergedSaved = { ...(data.saved_items || {}), ...local.saved_items };
        const mergedProgress = { ...(data.progress || {}) };
        Object.entries(local.progress || {}).forEach(([id, count]) => {
          const remoteVal = Number(mergedProgress[id] || 0);
          const localVal = Number(count || 0);
          if (localVal > remoteVal) mergedProgress[id] = localVal;
        });

        const mergedPrefs = {
          ...local.prefs,
          ...(data.prefs || {})
        };

        localStorage.setItem("simulalert_saved_items", JSON.stringify(mergedSaved));
        localStorage.setItem("simulalert_progress", JSON.stringify(mergedProgress));
        if (mergedPrefs.lang) localStorage.setItem("simulalert_lang", mergedPrefs.lang);
        if (mergedPrefs.theme) localStorage.setItem("simulalert_theme", mergedPrefs.theme);
        if (mergedPrefs.gridMode) localStorage.setItem("simulalert_grid_layout_mode", mergedPrefs.gridMode);
        if (mergedPrefs.animeTheme) localStorage.setItem("simulalert_anime_theme", mergedPrefs.animeTheme);
        if (typeof mergedPrefs.wallpaperEnabled === "boolean") {
          localStorage.setItem("simulalert_wallpaper_enabled", JSON.stringify(mergedPrefs.wallpaperEnabled));
        }
        if (mergedPrefs.wallpaperDim) localStorage.setItem("simulalert_wallpaper_dim", mergedPrefs.wallpaperDim);
        if (typeof mergedPrefs.customWallpaperUrl === "string") {
          localStorage.setItem("simulalert_custom_wallpaper", mergedPrefs.customWallpaperUrl);
        }

        if (typeof window.applySyncedStateFromCloud === "function") {
          window.applySyncedStateFromCloud({
            savedItems: mergedSaved,
            progressData: mergedProgress,
            prefs: mergedPrefs
          });
        }
      } finally {
        isApplyingRemote = false;
      }

      updateNavbarAccountUI();
      renderAccountView();
      await pushNow(true);
    } catch (err) {
      console.warn("MyAnimeAlert sync pull failed:", err?.message || err);
    }
  }

  async function pushNow(force = false) {
    if (isApplyingRemote && !force) return;
    if (!sb || !currentUser || (typeof navigator !== "undefined" && !navigator.onLine)) return;

    try {
      const snap = getLocalSnapshot();
      const fallbackUser =
        currentUsername ||
        currentUser.user_metadata?.username ||
        (currentUser.email ? currentUser.email.split("@")[0] : `user_${currentUser.id.slice(0, 6)}`);

      const { error } = await sb.from("user_sync").upsert(
        {
          user_id: currentUser.id,
          username: fallbackUser,
          saved_items: snap.saved_items,
          progress: snap.progress,
          prefs: snap.prefs,
          updated_at: new Date().toISOString()
        },
        { onConflict: "user_id" }
      );

      if (error) {
        console.warn("MyAnimeAlert sync push error:", error.message);
      }
    } catch (err) {
      console.warn("MyAnimeAlert sync push failed:", err?.message || err);
    }
  }

  function schedulePush() {
    if (isApplyingRemote || !sb || !currentUser) return;
    clearTimeout(syncDebounceTimer);
    syncDebounceTimer = setTimeout(() => {
      pushNow(false);
    }, 800);
  }

  async function handleRecoverySubmit(e) {
    e.preventDefault();
    if (!sb || !currentUser) {
      setStatusText("Recovery session expired. Request a new reset link.", "status-err");
      return;
    }

    const newPassword = document.getElementById("auth-new-password")?.value || "";
    const confirmPassword = document.getElementById("auth-confirm-password")?.value || "";
    const submitBtn = document.getElementById("auth-recovery-submit-btn");

    if (newPassword.length < 6) {
      setStatusText("Password must be at least 6 characters.", "status-err");
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatusText("Passwords do not match.", "status-err");
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    setStatusText("Updating password...");

    try {
      const { error } = await sb.auth.updateUser({ password: newPassword });
      if (error) throw error;

      isPasswordRecoveryActive = false;
      if (window.location.hash && window.location.hash.includes("type=recovery")) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }

      if (typeof window.setSignedInThemePerks === "function") {
        window.setSignedInThemePerks(true);
      }
      await pullAndMergeCloudData();
      updateNavbarAccountUI();
      renderAccountView();
      setStatusText("Password updated! Your account is ready.", "status-ok");
      setTimeout(closeAuthModal, 900);
    } catch (err) {
      setStatusText(err.message || "Could not update password.", "status-err");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    if (!isConfigured()) {
      setStatusText("Supabase is not configured yet in sync.js.", "status-err");
      return;
    }

    const activeBtn = document.querySelector(".auth-tab-btn.active");
    const mode = activeBtn ? activeBtn.dataset.authMode : "signin";
    const email = (document.getElementById("auth-email")?.value || "").trim();
    const password = document.getElementById("auth-password")?.value || "";
    const username = (document.getElementById("auth-username")?.value || "").trim();
    const submitBtn = document.getElementById("auth-submit-btn");

    if (!email) return;
    if (submitBtn) submitBtn.disabled = true;
    setStatusText("Working...");

    try {
      if (mode === "reset") {
        const { error } = await sb.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin
        });
        if (error) throw error;
        setStatusText("Password reset link sent! Check your email inbox.", "status-ok");
      } else if (mode === "signup") {
        if (username.length < 3) {
          throw new Error("Display username must be at least 3 characters.");
        }
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: { data: { username } }
        });
        if (error) throw error;
        currentUsername = username;

        if (data.session) {
          currentUser = data.user;
          if (typeof window.setSignedInThemePerks === "function") {
            window.setSignedInThemePerks(true);
          }
          await pullAndMergeCloudData();
          setStatusText("Account created and synced!", "status-ok");
          setTimeout(closeAuthModal, 700);
        } else {
          setStatusText("Check your email to confirm your account, then sign in!", "status-ok");
        }
      } else {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        currentUser = data.user;
        if (typeof window.setSignedInThemePerks === "function") {
          window.setSignedInThemePerks(true);
        }
        await pullAndMergeCloudData();
        setStatusText("Signed in & synced!", "status-ok");
        setTimeout(closeAuthModal, 600);
      }
    } catch (err) {
      setStatusText(err.message || "Authentication failed.", "status-err");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function handleSignOut() {
    if (!sb) return;
    try {
      await sb.auth.signOut();
    } catch (err) {
      console.warn("MyAnimeAlert sign-out warning:", err?.message || err);
    }
    currentUser = null;
    currentUsername = "";
    isPasswordRecoveryActive = false;
    if (typeof window.setSignedInThemePerks === "function") {
      window.setSignedInThemePerks(false);
    }
    updateNavbarAccountUI();
    renderAccountView();
    setStatusText("Signed out. Local data remains saved on this device.");
  }

  async function init() {
    document.getElementById("account-btn")?.addEventListener("click", () => openAuthModal("signin"));
    document.getElementById("auth-modal-close")?.addEventListener("click", closeAuthModal);
    document.getElementById("auth-modal-backdrop")?.addEventListener("click", closeAuthModal);
    document.getElementById("auth-form")?.addEventListener("submit", handleAuthSubmit);
    document.getElementById("auth-recovery-form")?.addEventListener("submit", handleRecoverySubmit);
    document.getElementById("auth-signout-btn")?.addEventListener("click", handleSignOut);
    document.getElementById("auth-sync-now-btn")?.addEventListener("click", async () => {
      setStatusText("Syncing...");
      await pushNow(true);
      await pullAndMergeCloudData();
      setStatusText("All data synced with cloud!", "status-ok");
    });

    document.querySelectorAll(".auth-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchAuthMode(btn.dataset.authMode));
    });

    if (!isConfigured()) {
      updateNavbarAccountUI();
      return;
    }

    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    const hashHasRecovery = typeof window !== "undefined" && window.location.hash.includes("type=recovery");

    const { data } = await sb.auth.getSession();
    if (data?.session?.user) {
      currentUser = data.session.user;
      if (hashHasRecovery) {
        isPasswordRecoveryActive = true;
      }
      if (typeof window.setSignedInThemePerks === "function") {
        window.setSignedInThemePerks(true);
      }
      updateNavbarAccountUI();
      renderAccountView();
      if (isPasswordRecoveryActive) {
        document.getElementById("auth-modal")?.classList.remove("hidden");
        setStatusText("Enter your new password below.");
      } else {
        await pullAndMergeCloudData();
      }
    } else {
      if (typeof window.setSignedInThemePerks === "function") {
        window.setSignedInThemePerks(false);
      }
      updateNavbarAccountUI();
    }

    sb.auth.onAuthStateChange(async (event, session) => {
      currentUser = session?.user || null;
      if (!currentUser) {
        currentUsername = "";
        isPasswordRecoveryActive = false;
        if (typeof window.setSignedInThemePerks === "function") {
          window.setSignedInThemePerks(false);
        }
      }

      if (event === "PASSWORD_RECOVERY" && currentUser) {
        isPasswordRecoveryActive = true;
        updateNavbarAccountUI();
        renderAccountView();
        document.getElementById("auth-modal")?.classList.remove("hidden");
        setStatusText("Enter your new password below.");
        return;
      }

      updateNavbarAccountUI();
      renderAccountView();
      if (event === "SIGNED_IN" && currentUser && !isPasswordRecoveryActive) {
        if (typeof window.setSignedInThemePerks === "function") {
          window.setSignedInThemePerks(true);
        }
        await pullAndMergeCloudData();
      }
    });

    window.addEventListener("online", () => {
      if (currentUser && !isPasswordRecoveryActive) pullAndMergeCloudData();
    });
  }

  return {
    init,
    pushNow,
    schedulePush,
    openAuthModal
  };
})();
