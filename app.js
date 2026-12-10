// MyAnimeAlert — Seasonal Simulcast Tracker & Release Wishlist
const ANILIST_URL = "https://graphql.anilist.co";
const JIKAN_URL = "https://api.jikan.moe/v4";
const RSS2JSON_URL = "https://api.rss2json.com/v1/api.json?rss_url=";

const STORAGE_SAVED_ITEMS = "simulalert_saved_items";
const STORAGE_PROGRESS = "simulalert_progress";
const STORAGE_LANG = "simulalert_lang";
const STORAGE_THEME = "simulalert_theme";
const STORAGE_GRID_MODE = "simulalert_grid_layout_mode";
const STORAGE_ANIME_THEME = "simulalert_anime_theme";
const STORAGE_WALLPAPER_ENABLED = "simulalert_wallpaper_enabled";
const STORAGE_WALLPAPER_DIM = "simulalert_wallpaper_dim";
const STORAGE_CUSTOM_WALLPAPER = "simulalert_custom_wallpaper";

const PER_PAGE = 24;
const NEWS_PER_PAGE = 9;
const MAX_STORED_NEWS = 80;
const ANILIST_TTL_MS = 1000 * 60 * 30;
const TOP10_TTL_MS = 1000 * 60 * 60 * 6;
const NEWS_TTL_MS = 1000 * 60 * 20;

const ALLOWED_ANIME_THEMES = [
  "frieren",
  "black-clover",
  "fmab",
  "chainsaw-man",
  "aot",
  "dungeon-meshi",
  "demon-slayer",
  "jjk",
  "dandadan",
  "evangelion"
];

const ALLOWED_WALLPAPER_DIMS = ["light", "medium", "heavy"];
const ALLOWED_GRID_MODES = ["auto", "2", "3", "4", "5", "compact"];

const ANIME_THEME_PRESETS = {
  frieren: {
    label: "Frieren: Beyond Journey's End",
    wallpapers: [
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=80",
      "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1920&q=80"
    ]
  },
  "black-clover": {
    label: "Black Clover",
    wallpapers: [
      "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1920&q=80",
      "https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?auto=format&fit=crop&w=1920&q=80"
    ]
  },
  fmab: {
    label: "Fullmetal Alchemist: Brotherhood",
    wallpapers: [
      "https://images.unsplash.com/photo-1465101162946-4377e57745c3?auto=format&fit=crop&w=1920&q=80",
      "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1920&q=80"
    ]
  },
  "chainsaw-man": {
    label: "Chainsaw Man",
    wallpapers: [
      "https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=1920&q=80",
      "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1920&q=80"
    ]
  },
  aot: {
    label: "Attack on Titan",
    wallpapers: [
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1920&q=80",
      "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=80"
    ]
  },
  "dungeon-meshi": {
    label: "Delicious in Dungeon",
    wallpapers: [
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1920&q=80",
      "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1920&q=80"
    ]
  },
  "demon-slayer": {
    label: "Demon Slayer",
    wallpapers: [
      "https://images.unsplash.com/photo-1493246507139-91e8fad9978e?auto=format&fit=crop&w=1920&q=80",
      "https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=1920&q=80"
    ]
  },
  jjk: {
    label: "Jujutsu Kaisen",
    wallpapers: [
      "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1920&q=80",
      "https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?auto=format&fit=crop&w=1920&q=80"
    ]
  },
  dandadan: {
    label: "DAN DA DAN",
    wallpapers: [
      "https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?auto=format&fit=crop&w=1920&q=80",
      "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1920&q=80"
    ]
  },
  evangelion: {
    label: "Neon Genesis Evangelion",
    wallpapers: [
      "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1920&q=80",
      "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1920&q=80"
    ]
  }
};

const NEWS_FEEDS = [
  { source: "ANN", url: "https://www.animenewsnetwork.com/news/rss.xml" },
  { source: "Crunchyroll", url: "https://cr-news-api-service.prd.crunchyrollsvc.com/v1/en-US/rss" },
  { source: "MyAnimeList", url: "https://myanimelist.net/rss/news.xml" },
  { source: "Otaku News", url: "https://www.otakunews.com/rss/news.xml" }
];

const PLATFORM_URL_BUILDERS = {
  Crunchyroll: (q) => `https://www.crunchyroll.com/search?q=${encodeURIComponent(q)}`,
  Netflix: (q) => `https://www.netflix.com/search?q=${encodeURIComponent(q)}`,
  "Disney Plus": (q) => `https://www.disneyplus.com/search?q=${encodeURIComponent(q)}`,
  Amazon: (q) => `https://www.amazon.com/s?k=${encodeURIComponent(q + " anime")}&i=instant-video`,
  Max: (q) => `https://play.max.com/search?q=${encodeURIComponent(q)}`,
  Hulu: (q) => `https://www.hulu.com/search?q=${encodeURIComponent(q)}`,
  HIDIVE: (q) => `https://www.hidive.com/search?q=${encodeURIComponent(q)}`
};

const FALLBACK_POSTER =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="460" height="690" viewBox="0 0 460 690"><rect width="460" height="690" fill="#131a2a"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="22">No Poster</text></svg>'
  );

const TRANSLATIONS = {
  en: {
    offline_banner: "📡 You're offline — showing cached shows, posters & your saved wishlist.",
    reconnected_banner: "✅ Back online — syncing fresh anime releases & news...",
    tab_browse: "Browse",
    tab_wishlist: "Wishlist",
    tab_news: "News",
    hero_pill: "✨ Seasonal Simulcast Radar",
    hero_title: "Never miss a simulcast drop.",
    hero_desc: "Track currently airing & upcoming anime, see where they stream, and build your personal release wishlist.",
    btn_upcoming: "Upcoming",
    btn_airing: "Airing Now",
    search_placeholder: "Search anime titles...",
    filter_genre_all: "All Genres",
    sort_pop: "Sort: Most Popular",
    sort_date: "Sort: Earliest Premiere",
    filter_all: "All Platforms",
    wishlist_backup_hint: "Back up or restore your saved watchlist:",
    btn_export: "⬇ Export JSON",
    btn_import: "⬆ Import JSON",
    loading_msg: "Fetching seasonal simulcasts & posters...",
    btn_load_more: "Load More Anime",
    top_10_title: "🏆 Top 10 of All Time",
    top_10_sub: "Highest rated anime series & films",
    news_title: "Quick Simulcast Updates",
    news_desc: "Live anime announcements, trailers, and streaming license drops.",
    btn_refresh_news: "↻ Refresh Feed",
    news_all_sources: "All Sources",
    news_loading: "Fetching latest anime news...",
    btn_more_news: "Load More Articles",
    add_wishlist: "+ Wishlist",
    in_wishlist: "✓ In Wishlist",
    episodes_label: "Episodes",
    unknown: "TBA",
    no_synopsis: "No synopsis available yet.",
    add_cal: "📅 Add to Calendar",
    watch_trailer: "▶ Watch Trailer",
    read_more: "Read full article →",
    no_anime_match: "No anime matched your filters.",
    no_wishlist_items: "Your wishlist is empty. Add anime from Browse to track releases!",
    no_news_match: "No news articles found for this source right now."
  },
  es: {
    offline_banner: "📡 Sin conexión — mostrando series, pósters y tu lista guardada en caché.",
    reconnected_banner: "✅ Conexión restaurada — sincronizando estrenos y noticias...",
    tab_browse: "Explorar",
    tab_wishlist: "Lista",
    tab_news: "Noticias",
    hero_pill: "✨ Radar de Simulcast de Temporada",
    hero_title: "No te pierdas ningún estreno simulcast.",
    hero_desc: "Sigue los animes en emisión y próximos estrenos, mira dónde verlos y arma tu lista personal.",
    btn_upcoming: "Próximos",
    btn_airing: "En Emisión",
    search_placeholder: "Buscar títulos de anime...",
    filter_genre_all: "Todos los Géneros",
    sort_pop: "Orden: Más Populares",
    sort_date: "Orden: Estreno Más Próximo",
    filter_all: "Todas las Plataformas",
    wishlist_backup_hint: "Respalda o restaura tu lista guardada:",
    btn_export: "⬇ Exportar JSON",
    btn_import: "⬆ Importar JSON",
    loading_msg: "Cargando simulcasts de temporada y pósters...",
    btn_load_more: "Cargar Más Anime",
    top_10_title: "🏆 Top 10 de Todos los Tiempos",
    top_10_sub: "Series y películas de anime mejor valoradas",
    news_title: "Novedades Rápidas de Simulcast",
    news_desc: "Anuncios de anime, tráileres y licencias de streaming al día.",
    btn_refresh_news: "↻ Actualizar",
    news_all_sources: "Todas las Fuentes",
    news_loading: "Cargando noticias de anime...",
    btn_more_news: "Cargar Más Artículos",
    add_wishlist: "+ Lista",
    in_wishlist: "✓ En Lista",
    episodes_label: "Episodios",
    unknown: "Por confirmar",
    no_synopsis: "Sinopsis aún no disponible.",
    add_cal: "📅 Añadir al Calendario",
    watch_trailer: "▶ Ver Tráiler",
    read_more: "Leer artículo completo →",
    no_anime_match: "Ningún anime coincide con tus filtros.",
    no_wishlist_items: "Tu lista está vacía. ¡Agrega animes desde Explorar para seguir sus estrenos!",
    no_news_match: "No hay noticias disponibles para esta fuente en este momento."
  },
  ja: {
    offline_banner: "📡 オフラインです — キャッシュされた作品・ポスター・ウィッシュリストを表示中。",
    reconnected_banner: "✅ オンラインに復帰 — 最新アニメ情報とニュースを更新中...",
    tab_browse: "探す",
    tab_wishlist: "ウィッシュリスト",
    tab_news: "ニュース",
    hero_pill: "✨ シーズン同時配信レーダー",
    hero_title: "最新話・新作アニメを見逃さない。",
    hero_desc: "放送中・新作アニメの配信先をチェックして、マイリストでリリース日を管理しよう。",
    btn_upcoming: "放送予定",
    btn_airing: "放送中",
    search_placeholder: "アニメを検索...",
    filter_genre_all: "すべてのジャンル",
    sort_pop: "並び替え：人気順",
    sort_date: "並び替え：放送開始が早い順",
    filter_all: "すべての配信サービス",
    wishlist_backup_hint: "ウィッシュリストのバックアップ・復元：",
    btn_export: "⬇ JSON書き出し",
    btn_import: "⬆ JSON読み込み",
    loading_msg: "シーズンアニメとポスターを取得中...",
    btn_load_more: "もっと見る",
    top_10_title: "🏆 歴代トップ10",
    top_10_sub: "高評価アニメシリーズ・映画ランキング",
    news_title: "最新アニメ・配信ニュース",
    news_desc: "最新発表、PV、各プラットフォームの配信情報をチェック。",
    btn_refresh_news: "↻ 更新",
    news_all_sources: "すべての配信元",
    news_loading: "アニメニュースを取得中...",
    btn_more_news: "記事をもっと見る",
    add_wishlist: "+ リスト追加",
    in_wishlist: "✓ リスト登録済",
    episodes_label: "話数",
    unknown: "未定",
    no_synopsis: "あらすじは準備中です。",
    add_cal: "📅 カレンダーに追加",
    watch_trailer: "▶ PVを見る",
    read_more: "記事を読む →",
    no_anime_match: "条件に一致するアニメが見つかりませんでした。",
    no_wishlist_items: "ウィッシュリストは空です。「探す」からアニメを追加しましょう！",
    no_news_match: "現在この配信元のニュースはありません。"
  }
};

// State
let currentTab = "upcoming";
let currentStatus = "NOT_YET_RELEASED";
let currentPlatform = "ALL";
let currentGenre = "ALL";
let currentSort = "POPULARITY";
let searchQuery = "";

let pageByStatus = { NOT_YET_RELEASED: 1, RELEASING: 1 };
let hasNextByStatus = { NOT_YET_RELEASED: true, RELEASING: true };
let animeByStatus = { NOT_YET_RELEASED: [], RELEASING: [] };
let top10Anime = [];
let allGenres = new Set();

let newsArticles = [];
let newsSourceFilter = "ALL";
let newsVisibleCount = NEWS_PER_PAGE;
let isLoadingAnime = false;
let isLoadingNews = false;
let isRefreshingWishlist = false;
let isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
let isStandaloneApp = false;
let isSignedInForPerks = false;

let savedItems = loadSavedItems();
let progressData = loadProgressData();
let currentLang = loadLang();
let currentTheme = loadTheme();
let currentGridMode = loadGridMode();
let currentAnimeTheme = loadAnimeTheme();
let wallpaperEnabled = loadWallpaperEnabled();
let wallpaperDim = loadWallpaperDim();
let customWallpaperUrl = loadCustomWallpaper();

function t(key) {
  return TRANSLATIONS[currentLang]?.[key] || TRANSLATIONS.en[key] || key;
}

function loadSavedItems() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_SAVED_ITEMS) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

function saveSavedItems() {
  localStorage.setItem(STORAGE_SAVED_ITEMS, JSON.stringify(savedItems));
  updateWishlistCount();
  window.MyAnimeAlertSync?.schedulePush();
}

function loadProgressData() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_PROGRESS) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

function saveProgressData() {
  localStorage.setItem(STORAGE_PROGRESS, JSON.stringify(progressData));
  window.MyAnimeAlertSync?.schedulePush();
}

function loadLang() {
  const saved = localStorage.getItem(STORAGE_LANG);
  return TRANSLATIONS[saved] ? saved : "en";
}

function loadTheme() {
  const saved = localStorage.getItem(STORAGE_THEME);
  return saved === "light" || saved === "dark" ? saved : "dark";
}

function loadGridMode() {
  const saved = localStorage.getItem(STORAGE_GRID_MODE);
  return ALLOWED_GRID_MODES.includes(saved) ? saved : "auto";
}

function loadAnimeTheme() {
  const saved = localStorage.getItem(STORAGE_ANIME_THEME);
  return ALLOWED_ANIME_THEMES.includes(saved) ? saved : "frieren";
}

function loadWallpaperEnabled() {
  try {
    const raw = localStorage.getItem(STORAGE_WALLPAPER_ENABLED);
    return raw === null ? true : JSON.parse(raw);
  } catch {
    return true;
  }
}

function loadWallpaperDim() {
  const saved = localStorage.getItem(STORAGE_WALLPAPER_DIM);
  return ALLOWED_WALLPAPER_DIMS.includes(saved) ? saved : "medium";
}

function loadCustomWallpaper() {
  return (localStorage.getItem(STORAGE_CUSTOM_WALLPAPER) || "").trim();
}

function isSafeImageUrl(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("data:image/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function getActiveWallpaperUrl() {
  if (isSafeImageUrl(customWallpaperUrl)) return customWallpaperUrl;
  const preset = ANIME_THEME_PRESETS[currentAnimeTheme] || ANIME_THEME_PRESETS.frieren;
  return preset.wallpapers[0] || "";
}

function applyAnimeThemeAndWallpaper() {
  ALLOWED_ANIME_THEMES.forEach((slug) => {
    document.body.classList.remove(`anime-theme-${slug}`);
  });

  const themeSelect = document.getElementById("anime-theme-select");
  const wallToggleBtn = document.getElementById("wallpaper-toggle-btn");
  const wallDimSelect = document.getElementById("wallpaper-dim-select");
  const perksControls = document.getElementById("theme-perks-controls");

  if (!isSignedInForPerks) {
    document.body.classList.remove("theme-perks-unlocked");
    document.body.classList.add("wallpaper-off");
    document.body.style.setProperty("--wallpaper-image", "none");
    if (perksControls) perksControls.classList.add("hidden");
    return;
  }

  document.body.classList.add("theme-perks-unlocked");
  if (perksControls) perksControls.classList.remove("hidden");

  document.body.classList.add(`anime-theme-${currentAnimeTheme}`);
  document.body.setAttribute("data-wallpaper-dim", wallpaperDim);

  const activeWall = getActiveWallpaperUrl();
  if (wallpaperEnabled && isSafeImageUrl(activeWall)) {
    document.body.classList.remove("wallpaper-off");
    document.body.style.setProperty("--wallpaper-image", `url("${activeWall.replace(/"/g, "%22")}")`);
  } else {
    document.body.classList.add("wallpaper-off");
    document.body.style.setProperty("--wallpaper-image", "none");
  }

  if (themeSelect) themeSelect.value = currentAnimeTheme;
  if (wallDimSelect) wallDimSelect.value = wallpaperDim;
  if (wallToggleBtn) {
    wallToggleBtn.textContent = wallpaperEnabled ? "🖼️" : "🚫";
    wallToggleBtn.title = wallpaperEnabled
      ? "Wallpaper ON — Click to turn off (Account Perk)"
      : "Wallpaper OFF — Click to turn on (Account Perk)";
  }
}

window.setSignedInThemePerks = function (signedIn) {
  isSignedInForPerks = Boolean(signedIn);
  applyAnimeThemeAndWallpaper();
};

function applyTheme(theme) {
  currentTheme = theme === "light" ? "light" : "dark";
  localStorage.setItem(STORAGE_THEME, currentTheme);
  document.body.classList.toggle("light-mode", currentTheme === "light");
  const btn = document.getElementById("theme-toggle");
  if (btn) btn.textContent = currentTheme === "light" ? "🌙" : "☀️";
  window.MyAnimeAlertSync?.schedulePush();
}

function applyGridMode(mode) {
  currentGridMode = ALLOWED_GRID_MODES.includes(mode) ? mode : "auto";
  localStorage.setItem(STORAGE_GRID_MODE, currentGridMode);
  const grid = document.getElementById("anime-grid");
  if (grid) {
    if (currentGridMode === "auto") {
      grid.removeAttribute("data-cols");
    } else {
      grid.setAttribute("data-cols", currentGridMode);
    }
  }
  document.querySelectorAll(".grid-option-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.gridMode === currentGridMode);
  });
  const pickerBtn = document.getElementById("grid-picker-btn");
  if (pickerBtn) {
    pickerBtn.classList.toggle("has-custom-grid", currentGridMode !== "auto");
  }
  window.MyAnimeAlertSync?.schedulePush();
}

function ensureGridPickerControl() {
  const prefControls = document.querySelector(".pref-controls");
  if (!prefControls || document.getElementById("grid-picker-wrap")) return;

  const wrap = document.createElement("div");
  wrap.id = "grid-picker-wrap";
  wrap.className = "grid-picker-wrap";

  const btn = document.createElement("button");
  btn.id = "grid-picker-btn";
  btn.type = "button";
  btn.className = "icon-btn grid-icon-btn";
  btn.title = "Card Grid Layout";
  btn.setAttribute("aria-label", "Card Grid Layout");
  btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="1" y="1" width="3.5" height="3.5" rx="0.7"/><rect x="6.25" y="1" width="3.5" height="3.5" rx="0.7"/><rect x="11.5" y="1" width="3.5" height="3.5" rx="0.7"/><rect x="1" y="6.25" width="3.5" height="3.5" rx="0.7"/><rect x="6.25" y="6.25" width="3.5" height="3.5" rx="0.7"/><rect x="11.5" y="6.25" width="3.5" height="3.5" rx="0.7"/><rect x="1" y="11.5" width="3.5" height="3.5" rx="0.7"/><rect x="6.25" y="11.5" width="3.5" height="3.5" rx="0.7"/><rect x="11.5" y="11.5" width="3.5" height="3.5" rx="0.7"/></svg>`;

  const menu = document.createElement("div");
  menu.id = "grid-layout-menu";
  menu.className = "grid-layout-menu hidden";
  menu.setAttribute("role", "menu");

  const options = [
    { mode: "auto", label: "Auto (Responsive)" },
    { mode: "2", label: "2 Columns" },
    { mode: "3", label: "3 Columns" },
    { mode: "4", label: "4 Columns" },
    { mode: "5", label: "5 Columns" },
    { mode: "compact", label: "Compact Dense" }
  ];

  options.forEach((opt) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "grid-option-btn";
    item.dataset.gridMode = opt.mode;
    item.textContent = opt.label;
    item.addEventListener("click", (e) => {
      e.stopPropagation();
      applyGridMode(opt.mode);
      menu.classList.add("hidden");
      btn.setAttribute("aria-expanded", "false");
    });
    menu.appendChild(item);
  });

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const willOpen = menu.classList.contains("hidden");
    menu.classList.toggle("hidden", !willOpen);
    btn.setAttribute("aria-expanded", String(willOpen));
  });

  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) {
      menu.classList.add("hidden");
      btn.setAttribute("aria-expanded", "false");
    }
  });

  wrap.appendChild(btn);
  wrap.appendChild(menu);
  prefControls.insertBefore(wrap, document.getElementById("lang-select"));
  applyGridMode(currentGridMode);
}

function detectStandaloneApp() {
  const displayModeStandalone =
    typeof window.matchMedia === "function" &&
    (window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.matchMedia("(display-mode: minimal-ui)").matches);
  const iosStandalone = typeof navigator !== "undefined" && navigator.standalone === true;
  isStandaloneApp = Boolean(displayModeStandalone || iosStandalone);
  document.body.classList.toggle("is-standalone-app", isStandaloneApp);
}

function updateOfflineBanner() {
  const banner = document.getElementById("offline-banner");
  if (!banner) return;
  if (!isOnline) {
    banner.textContent = t("offline_banner");
    banner.classList.remove("hidden", "reconnected");
    document.body.classList.add("has-offline-banner");
  } else if (document.body.classList.contains("has-offline-banner")) {
    banner.textContent = t("reconnected_banner");
    banner.classList.add("reconnected");
    setTimeout(() => {
      if (isOnline) {
        banner.classList.add("hidden");
        banner.classList.remove("reconnected");
        document.body.classList.remove("has-offline-banner");
      }
    }, 2600);
  }
}

function applyTranslations() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (key === "offline_banner" && !isOnline) {
      el.textContent = t("offline_banner");
    } else if (key !== "offline_banner") {
      el.textContent = t(key);
    }
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });

  updateWishlistCount();
  renderGenreOptions();
  renderCurrentView();
  if (currentTab === "news") {
    renderNews();
  }
}

function updateWishlistCount() {
  const el = document.getElementById("wishlist-count");
  if (el) el.textContent = String(Object.keys(savedItems).length);
}

// Cache helpers
function readCache(key, maxAgeMs) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "null");
    if (!raw || !raw.ts || raw.data === undefined) return null;
    if (maxAgeMs && Date.now() - raw.ts > maxAgeMs) return null;
    return raw.data;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch {}
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, """)
    .replace(/'/g, "'");
}

function normalizePlatformName(name) {
  const s = String(name || "").toLowerCase();
  if (s.includes("crunchyroll")) return "Crunchyroll";
  if (s.includes("netflix")) return "Netflix";
  if (s.includes("disney")) return "Disney Plus";
  if (s.includes("amazon") || s.includes("prime")) return "Amazon";
  if (s.includes("hbo") || s.includes("max")) return "Max";
  if (s.includes("hulu")) return "Hulu";
  if (s.includes("hidive")) return "HIDIVE";
  return name;
}

function platformBadgeClass(platform) {
  switch (platform) {
    case "Crunchyroll":
      return "badge-crunchyroll";
    case "Netflix":
      return "badge-netflix";
    case "Disney Plus":
      return "badge-disney";
    case "Amazon":
      return "badge-amazon";
    case "Max":
      return "badge-max";
    case "Hulu":
      return "badge-hulu";
    case "HIDIVE":
      return "badge-hidive";
    default:
      return "";
  }
}

function getPlatformWatchUrl(platform, title) {
  const builder = PLATFORM_URL_BUILDERS[platform];
  if (builder) return builder(title || "");
  return `https://www.google.com/search?q=${encodeURIComponent((title || "") + " watch anime")}`;
}

function parseDateParts(startDate) {
  if (!startDate) return null;
  if (typeof startDate === "object" && startDate.year) {
    return {
      year: Number(startDate.year),
      month: startDate.month ? Number(startDate.month) : 1,
      day: startDate.day ? Number(startDate.day) : 1
    };
  }
  if (typeof startDate === "string") {
    const match = startDate.match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?/);
    if (match) {
      return {
        year: Number(match[1]),
        month: match[2] ? Number(match[2]) : 1,
        day: match[3] ? Number(match[3]) : 1
      };
    }
  }
  return null;
}

function formatPremiereDate(startDate) {
  const parts = parseDateParts(startDate);
  if (!parts || !parts.year) return t("unknown");
  const y = parts.year;
  const m = String(parts.month || 1).padStart(2, "0");
  const d = String(parts.day || 1).padStart(2, "0");
  const dt = new Date(`${y}-${m}-${d}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return `${y}-${m}-${d}`;
  const locale = currentLang === "ja" ? "ja-JP" : currentLang === "es" ? "es-ES" : "en-US";
  const opts = parts.day
    ? { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }
    : { year: "numeric", month: "short", timeZone: "UTC" };
  return dt.toLocaleDateString(locale, opts);
}

function getCountdownText(media) {
  if (media.nextAiringEpisode && media.nextAiringEpisode.airingAt) {
    const diffSec = media.nextAiringEpisode.airingAt - Math.floor(Date.now() / 1000);
    if (diffSec > 0) {
      const days = Math.floor(diffSec / 86400);
      const hours = Math.floor((diffSec % 86400) / 3600);
      const ep = media.nextAiringEpisode.episode;
      if (days > 0) return `Ep ${ep} in ${days}d ${hours}h`;
      return `Ep ${ep} in ${hours}h`;
    }
  }
  const sd = parseDateParts(media.startDate);
  if (sd && sd.year && sd.month && sd.day) {
    const target = new Date(`${sd.year}-${String(sd.month).padStart(2, "0")}-${String(sd.day).padStart(2, "0")}T00:00:00Z`).getTime();
    const diffDays = Math.ceil((target - Date.now()) / 86400000);
    if (diffDays > 1) return `Premieres in ${diffDays}d`;
    if (diffDays === 1) return "Premieres tomorrow";
    if (diffDays === 0) return "Premieres today";
  }
  return "";
}

function extractTrailerEmbedUrl(trailer) {
  if (!trailer || !trailer.id) return "";
  const site = String(trailer.site || "").toLowerCase();
  const id = String(trailer.id).trim();
  if (site === "youtube") {
    return `https://www.youtube.com/embed/${encodeURIComponent(id)}?rel=0`;
  }
  if (site === "dailymotion") {
    return `https://geo.dailymotion.com/player.html?video=${encodeURIComponent(id)}`;
  }
  return "";
}

function getTrailerWatchUrl(trailer) {
  if (!trailer || !trailer.id) return "";
  const site = String(trailer.site || "").toLowerCase();
  if (site === "youtube") return `https://www.youtube.com/watch?v=${encodeURIComponent(trailer.id)}`;
  if (site === "dailymotion") return `https://www.dailymotion.com/video/${encodeURIComponent(trailer.id)}`;
  return "";
}

function normalizeAnimeItem(media) {
  const rawLinks = media.externalLinks || media.streamingLinks || [];
  const platforms = Array.from(
    new Set(
      rawLinks
        .map((l) => (typeof l === "string" ? l : l?.site))
        .filter(Boolean)
        .map((name) => normalizePlatformName(name))
        .filter((p) => Boolean(PLATFORM_URL_BUILDERS[p]))
    )
  );

  const rawPoster =
    (typeof media.coverImage === "string" && media.coverImage) ||
    media.coverImage?.extraLarge ||
    media.coverImage?.large ||
    media.coverImage?.medium ||
    "";
  const poster = isSafeImageUrl(rawPoster) ? rawPoster : FALLBACK_POSTER;

  const title =
    (currentLang === "ja" && media.title?.native) ||
    media.title?.english ||
    media.title?.romaji ||
    media.title?.native ||
    media.title ||
    "Untitled";

  return {
    id: media.id,
    title,
    titleEnglish: media.title?.english || media.title?.romaji || title,
    titleNative: media.title?.native || "",
    poster,
    status: media.status || "",
    episodes: media.episodes || media.episodeCount || media.nextAiringEpisode?.episode || null,
    meanScore: media.meanScore || null,
    popularity: media.popularity || 0,
    genres: Array.isArray(media.genres) ? media.genres : [],
    startDate: parseDateParts(media.startDate) || null,
    nextAiringEpisode: media.nextAiringEpisode || null,
    platforms,
    description: (media.description || media.synopsis || "").replace(/<[^>]*>/g, "").trim(),
    trailer: media.trailer || null
  };
}

function collectGenres(items) {
  items.forEach((item) => {
    (item.genres || []).forEach((g) => allGenres.add(g));
  });
  renderGenreOptions();
}

function renderGenreOptions() {
  const select = document.getElementById("genre-select");
  if (!select) return;
  const sorted = Array.from(allGenres).sort((a, b) => a.localeCompare(b));
  select.innerHTML = `<option value="ALL">${escapeHtml(t("filter_genre_all"))}</option>`;
  sorted.forEach((g) => {
    const opt = document.createElement("option");
    opt.value = g;
    opt.textContent = g;
    if (g === currentGenre) opt.selected = true;
    select.appendChild(opt);
  });
}

// AniList GraphQL Queries
const SEASONAL_QUERY = `
query ($page: Int, $perPage: Int, $status: MediaStatus, $sort: [MediaSort]) {
  Page(page: $page, perPage: $perPage) {
    pageInfo {
      hasNextPage
    }
    media(type: ANIME, status: $status, sort: $sort, isAdult: false) {
      id
      status
      episodes
      meanScore
      popularity
      genres
      description(asHtml: false)
      title {
        romaji
        english
        native
      }
      coverImage {
        extraLarge
        large
        medium
      }
      startDate {
        year
        month
        day
      }
      nextAiringEpisode {
        episode
        airingAt
      }
      trailer {
        id
        site
      }
      externalLinks {
        site
      }
    }
  }
}
`;

const TOP10_QUERY = `
query {
  Page(page: 1, perPage: 10) {
    media(type: ANIME, sort: SCORE_DESC, isAdult: false) {
      id
      status
      episodes
      meanScore
      popularity
      genres
      description(asHtml: false)
      title {
        romaji
        english
        native
      }
      coverImage {
        extraLarge
        large
        medium
      }
      startDate {
        year
        month
        day
      }
      trailer {
        id
        site
      }
      externalLinks {
        site
      }
    }
  }
}
`;

const WISHLIST_REFRESH_QUERY = `
query ($ids: [Int]) {
  Page(page: 1, perPage: 50) {
    media(id_in: $ids, type: ANIME, isAdult: false) {
      id
      status
      episodes
      meanScore
      popularity
      genres
      description(asHtml: false)
      title {
        romaji
        english
        native
      }
      coverImage {
        extraLarge
        large
        medium
      }
      startDate {
        year
        month
        day
      }
      nextAiringEpisode {
        episode
        airingAt
      }
      trailer {
        id
        site
      }
      externalLinks {
        site
      }
    }
  }
}
`;

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, {
      ...options,
      signal: controller ? controller.signal : options.signal
    });
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchAniList(query, variables = {}) {
  const resp = await fetchWithTimeout(ANILIST_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables })
  });
  if (!resp.ok) throw new Error(`AniList HTTP ${resp.status}`);
  const json = await resp.json();
  if (json.errors?.length) throw new Error(json.errors[0].message);
  return json.data;
}

async function fetchJikanFallback(status, page) {
  const jikanStatus = status === "RELEASING" ? "airing" : "upcoming";
  const resp = await fetchWithTimeout(`${JIKAN_URL}/seasons/${jikanStatus}?page=${page}&limit=${PER_PAGE}`);
  if (!resp.ok) throw new Error(`Jikan HTTP ${resp.status}`);
  const json = await resp.json();
  const list = (json.data || []).map((item) => ({
    id: item.mal_id,
    status,
    episodes: item.episodes,
    meanScore: item.score ? Math.round(item.score * 10) : null,
    popularity: item.members || 0,
    genres: (item.genres || []).map((g) => g.name),
    description: item.synopsis || "",
    title: {
      romaji: item.title,
      english: item.title_english || item.title,
      native: item.title_japanese || ""
    },
    coverImage: {
      large: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url
    },
    startDate: {
      year: item.aired?.prop?.from?.year || null,
      month: item.aired?.prop?.from?.month || null,
      day: item.aired?.prop?.from?.day || null
    },
    trailer: item.trailer?.youtube_id ? { id: item.trailer.youtube_id, site: "youtube" } : null,
    externalLinks: (item.streaming || []).map((s) => ({ site: s.name }))
  }));
  return {
    items: list.map(normalizeAnimeItem),
    hasNextPage: Boolean(json.pagination?.has_next_page)
  };
}

async function loadAnimePage(status, page = 1, append = false) {
  if (isLoadingAnime) return;
  isLoadingAnime = true;

  const loadingEl = document.getElementById("loading");
  if (!append && loadingEl) loadingEl.classList.remove("hidden");

  const cacheKey = `simulalert_anilist_${status}_p${page}`;
  const sortVar = currentSort === "DATE_ASC" ? ["START_DATE", "POPULARITY_DESC"] : ["POPULARITY_DESC"];

  try {
    let items = [];
    let hasNext = false;

    if (isOnline) {
      try {
        const data = await fetchAniList(SEASONAL_QUERY, {
          page,
          perPage: PER_PAGE,
          status,
          sort: sortVar
        });
        items = (data?.Page?.media || []).map(normalizeAnimeItem);
        hasNext = Boolean(data?.Page?.pageInfo?.hasNextPage);
        writeCache(cacheKey, { items, hasNext });
      } catch (err) {
        console.warn("AniList failed, trying Jikan:", err.message);
        try {
          const jikanRes = await fetchJikanFallback(status, page);
          items = jikanRes.items;
          hasNext = jikanRes.hasNextPage;
          writeCache(cacheKey, { items, hasNext });
        } catch (jikanErr) {
          console.warn("Jikan failed, trying Kitsu fallback:", jikanErr.message);
          if (window.MyAnimeAlertFallback?.fetchAnime) {
            const kitsuItems = await window.MyAnimeAlertFallback.fetchAnime({
              limit: PER_PAGE,
              offset: (page - 1) * PER_PAGE
            });
            items = (kitsuItems || []).map(normalizeAnimeItem);
            hasNext = items.length >= PER_PAGE;
          }
        }
      }
    } else {
      const cached = readCache(cacheKey, null);
      if (cached) {
        items = cached.items || [];
        hasNext = Boolean(cached.hasNext);
      }
    }

    if (!items.length && window.FALLBACK_ANIME_BY_STATUS?.[status]) {
      items = (window.FALLBACK_ANIME_BY_STATUS[status] || []).map(normalizeAnimeItem);
      hasNext = false;
    }

    if (append) {
      const existingIds = new Set(animeByStatus[status].map((a) => a.id));
      items.forEach((it) => {
        if (!existingIds.has(it.id)) animeByStatus[status].push(it);
      });
    } else {
      animeByStatus[status] = items;
    }

    pageByStatus[status] = page;
    hasNextByStatus[status] = hasNext;
    collectGenres(animeByStatus[status]);
  } catch (err) {
    console.warn("Anime load error:", err.message);
    if (!append && !animeByStatus[status].length && window.FALLBACK_ANIME_BY_STATUS?.[status]) {
      animeByStatus[status] = (window.FALLBACK_ANIME_BY_STATUS[status] || []).map(normalizeAnimeItem);
      collectGenres(animeByStatus[status]);
    }
  } finally {
    isLoadingAnime = false;
    if (loadingEl) loadingEl.classList.add("hidden");
    renderCurrentView();
  }
}

async function loadTop10() {
  const cacheKey = "simulalert_top10_v1";
  const cached = readCache(cacheKey, TOP10_TTL_MS);
  if (cached?.length) {
    top10Anime = cached;
    renderTop10();
    if (!isOnline) return;
  }

  if (!isOnline) {
    if (!top10Anime.length && window.FALLBACK_TOP10) {
      top10Anime = window.FALLBACK_TOP10.map(normalizeAnimeItem);
      renderTop10();
    }
    return;
  }

  try {
    const data = await fetchAniList(TOP10_QUERY);
    const list = (data?.Page?.media || []).slice(0, 10).map(normalizeAnimeItem);
    if (list.length) {
      top10Anime = list;
      writeCache(cacheKey, list);
      renderTop10();
    }
  } catch (err) {
    console.warn("Top 10 error:", err.message);
    if (!top10Anime.length && window.FALLBACK_TOP10) {
      top10Anime = window.FALLBACK_TOP10.map(normalizeAnimeItem);
      renderTop10();
    }
  }
}

async function refreshSavedWishlistItems() {
  if (!isOnline || isRefreshingWishlist) return;
  const numericIds = Object.keys(savedItems)
    .map((id) => Number(id))
    .filter((id) => Number.isInteger(id) && id > 0);

  if (!numericIds.length) return;

  isRefreshingWishlist = true;
  try {
    let changed = false;
    for (let i = 0; i < numericIds.length; i += 50) {
      const batch = numericIds.slice(i, i + 50);
      const data = await fetchAniList(WISHLIST_REFRESH_QUERY, { ids: batch });
      (data?.Page?.media || []).forEach((media) => {
        const fresh = normalizeAnimeItem(media);
        const key = String(fresh.id);
        if (savedItems[key]) {
          savedItems[key] = { ...savedItems[key], ...fresh };
          changed = true;
        }
      });
    }
    if (changed) {
      saveSavedItems();
      if (currentTab === "wishlist") {
        renderCurrentView();
      }
    }
  } catch (err) {
    console.warn("Wishlist metadata refresh skipped:", err.message);
  } finally {
    isRefreshingWishlist = false;
  }
}

function renderTop10() {
  const listEl = document.getElementById("top-10-list");
  if (!listEl) return;
  listEl.innerHTML = "";

  top10Anime.slice(0, 10).forEach((anime, idx) => {
    const li = document.createElement("li");
    li.className = "top-10-item";
    const scoreText = anime.meanScore ? `★ ${(anime.meanScore / 10).toFixed(1)}` : "";
    const yearText = anime.startDate?.year || "";
    li.innerHTML = `
      <span class="top-10-rank">#${idx + 1}</span>
      <img class="top-10-thumb" src="${escapeHtml(anime.poster)}" alt="${escapeHtml(anime.title)}" loading="lazy" />
      <div class="top-10-info">
        <div class="top-10-title">${escapeHtml(anime.title)}</div>
        <div class="top-10-meta">
          ${scoreText ? `<span class="top-10-score">${scoreText}</span>` : ""}
          ${yearText ? `<span>${yearText}</span>` : ""}
        </div>
      </div>
    `;
    const img = li.querySelector("img");
    img.addEventListener("error", () => {
      img.src = FALLBACK_POSTER;
    });
    li.addEventListener("click", () => openAnimeModal(anime));
    listEl.appendChild(li);
  });
}

function getFilteredAnimeList() {
  let list = [];
  if (currentTab === "wishlist") {
    list = Object.values(savedItems);
  } else {
    list = [...(animeByStatus[currentStatus] || [])];
  }

  if (searchQuery.trim()) {
    const q = searchQuery.trim().toLowerCase();
    list = list.filter(
      (a) =>
        (a.title || "").toLowerCase().includes(q) ||
        (a.titleEnglish || "").toLowerCase().includes(q) ||
        (a.titleNative || "").toLowerCase().includes(q)
    );
  }

  if (currentGenre !== "ALL") {
    list = list.filter((a) => (a.genres || []).includes(currentGenre));
  }

  if (currentPlatform !== "ALL") {
    list = list.filter((a) => (a.platforms || []).includes(currentPlatform));
  }

  if (currentSort === "DATE_ASC") {
    list.sort((a, b) => {
      const da = a.startDate?.year
        ? a.startDate.year * 10000 + (a.startDate.month || 1) * 100 + (a.startDate.day || 1)
        : 99999999;
      const db = b.startDate?.year
        ? b.startDate.year * 10000 + (b.startDate.month || 1) * 100 + (b.startDate.day || 1)
        : 99999999;
      return da - db;
    });
  } else {
    list.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
  }

  return list;
}

function toggleWishlist(anime) {
  const key = String(anime.id);
  if (savedItems[key]) {
    delete savedItems[key];
  } else {
    savedItems[key] = anime;
  }
  saveSavedItems();
  renderCurrentView();
}

function adjustProgress(animeId, delta) {
  const key = String(animeId);
  const current = Number(progressData[key] || 0);
  const next = Math.max(0, current + delta);
  if (next === 0) {
    delete progressData[key];
  } else {
    progressData[key] = next;
  }
  saveProgressData();
  renderCurrentView();
}

function downloadCalendarInvite(anime) {
  const sd = parseDateParts(anime.startDate);
  const year = sd?.year || new Date().getFullYear();
  const month = String(sd?.month || new Date().getMonth() + 1).padStart(2, "0");
  const day = String(sd?.day || new Date().getDate()).padStart(2, "0");
  const stamp = `${year}${month}${day}`;
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MyAnimeAlert//EN",
    "BEGIN:VEVENT",
    `UID:myanimealert-${anime.id}@local`,
    `DTSTART;VALUE=DATE:${stamp}`,
    `SUMMARY:${anime.title} — Anime Release`,
    `DESCRIPTION:${(anime.description || "Tracked via MyAnimeAlert").replace(/\r?\n/g, " ").slice(0, 240)}`,
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(anime.title || "anime").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function createAnimeCard(anime) {
  const isSaved = Boolean(savedItems[String(anime.id)]);
  const watched = Number(progressData[String(anime.id)] || 0);
  const countdown = getCountdownText(anime);
  const premiereStr = formatPremiereDate(anime.startDate);

  const card = document.createElement("article");
  card.className = "card";

  const badgesHtml = (anime.platforms || [])
    .map(
      (p) =>
        `<a class="badge ${platformBadgeClass(p)}" href="${escapeHtml(
          getPlatformWatchUrl(p, anime.title)
        )}" target="_blank" rel="noopener noreferrer">${escapeHtml(p)}</a>`
    )
    .join("");

  const epTotalText = anime.episodes ? ` / ${anime.episodes}` : "";
  const caughtUpPill =
    anime.episodes && watched >= anime.episodes
      ? `<span class="alert-status-pill alert-pill-caughtup">✓ Caught Up</span>`
      : watched > 0
      ? `<span class="alert-status-pill alert-pill-new">Watching</span>`
      : "";

  card.innerHTML = `
    <div class="poster-wrap">
      <img src="${escapeHtml(anime.poster)}" alt="${escapeHtml(anime.title)}" loading="lazy" />
      ${countdown ? `<span class="countdown-pill">${escapeHtml(countdown)}</span>` : ""}
      <span class="poster-hint">Details</span>
    </div>
    <div class="card-body">
      <h3 class="card-title">${escapeHtml(anime.title)}</h3>
      <div class="meta">${escapeHtml(premiereStr)}</div>
      <div class="alert-pill-row">
        <span class="alert-status-pill alert-pill-date">${escapeHtml(t("episodes_label"))}: ${
    anime.episodes || t("unknown")
  }</span>
        ${caughtUpPill}
      </div>
      <div class="progress-bar-box">
        <span class="progress-label">Ep ${watched}${epTotalText}</span>
        <div class="progress-btns">
          <button class="prog-step-btn prog-dec" type="button" ${watched <= 0 ? "disabled" : ""}>-</button>
          <button class="prog-step-btn prog-inc" type="button">+</button>
        </div>
      </div>
      ${badgesHtml ? `<div class="badges">${badgesHtml}</div>` : ""}
      <div class="card-actions">
        <button class="wish-btn ${isSaved ? "saved" : ""}" type="button">${escapeHtml(
    isSaved ? t("in_wishlist") : t("add_wishlist")
  )}</button>
        <button class="cal-icon-btn" type="button" title="${escapeHtml(t("add_cal"))}">📅</button>
      </div>
    </div>
  `;

  const img = card.querySelector("img");
  img.addEventListener("error", () => {
    img.src = FALLBACK_POSTER;
  });

  card.querySelector(".poster-wrap").addEventListener("click", () => openAnimeModal(anime));
  card.querySelector(".card-title").addEventListener("click", () => openAnimeModal(anime));
  card.querySelector(".prog-dec").addEventListener("click", (e) => {
    e.stopPropagation();
    adjustProgress(anime.id, -1);
  });
  card.querySelector(".prog-inc").addEventListener("click", (e) => {
    e.stopPropagation();
    adjustProgress(anime.id, 1);
  });
  card.querySelector(".wish-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    toggleWishlist(anime);
  });
  card.querySelector(".cal-icon-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    downloadCalendarInvite(anime);
  });

  return card;
}

function renderCurrentView() {
  const grid = document.getElementById("anime-grid");
  const loadMoreWrap = document.getElementById("load-more-wrap");
  if (!grid) return;

  const list = getFilteredAnimeList();
  grid.innerHTML = "";

  if (!list.length) {
    const emptyKey = currentTab === "wishlist" ? "no_wishlist_items" : "no_anime_match";
    grid.innerHTML = `<div class="status-msg">${escapeHtml(t(emptyKey))}</div>`;
  } else {
    list.forEach((anime) => grid.appendChild(createAnimeCard(anime)));
  }

  if (loadMoreWrap) {
    const showLoadMore = currentTab === "upcoming" && hasNextByStatus[currentStatus] && list.length > 0;
    loadMoreWrap.classList.toggle("hidden", !showLoadMore);
  }
}

function openAnimeModal(anime) {
  const modal = document.getElementById("anime-modal");
  const body = document.getElementById("modal-body");
  if (!modal || !body) return;

  const isSaved = Boolean(savedItems[String(anime.id)]);
  const watched = Number(progressData[String(anime.id)] || 0);
  const genresHtml = (anime.genres || [])
    .map((g) => `<span class="genre-pill">${escapeHtml(g)}</span>`)
    .join("");

  const embedUrl = extractTrailerEmbedUrl(anime.trailer);
  const trailerWatchUrl = getTrailerWatchUrl(anime.trailer);

  const trailerHtml = embedUrl
    ? `
      <div class="modal-trailer-wrap">
        <div class="modal-trailer-header">
          <span>🎬 Official Trailer</span>
          ${
            trailerWatchUrl
              ? `<a href="${escapeHtml(trailerWatchUrl)}" target="_blank" rel="noopener noreferrer" style="color: var(--primary); text-decoration: none;">Open External ↗</a>`
              : ""
          }
        </div>
        <div class="modal-trailer-frame">
          <iframe src="${escapeHtml(embedUrl)}" title="${escapeHtml(anime.title)} Trailer" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
        </div>
      </div>
    `
    : "";

  const badgesHtml = (anime.platforms || [])
    .map(
      (p) =>
        `<a class="badge ${platformBadgeClass(p)}" href="${escapeHtml(
          getPlatformWatchUrl(p, anime.title)
        )}" target="_blank" rel="noopener noreferrer">${escapeHtml(p)}</a>`
    )
    .join("");

  body.innerHTML = `
    <div class="modal-grid">
      <div>
        <img class="modal-poster" src="${escapeHtml(anime.poster)}" alt="${escapeHtml(anime.title)}" />
      </div>
      <div class="modal-info">
        <h2>${escapeHtml(anime.title)}</h2>
        <div class="modal-meta">
          ${escapeHtml(formatPremiereDate(anime.startDate))} • ${escapeHtml(t("episodes_label"))}: ${
    anime.episodes || t("unknown")
  }
          ${anime.meanScore ? ` • ★ ${(anime.meanScore / 10).toFixed(1)}` : ""}
        </div>
        ${genresHtml ? `<div class="genre-list">${genresHtml}</div>` : ""}
        <div class="modal-progress-box">
          <span class="progress-label">Watched: Ep ${watched}${anime.episodes ? ` / ${anime.episodes}` : ""}</span>
          <div class="progress-btns">
            <button id="modal-prog-dec" class="prog-step-btn" type="button" ${watched <= 0 ? "disabled" : ""}>-</button>
            <button id="modal-prog-inc" class="prog-step-btn" type="button">+</button>
          </div>
        </div>
        ${trailerHtml}
        <p class="modal-desc">${escapeHtml(anime.description || t("no_synopsis"))}</p>
        ${
          badgesHtml
            ? `<div class="modal-extra-box"><strong>Streaming:</strong> <div class="badges" style="margin-top:0.4rem;">${badgesHtml}</div></div>`
            : ""
        }
        <div class="modal-actions">
          <button id="modal-wish-btn" class="wish-btn ${isSaved ? "saved" : ""}" type="button">${escapeHtml(
    isSaved ? t("in_wishlist") : t("add_wishlist")
  )}</button>
          <button id="modal-cal-btn" class="cal-btn" type="button">${escapeHtml(t("add_cal"))}</button>
          ${
            trailerWatchUrl
              ? `<a class="trailer-btn" href="${escapeHtml(trailerWatchUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
                  t("watch_trailer")
                )}</a>`
              : ""
          }
        </div>
      </div>
    </div>
  `;

  const posterImg = body.querySelector(".modal-poster");
  posterImg.addEventListener("error", () => {
    posterImg.src = FALLBACK_POSTER;
  });

  body.querySelector("#modal-prog-dec")?.addEventListener("click", () => {
    adjustProgress(anime.id, -1);
    openAnimeModal(anime);
  });
  body.querySelector("#modal-prog-inc")?.addEventListener("click", () => {
    adjustProgress(anime.id, 1);
    openAnimeModal(anime);
  });
  body.querySelector("#modal-wish-btn")?.addEventListener("click", () => {
    toggleWishlist(anime);
    openAnimeModal(anime);
  });
  body.querySelector("#modal-cal-btn")?.addEventListener("click", () => {
    downloadCalendarInvite(anime);
  });

  modal.classList.remove("hidden");
}

function closeAnimeModal() {
  const modal = document.getElementById("anime-modal");
  const body = document.getElementById("modal-body");
  if (body) body.innerHTML = "";
  if (modal) modal.classList.add("hidden");
}

// News Feed
function extractArticleImage(item) {
  if (item.thumbnail && isSafeImageUrl(item.thumbnail)) return item.thumbnail;
  if (item.enclosure?.link && isSafeImageUrl(item.enclosure.link)) return item.enclosure.link;
  const html = `${item.description || ""} ${item.content || ""}`;
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (match && isSafeImageUrl(match[1])) return match[1];
  return "";
}

function stripHtmlSummary(htmlStr) {
  const clean = String(htmlStr || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clean.length > 160 ? `${clean.slice(0, 157)}...` : clean;
}

async function fetchNews(force = false) {
  if (isLoadingNews) return;
  const cacheKey = "simulalert_news_cache_v1";

  if (!force) {
    const cached = readCache(cacheKey, isOnline ? NEWS_TTL_MS : null);
    if (cached?.length) {
      newsArticles = cached;
      renderNews();
      return;
    }
  }

  if (!isOnline) {
    const fallbackCached = readCache(cacheKey, null);
    if (fallbackCached?.length) {
      newsArticles = fallbackCached;
    }
    renderNews();
    return;
  }

  isLoadingNews = true;
  const loadingEl = document.getElementById("news-loading");
  if (loadingEl) loadingEl.classList.remove("hidden");

  try {
    const results = await Promise.allSettled(
      NEWS_FEEDS.map(async (feed) => {
        const resp = await fetchWithTimeout(`${RSS2JSON_URL}${encodeURIComponent(feed.url)}`);
        if (!resp.ok) throw new Error(`RSS HTTP ${resp.status}`);
        const data = await resp.json();
        return (data.items || []).map((item) => ({
          source: feed.source,
          title: item.title || "Untitled",
          link: item.link || "#",
          pubDate: item.pubDate || "",
          summary: stripHtmlSummary(item.description || item.content || ""),
          image: extractArticleImage(item)
        }));
      })
    );

    const merged = [];
    results.forEach((res) => {
      if (res.status === "fulfilled" && Array.isArray(res.value)) {
        merged.push(...res.value);
      }
    });

    merged.sort((a, b) => {
      const ta = Date.parse(a.pubDate) || 0;
      const tb = Date.parse(b.pubDate) || 0;
      return tb - ta;
    });

    if (merged.length) {
      newsArticles = merged.slice(0, MAX_STORED_NEWS);
      writeCache(cacheKey, newsArticles);
    }
  } catch (err) {
    console.warn("News fetch error:", err.message);
  } finally {
    isLoadingNews = false;
    if (loadingEl) loadingEl.classList.add("hidden");
    renderNews();
  }
}

function renderNews() {
  const listEl = document.getElementById("news-list");
  const loadMoreWrap = document.getElementById("news-load-more-wrap");
  if (!listEl) return;

  const filtered =
    newsSourceFilter === "ALL"
      ? newsArticles
      : newsArticles.filter((a) => a.source === newsSourceFilter);

  const visible = filtered.slice(0, newsVisibleCount);
  listEl.innerHTML = "";

  if (!visible.length) {
    listEl.innerHTML = `<div class="status-msg">${escapeHtml(t("no_news_match"))}</div>`;
  } else {
    visible.forEach((art) => {
      const card = document.createElement("a");
      card.className = "news-card";
      card.href = art.link;
      card.target = "_blank";
      card.rel = "noopener noreferrer";

      const dateText = art.pubDate
        ? new Date(art.pubDate).toLocaleDateString(
            currentLang === "ja" ? "ja-JP" : currentLang === "es" ? "es-ES" : "en-US",
            { month: "short", day: "numeric", year: "numeric" }
          )
        : "";

      card.innerHTML = `
        ${art.image ? `<img class="news-thumb" src="${escapeHtml(art.image)}" alt="${escapeHtml(art.title)}" loading="lazy" />` : ""}
        <div class="news-card-body">
          <div class="news-meta-row">
            <span class="news-source-pill">${escapeHtml(art.source)}</span>
            ${dateText ? `<span>${escapeHtml(dateText)}</span>` : ""}
          </div>
          <h3>${escapeHtml(art.title)}</h3>
          ${art.summary ? `<p>${escapeHtml(art.summary)}</p>` : ""}
          <span class="news-tag">${escapeHtml(t("read_more"))}</span>
        </div>
      `;

      const img = card.querySelector("img");
      if (img) {
        img.addEventListener("error", () => {
          img.remove();
        });
      }
      listEl.appendChild(card);
    });
  }

  if (loadMoreWrap) {
    loadMoreWrap.classList.toggle("hidden", filtered.length <= newsVisibleCount);
  }
}

// Export / Import Wishlist
function exportWishlistJson() {
  const payload = {
    app: "MyAnimeAlert",
    exportedAt: new Date().toISOString(),
    savedItems,
    progressData
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "myanimealert-wishlist.json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function importWishlistFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || "{}"));
      const importedSaved = parsed.savedItems || parsed.saved_items || parsed;
      if (importedSaved && typeof importedSaved === "object") {
        savedItems = { ...savedItems, ...importedSaved };
        saveSavedItems();
      }
      const importedProg = parsed.progressData || parsed.progress;
      if (importedProg && typeof importedProg === "object") {
        progressData = { ...progressData, ...importedProg };
        saveProgressData();
      }
      renderCurrentView();
      refreshSavedWishlistItems();
    } catch (err) {
      console.warn("Import error:", err.message);
    }
  };
  reader.readAsText(file);
}

// Cloud sync callback
window.applySyncedStateFromCloud = function ({ savedItems: remoteSaved, progressData: remoteProg, prefs }) {
  if (remoteSaved && typeof remoteSaved === "object") {
    savedItems = remoteSaved;
    updateWishlistCount();
  }
  if (remoteProg && typeof remoteProg === "object") {
    progressData = remoteProg;
  }
  if (prefs && typeof prefs === "object") {
    if (prefs.lang && TRANSLATIONS[prefs.lang]) {
      currentLang = prefs.lang;
      localStorage.setItem(STORAGE_LANG, currentLang);
      const langSel = document.getElementById("lang-select");
      if (langSel) langSel.value = currentLang;
    }
    if (prefs.theme === "light" || prefs.theme === "dark") {
      applyTheme(prefs.theme);
    }
    if (prefs.gridMode && ALLOWED_GRID_MODES.includes(prefs.gridMode)) {
      applyGridMode(prefs.gridMode);
    }
    if (prefs.animeTheme && ALLOWED_ANIME_THEMES.includes(prefs.animeTheme)) {
      currentAnimeTheme = prefs.animeTheme;
      localStorage.setItem(STORAGE_ANIME_THEME, currentAnimeTheme);
    }
    if (typeof prefs.wallpaperEnabled === "boolean") {
      wallpaperEnabled = prefs.wallpaperEnabled;
      localStorage.setItem(STORAGE_WALLPAPER_ENABLED, JSON.stringify(wallpaperEnabled));
    }
    if (prefs.wallpaperDim && ALLOWED_WALLPAPER_DIMS.includes(prefs.wallpaperDim)) {
      wallpaperDim = prefs.wallpaperDim;
      localStorage.setItem(STORAGE_WALLPAPER_DIM, wallpaperDim);
    }
    if (typeof prefs.customWallpaperUrl === "string") {
      customWallpaperUrl = prefs.customWallpaperUrl;
      localStorage.setItem(STORAGE_CUSTOM_WALLPAPER, customWallpaperUrl);
    }
  }
  applyAnimeThemeAndWallpaper();
  applyTranslations();
  refreshSavedWishlistItems();
};

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tab);
  });

  const animeView = document.getElementById("anime-view");
  const newsView = document.getElementById("news-view");
  const filterBar = document.getElementById("filter-bar");
  const wishlistToolbar = document.getElementById("wishlist-toolbar");

  if (tab === "news") {
    animeView?.classList.add("hidden");
    filterBar?.classList.add("hidden");
    newsView?.classList.remove("hidden");
    fetchNews(false);
  } else {
    newsView?.classList.add("hidden");
    filterBar?.classList.remove("hidden");
    animeView?.classList.remove("hidden");
    if (wishlistToolbar) {
      wishlistToolbar.classList.toggle("hidden", tab !== "wishlist");
    }
    if (tab === "upcoming") {
      loadAnimePage(currentStatus, 1, false);
    } else {
      renderCurrentView();
      if (tab === "wishlist") {
        refreshSavedWishlistItems();
      }
    }
  }
}

function bindEvents() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll(".season-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".season-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentStatus = btn.dataset.status;
      loadAnimePage(currentStatus, 1, false);
    });
  });

  document.querySelectorAll("#platform-filters .filter-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#platform-filters .filter-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      currentPlatform = chip.dataset.platform;
      renderCurrentView();
    });
  });

  document.getElementById("search-input")?.addEventListener("input", (e) => {
    searchQuery = e.target.value || "";
    renderCurrentView();
  });

  document.getElementById("genre-select")?.addEventListener("change", (e) => {
    currentGenre = e.target.value;
    renderCurrentView();
  });

  document.getElementById("sort-select")?.addEventListener("change", (e) => {
    currentSort = e.target.value;
    if (currentTab === "upcoming") {
      loadAnimePage(currentStatus, 1, false);
    } else {
      renderCurrentView();
    }
  });

  document.getElementById("load-more-btn")?.addEventListener("click", () => {
    loadAnimePage(currentStatus, pageByStatus[currentStatus] + 1, true);
  });

  document.getElementById("lang-select")?.addEventListener("change", (e) => {
    currentLang = TRANSLATIONS[e.target.value] ? e.target.value : "en";
    localStorage.setItem(STORAGE_LANG, currentLang);
    applyTranslations();
    window.MyAnimeAlertSync?.schedulePush();
  });

  document.getElementById("theme-toggle")?.addEventListener("click", () => {
    applyTheme(currentTheme === "dark" ? "light" : "dark");
  });

  document.getElementById("anime-theme-select")?.addEventListener("change", (e) => {
    if (!isSignedInForPerks) return;
    currentAnimeTheme = ALLOWED_ANIME_THEMES.includes(e.target.value) ? e.target.value : "frieren";
    localStorage.setItem(STORAGE_ANIME_THEME, currentAnimeTheme);
    applyAnimeThemeAndWallpaper();
    window.MyAnimeAlertSync?.schedulePush();
  });

  document.getElementById("wallpaper-toggle-btn")?.addEventListener("click", () => {
    if (!isSignedInForPerks) return;
    wallpaperEnabled = !wallpaperEnabled;
    localStorage.setItem(STORAGE_WALLPAPER_ENABLED, JSON.stringify(wallpaperEnabled));
    applyAnimeThemeAndWallpaper();
    window.MyAnimeAlertSync?.schedulePush();
  });

  document.getElementById("wallpaper-dim-select")?.addEventListener("change", (e) => {
    if (!isSignedInForPerks) return;
    wallpaperDim = ALLOWED_WALLPAPER_DIMS.includes(e.target.value) ? e.target.value : "medium";
    localStorage.setItem(STORAGE_WALLPAPER_DIM, wallpaperDim);
    applyAnimeThemeAndWallpaper();
    window.MyAnimeAlertSync?.schedulePush();
  });

  document.getElementById("export-wishlist-btn")?.addEventListener("click", exportWishlistJson);
  document.getElementById("import-wishlist-btn")?.addEventListener("click", () => {
    document.getElementById("import-wishlist-file")?.click();
  });
  document.getElementById("import-wishlist-file")?.addEventListener("change", (e) => {
    importWishlistFile(e.target.files?.[0]);
    e.target.value = "";
  });

  document.querySelectorAll(".news-source-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".news-source-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      newsSourceFilter = chip.dataset.source;
      newsVisibleCount = NEWS_PER_PAGE;
      renderNews();
    });
  });

  document.getElementById("refresh-news-btn")?.addEventListener("click", () => fetchNews(true));
  document.getElementById("news-load-more-btn")?.addEventListener("click", () => {
    newsVisibleCount += NEWS_PER_PAGE;
    renderNews();
  });

  document.getElementById("modal-close")?.addEventListener("click", closeAnimeModal);
  document.getElementById("modal-backdrop")?.addEventListener("click", closeAnimeModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAnimeModal();
  });

  window.addEventListener("online", () => {
    isOnline = true;
    updateOfflineBanner();
    loadAnimePage(currentStatus, 1, false);
    loadTop10();
    refreshSavedWishlistItems();
    if (currentTab === "news") fetchNews(true);
  });

  window.addEventListener("offline", () => {
    isOnline = false;
    updateOfflineBanner();
  });
}

function registerServiceWorker() {
  if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch((err) => {
        console.warn("Service worker registration failed:", err?.message || err);
      });
    });
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  registerServiceWorker();
  detectStandaloneApp();
  const langSel = document.getElementById("lang-select");
  if (langSel) langSel.value = currentLang;

  applyTheme(currentTheme);
  ensureGridPickerControl();
  applyAnimeThemeAndWallpaper();
  updateWishlistCount();
  updateOfflineBanner();
  bindEvents();
  applyTranslations();

  const loadingEl = document.getElementById("loading");
  const safetyTimer = setTimeout(() => {
    if (loadingEl) loadingEl.classList.add("hidden");
    renderCurrentView();
  }, 6000);

  try {
    if (window.MyAnimeAlertSync?.init) {
      await window.MyAnimeAlertSync.init();
    }
    await Promise.allSettled([
      loadAnimePage(currentStatus, 1, false),
      loadTop10(),
      refreshSavedWishlistItems()
    ]);
  } catch (err) {
    console.warn("Startup error:", err);
  } finally {
    clearTimeout(safetyTimer);
    if (loadingEl) loadingEl.classList.add("hidden");
    renderCurrentView();
  }
});
