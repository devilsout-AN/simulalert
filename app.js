let animeCache = { NOT_YET_RELEASED: [], RELEASING: [], FINISHED: [] };
let pageState = {
  NOT_YET_RELEASED: { page: 1, hasNextPage: true },
  RELEASING: { page: 1, hasNextPage: true },
  FINISHED: { page: 1, hasNextPage: true }
};
let completedFallbackLoaded = false;
let completedFallbackLoading = false;
let isCompletedFallbackActive = false;
let isAutoLoadingFilteredPages = false;
let autoLoadedPagesForFilter = new Set();
let top10AllTime = [];
let liveSearchResults = [];
let isLiveSearching = false;
let searchDebounce = null;
let savedItems = JSON.parse(localStorage.getItem("simulalert_saved_items") || "{}");
let progressData = JSON.parse(localStorage.getItem("simulalert_progress") || "{}");
let wishlistSynced = false;
let newsCache = [];
let newsSourceFilter = "ALL";
let newsVisibleCount = 12;
let currentTab = "upcoming", currentStatus = "NOT_YET_RELEASED", selectedPlatform = "ALL", selectedGenre = "ALL", searchQuery = "", sortBy = "POPULARITY";
let currentLang = localStorage.getItem("simulalert_lang") || "en";
let currentTheme = localStorage.getItem("simulalert_theme") || "dark";

const SIDEBAR_MODES = ["top10", "recommendations", "news"];
let sidebarModeIndex = 0;
let sidebarRotationTimer = null;
let sidebarPausedByHover = false;

const ANIME_THEMES = {
  "frieren": {
    name: "1. Frieren: Beyond Journey’s End (Sage Slate)",
    className: "anime-theme-frieren",
    baseMode: "dark",
    swatches: ["#0c1218", "#141f29", "#5ea19c"],
    wallpaperUrl: "./wallpapers/frieren.jpg",
    sourceUrl: "https://alphacoders.com/frieren-beyond-journeys-end-wallpapers"
  },
  "black-clover": {
    name: "2. Black Clover (Anti-Magic Crimson)",
    className: "anime-theme-black-clover",
    baseMode: "dark",
    swatches: ["#110b0d", "#1f1317", "#e11d48"],
    wallpaperUrl: "./wallpapers/black-clover.jpg",
    sourceUrl: "https://alphacoders.com/black-clover-wallpapers"
  },
  "fmab": {
    name: "3. Fullmetal Alchemist: Brotherhood (Truth Brass)",
    className: "anime-theme-fmab",
    baseMode: "dark",
    swatches: ["#140e0a", "#231811", "#d97706"],
    wallpaperUrl: "./wallpapers/fmab.jpg",
    sourceUrl: "https://alphacoders.com/fullmetal-alchemist-brotherhood-wallpapers"
  },
  "chainsaw-man": {
    name: "4. Chainsaw Man (Public Safety Vermilion)",
    className: "anime-theme-chainsaw-man",
    baseMode: "dark",
    swatches: ["#0c0a0b", "#191416", "#ef4444"],
    wallpaperUrl: "./wallpapers/chainsaw-man.jpg",
    sourceUrl: "https://4kwallpapers.com/chainsaw-man"
  },
  "aot": {
    name: "5. Attack on Titan (Scout Emerald)",
    className: "anime-theme-aot",
    baseMode: "dark",
    swatches: ["#0b120e", "#142119", "#16a34a"],
    wallpaperUrl: "./wallpapers/aot.jpg",
    sourceUrl: "https://4kwallpapers.com/attack-on-titan"
  },
  "dungeon-meshi": {
    name: "6. Delicious in Dungeon (Feast Amber)",
    className: "anime-theme-dungeon-meshi",
    baseMode: "dark",
    swatches: ["#13100a", "#211c12", "#eab308"],
    wallpaperUrl: "./wallpapers/dungeon-meshi.jpg",
    sourceUrl: "https://alphacoders.com/delicious-in-dungeon-wallpapers"
  },
  "demon-slayer": {
    name: "7. Demon Slayer (Hinokami Flame)",
    className: "anime-theme-demon-slayer",
    baseMode: "dark",
    swatches: ["#0d0d1a", "#18172e", "#f97316"],
    wallpaperUrl: "./wallpapers/demon-slayer.jpg",
    sourceUrl: "https://alphacoders.com/demon-slayer-kimetsu-no-yaiba-wallpapers"
  },
  "jjk": {
    name: "8. Jujutsu Kaisen (Infinite Void Violet)",
    className: "anime-theme-jjk",
    baseMode: "dark",
    swatches: ["#090918", "#12112b", "#8b5cf6"],
    wallpaperUrl: "./wallpapers/jjk.jpg",
    sourceUrl: "https://4kwallpapers.com/jujutsu-kaisen"
  },
  "dandadan": {
    name: "9. DAN DA DAN (Turbo Spirit Cyan)",
    className: "anime-theme-dandadan",
    baseMode: "dark",
    swatches: ["#0c0b16", "#171528", "#06b6d4"],
    wallpaperUrl: "./wallpapers/dandadan.jpg",
    sourceUrl: "https://wallpapercave.com/dan-da-dan-4k-wallpapers"
  },
  "evangelion": {
    name: "10. Neon Genesis Evangelion (Unit-01 Violet)",
    className: "anime-theme-evangelion",
    baseMode: "dark",
    swatches: ["#0c0916", "#171128", "#a855f7"],
    wallpaperUrl: "./wallpapers/evangelion.jpg",
    sourceUrl: "https://alphacoders.com/neon-genesis-evangelion-4k-wallpapers"
  }
};

const ALL_ANIME_THEME_CLASSES = Object.values(ANIME_THEMES)
  .map((tObj) => tObj.className)
  .filter(Boolean);

let isSignedInUser = false;
let currentAnimeTheme = localStorage.getItem("simulalert_anime_theme") || "frieren";
let wallpaperEnabled = JSON.parse(localStorage.getItem("simulalert_wallpaper_enabled") ?? "true");
let wallpaperDim = localStorage.getItem("simulalert_wallpaper_dim") || "medium";
let customWallpaperUrl = localStorage.getItem("simulalert_custom_wallpaper") || "";

const PLATFORM_URLS = {
  "Crunchyroll": "https://www.crunchyroll.com/",
  "Netflix": "https://www.netflix.com/",
  "Disney Plus": "https://www.disneyplus.com/",
  "Amazon": "https://www.primevideo.com/",
  "Max": "https://www.hbomax.com/",
  "Hulu": "https://www.hulu.com/",
  "HIDIVE": "https://www.hidive.com/"
};

const I18N = {
  en: {
    tab_browse: "Browse", tab_wishlist: "Wishlist", tab_news: "News",
    hero_pill: "✨ Seasonal Simulcast Radar", hero_title: "Never miss a simulcast drop.",
    hero_desc: "Track currently airing & upcoming anime, search any series or film, and find where to stream.",
    btn_upcoming: "Upcoming", btn_airing: "Airing Now", search_placeholder: "Search any anime in database...",
    filter_genre_all: "All Genres", sort_pop: "Sort: Most Popular", sort_date: "Sort: Earliest Premiere", filter_all: "All Platforms",
    top_10_title: "🏆 Top 10 of All Time", top_10_sub: "Highest rated anime series & films",
    rec_title: "✨ Recommended For You", rec_sub: "Picks matching your taste & watchlist",
    newest_news_title: "📰 Newest Anime News", newest_news_sub: "Latest simulcast drops & announcements",
    offline_banner: "📡 You're offline — showing cached shows, posters & your saved wishlist.",
    reconnected_banner: "✅ Back online — live feeds & updates restored.",
    loading_msg: "Fetching anime database & posters...", news_title: "Quick Simulcast Updates",
    news_desc: "Live anime announcements, trailers, and streaming license drops.",
    news_all_sources: "All Sources", btn_more_news: "Load More Articles",
    news_loading: "Fetching latest anime news...", btn_refresh_news: "↻ Refresh Feed",
    alert_me: "+ Alert Me", in_wishlist: "🔔 In Wishlist", premiere: "Premiere", next_ep: "Next",
    watch_trailer: "▶ Watch Trailer", add_calendar: "📅 Add to Calendar",
    search_streaming_btn: "🔍 Find Where to Stream",
    empty_wish: "Your wishlist is empty. Tap '+ Alert Me' on any anime!",
    no_match: "No anime match those filters right now.",
    search_filter_narrowed: "No search matches for this platform/genre filter. Clear platform/genre to see all search results.",
    completed_fallback_note: "Showing completed anime because no airing titles matched this filter.",
    completed_badge: "✔ Completed",
    btn_load_more: "Load More Anime", loading_more: "Loading more...",
    wishlist_backup_hint: "Back up or restore your saved watchlist:",
    import_success: "Imported {count} anime into your wishlist!",
    import_error: "Could not import wishlist JSON. Please check the file format.",
    btn_export: "⬇ Export JSON", btn_import: "⬆ Import JSON",
    countdown_in: "In", countdown_today: "Drops today!",
    release_tba: "Release Date TBA", studio_label: "Studio", studio_tba: "Studio TBA",
    feature_film: "Feature Film", ongoing_tba: "Ongoing / TBA", eps_tba: "TBA", eps_suffix: "eps",
    season_1: "Season 1", season_n: "Season {n}", final_season: "Final Season", sequel_season: "Sequel Season", movie_label: "🎬 Movie",
    streaming_now: "Streaming Now ({year})", streaming_now_generic: "Streaming Now",
    ep_airing_label: "Ep {ep} • {date}",
    progress_label: "Watched: {watched}{total}",
    caught_up_badge: "✔ Caught Up",
    new_ep_badge: "🆕 New Ep Available",
    confirmed_date_badge: "📅 Confirmed Date",
    modal_loading_extra: "Loading franchise seasons & latest news...",
    franchise_header: "📺 Franchise History ({count} TV {seasonWord} Tracked)",
    season_singular: "Season", season_plural: "Seasons",
    status_released: "Released", status_airing: "Airing Now", status_upcoming: "Upcoming",
    standalone_movie: "• Standalone or upcoming theatrical release.",
    first_tv_season: "• First TV season in this series.",
    watch_on_label: "Watch on:",
    search_streaming_for: "Find where to stream {title} ↗",
    latest_news_header: "📰 Latest News & Updates",
    view_news_for: "View latest announcements & news for {title} →",
    franchise_error: "Could not load season history ({error}).",
    search_failed: "Search failed. Please try again.",
    feed_error: "Feed error ({err1} / {err2}). Please refresh.",
    no_synopsis: "No synopsis available yet.",
    news_fallback_summary: "Read the full story on the source site.",
    genres: {
      "Action": "Action", "Adventure": "Adventure", "Comedy": "Comedy", "Drama": "Drama",
      "Fantasy": "Fantasy", "Horror": "Horror", "Mystery": "Mystery", "Romance": "Romance",
      "Sci-Fi": "Sci-Fi", "Slice of Life": "Slice of Life", "Sports": "Sports",
      "Supernatural": "Supernatural", "Suspense": "Suspense", "Thriller": "Thriller",
      "Ecchi": "Ecchi", "Mecha": "Mecha", "Music": "Music", "Psychological": "Psychological"
    }
  },
  es: {
    tab_browse: "Explorar", tab_wishlist: "Lista", tab_news: "Noticias",
    hero_pill: "✨ Radar de Estrenos Simulcast", hero_title: "No te pierdas ningún estreno de anime.",
    hero_desc: "Sigue los animes en emisión y próximos estrenos, busca cualquier título y descubre dónde verlo.",
    btn_upcoming: "Próximos", btn_airing: "En Emisión", search_placeholder: "Buscar cualquier anime...",
    filter_genre_all: "Todos los Géneros", sort_pop: "Orden: Más Populares", sort_date: "Orden: Estreno Más Cercano", filter_all: "Todas las Plataformas",
    top_10_title: "🏆 Top 10 de Todos los Tiempos", top_10_sub: "Animes mejor calificados de la historia",
    rec_title: "✨ Recomendados Para Ti", rec_sub: "Sugerencias según tu lista y gustos",
    newest_news_title: "📰 Noticias Más Recientes", newest_news_sub: "Últimos anuncios y estrenos simulcast",
    offline_banner: "📡 Sin conexión — mostrando animes en caché, pósters y tu lista guardada.",
    reconnected_banner: "✅ Conexión restaurada — feeds en vivo activos.",
    loading_msg: "Cargando base de datos de anime y pósters...", news_title: "Actualizaciones en Vivo",
    news_desc: "Anuncios recientes, tráilers y nuevas licencias de streaming.",
    news_all_sources: "Todas las Fuentes", btn_more_news: "Cargar Más Artículos",
    news_loading: "Cargando noticias de anime...", btn_refresh_news: "↻ Actualizar",
    alert_me: "+ Avisarme", in_wishlist: "🔔 En Mi Lista", premiere: "Estreno", next_ep: "Próximo",
    watch_trailer: "▶ Ver Tráiler", add_calendar: "📅 Añadir al Calendario",
    search_streaming_btn: "🔍 Buscar Dónde Ver",
    empty_wish: "Tu lista está vacía. ¡Toca '+ Avisarme' en cualquier anime!",
    no_match: "No hay animes que coincidan con esos filtros.",
    search_filter_narrowed: "Sin resultados para este filtro de plataforma/género. Quita el filtro para ver toda la búsqueda.",
    completed_fallback_note: "Mostrando animes finalizados porque no hay títulos en emisión con este filtro.",
    completed_badge: "✔ Finalizado",
    btn_load_more: "Cargar Más Animes", loading_more: "Cargando más...",
    wishlist_backup_hint: "Respalda o restaura tu lista guardada:",
    import_success: "¡Se importaron {count} animes a tu lista!",
    import_error: "No se pudo importar el JSON. Revisa el formato del archivo.",
    btn_export: "⬇ Exportar JSON", btn_import: "⬆ Importar JSON",
    countdown_in: "En", countdown_today: "¡Estrena hoy!",
    release_tba: "Fecha por confirmar", studio_label: "Estudio", studio_tba: "Estudio por confirmar",
    feature_film: "Película", ongoing_tba: "En curso / Por confirmar", eps_tba: "Por confirmar", eps_suffix: "eps",
    season_1: "Temporada 1", season_n: "Temporada {n}", final_season: "Temporada Final", sequel_season: "Secuela", movie_label: "🎬 Película",
    streaming_now: "Disponible ({year})", streaming_now_generic: "Disponible",
    ep_airing_label: "Ep {ep} • {date}",
    progress_label: "Vistos: {watched}{total}",
    caught_up_badge: "✔ Al Día",
    new_ep_badge: "🆕 Nuevo Ep",
    confirmed_date_badge: "📅 Fecha Confirmada",
    modal_loading_extra: "Cargando temporadas de la franquicia y noticias...",
    franchise_header: "📺 Historial de Franquicia ({count} {seasonWord} de TV)",
    season_singular: "Temporada", season_plural: "Temporadas",
    status_released: "Estrenado", status_airing: "En emisión", status_upcoming: "Próximo",
    standalone_movie: "• Estreno en cines o película independiente.",
    first_tv_season: "• Primera temporada de TV de esta serie.",
    watch_on_label: "Ver en:",
    search_streaming_for: "Buscar dónde ver {title} ↗",
    latest_news_header: "📰 Últimas Noticias y Novedades",
    view_news_for: "Ver noticias y anuncios de {title} →",
    franchise_error: "No se pudo cargar el historial ({error}).",
    search_failed: "Error al buscar. Inténtalo de nuevo.",
    feed_error: "Error al cargar ({err1} / {err2}). Actualiza la página.",
    no_synopsis: "Sinopsis aún no disponible.",
    news_fallback_summary: "Lee la noticia completa en el sitio original.",
    genres: {
      "Action": "Acción", "Adventure": "Aventura", "Comedy": "Comedia", "Drama": "Drama",
      "Fantasy": "Fantasía", "Horror": "Terror", "Mystery": "Misterio", "Romance": "Romance",
      "Sci-Fi": "Ciencia ficción", "Slice of Life": "Recuentos de la vida", "Sports": "Deportes",
      "Supernatural": "Sobrenatural", "Suspense": "Suspenso", "Thriller": "Suspenso",
      "Ecchi": "Ecchi", "Mecha": "Mecha", "Music": "Música", "Psychological": "Psicológico"
    }
  },
  ja: {
    tab_browse: "一覧", tab_wishlist: "お気に入り", tab_news: "ニュース",
    hero_pill: "✨ サイマル配信レーダー", hero_title: "新作アニメの配信を見逃さない。",
    hero_desc: "放送中・放送予定のアニメや全作品データベースを検索し、配信サイトを確認できます。",
    btn_upcoming: "放送予定", btn_airing: "放送中", search_placeholder: "すべてのアニメを検索...",
    filter_genre_all: "すべてのジャンル", sort_pop: "並び替え: 人気順", sort_date: "並び替え: 放送日が近い順", filter_all: "すべての配信サイト",
    top_10_title: "🏆 歴代アニメ評価 TOP10", top_10_sub: "歴代最高評価のアニメ作品",
    rec_title: "✨ おすすめアニメ", rec_sub: "リストや好みに合わせたピックアップ",
    newest_news_title: "📰 最新アニメニュース", newest_news_sub: "最新の配信・発表ニュース",
    offline_banner: "📡 オフライン中 — キャッシュ済みの作品・ポスター・リストを表示中。",
    reconnected_banner: "✅ オンラインに復帰しました。",
    loading_msg: "アニメデータベースを読み込み中...", news_title: "最新アニメニュース",
    news_desc: "最新のアニメ発表・PV・配信決定情報。",
    news_all_sources: "すべての配信元", btn_more_news: "記事をもっと見る",
    news_loading: "最新ニュースを取得中...", btn_refresh_news: "↻ 更新",
    alert_me: "+ 通知登録", in_wishlist: "🔔 登録済み", premiere: "放送予定", next_ep: "次回",
    watch_trailer: "▶ 予告編を見る", add_calendar: "📅 カレンダーに追加",
    search_streaming_btn: "🔍 配信先を検索",
    empty_wish: "リストは空です。「+ 通知登録」で追加しましょう！",
    no_match: "条件に一致するアニメが見つかりません。",
    search_filter_narrowed: "この配信サイト・ジャンル条件に合う検索結果がありません。条件を解除して全検索結果をご確認ください。",
    completed_fallback_note: "放送中の該当作品がないため、完結済みのアニメを表示しています。",
    completed_badge: "✔ 完結済み",
    btn_load_more: "もっと読み込む", loading_more: "読み込み中...",
    wishlist_backup_hint: "ウォッチリストのバックアップ・復元:",
    import_success: "{count}件のアニメをリストに読み込みました！",
    import_error: "JSONを読み込めませんでした。ファイル形式を確認してください。",
    btn_export: "⬇ JSON出力", btn_import: "⬆ JSON読込",
    countdown_in: "あと", countdown_today: "本日配信！",
    release_tba: "放送時期未定", studio_label: "制作", studio_tba: "制作未定",
    feature_film: "劇場版", ongoing_tba: "放送中 / 未定", eps_tba: "未定", eps_suffix: "話",
    season_1: "第1期", season_n: "第{n}期", final_season: "ファイナルシーズン", sequel_season: "続編", movie_label: "🎬 映画",
    streaming_now: "配信中（{year}）", streaming_now_generic: "配信中",
    ep_airing_label: "第{ep}話 • {date}",
    progress_label: "視聴済み: {watched}{total}",
    caught_up_badge: "✔ 追いついた",
    new_ep_badge: "🆕 新着あり",
    confirmed_date_badge: "📅 配信日確定",
    modal_loading_extra: "シリーズ履歴と最新ニュースを読み込み中...",
    franchise_header: "📺 シリーズ履歴（TVアニメ {count}作品）",
    season_singular: "期", season_plural: "期",
    status_released: "放送終了", status_airing: "放送中", status_upcoming: "放送予定",
    standalone_movie: "• 劇場公開作品。",
    first_tv_season: "• このシリーズの第1作目。",
    watch_on_label: "配信サイト:",
    search_streaming_for: "{title} の配信先を検索 ↗",
    latest_news_header: "📰 最新ニュース・情報",
    view_news_for: "{title} の最新ニュースを見る →",
    franchise_error: "シリーズ履歴を読み込めませんでした（{error}）。",
    search_failed: "検索に失敗しました。もう一度お試しください。",
    feed_error: "取得エラー（{err1} / {err2}）。更新してください。",
    no_synopsis: "あらすじはまだありません。",
    news_fallback_summary: "配信元の記事で詳細をご確認ください。",
    genres: {
      "Action": "アクション", "Adventure": "アドベンチャー", "Comedy": "コメディ", "Drama": "ドラマ",
      "Fantasy": "ファンタジー", "Horror": "ホラー", "Mystery": "ミステリー", "Romance": "ロマンス",
      "Sci-Fi": "SF", "Slice of Life": "日常", "Sports": "スポーツ",
      "Supernatural": "超常・オカルト", "Suspense": "サスペンス", "Thriller": "スリラー",
      "Ecchi": "エッチ", "Mecha": "メカ", "Music": "音楽", "Psychological": "サイコロジカル"
    }
  }
};

const NEWS_FEEDS = [
  { source: "ANN", url: "https://www.animenewsnetwork.com/all/rss.xml?ann-edition=us" },
  { source: "Crunchyroll", url: "https://feeds.feedburner.com/crunchyroll/rss/anime" },
  { source: "MyAnimeList", url: "https://myanimelist.net/rss/news.xml" },
  { source: "Otaku News", url: "https://www.otakunews.com/rss/rss.xml" }
];

const fallbackNews = [
  { source: "ANN", tag: "Streaming Drop", title: "Crunchyroll Confirms Global Simulcast Lineup for Upcoming Season", summary: "Over 30 new and returning series will stream same-day with subtitles starting next month.", link: "https://www.animenewsnetwork.com/", thumb: "", pubDate: "", timestamp: 0 },
  { source: "Crunchyroll", tag: "Release Date", title: "New Sci-Fi Action Original Locks In Premiere Window", summary: "The studio released a 60-second teaser confirming Episode 1 drops globally on Netflix and Disney+.", link: "https://www.crunchyroll.com/news", thumb: "", pubDate: "", timestamp: 0 },
  { source: "MyAnimeList", tag: "Community", title: "Top Anticipated Anime Series Highlighted Ahead of New Season", summary: "Fans weigh in on staff announcements, key visuals, and upcoming premiere dates.", link: "https://myanimelist.net/news", thumb: "", pubDate: "", timestamp: 0 },
  { source: "Otaku News", tag: "Events & Releases", title: "Anime & Japanese Pop Culture Round-Up: Screenings, Merch & More", summary: "Catch up on international screenings, exhibitions, and new anime releases.", link: "https://www.otakunews.com/", thumb: "", pubDate: "", timestamp: 0 }
];

function isStandaloneAppMode() {
  const displayModeStandalone = typeof window.matchMedia === "function"
    && (window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(display-mode: fullscreen)").matches);
  const iosStandalone = Boolean(window.navigator && window.navigator.standalone === true);
  return displayModeStandalone || iosStandalone;
}

function syncStandaloneAppMode() {
  document.body.classList.toggle("is-standalone-app", isStandaloneAppMode());
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function isBlockedAdultEntry(itemOrAnime) {
  if (!itemOrAnime) return false;
  const genres = itemOrAnime.genres || [];
  return genres.some((g) => String(g).toLowerCase() === "hentai");
}

function t(key, vars = {}) {
  const dict = I18N[currentLang] || I18N.en;
  let str = dict[key] !== undefined ? dict[key] : (I18N.en[key] !== undefined ? I18N.en[key] : key);
  Object.entries(vars).forEach(([k, v]) => {
    str = str.replaceAll(`{${k}}`, String(v));
  });
  return str;
}

function translateGenre(genre) {
  const genreMap = (I18N[currentLang] && I18N[currentLang].genres) || {};
  return genreMap[genre] || I18N.en.genres[genre] || genre;
}

function formatEpisodesLabel(format, episodesCount) {
  if (format === "MOVIE") return t("feature_film");
  if (episodesCount) return `${episodesCount} ${t("eps_suffix")}`;
  return format === "NOT_YET_RELEASED" ? t("eps_tba") : t("ongoing_tba");
}

function formatStudioLabel(studio) {
  if (!studio || studio === "Studio TBA") return t("studio_tba");
  return studio;
}

function formatReleaseDateLabel(releaseDate) {
  if (!releaseDate || releaseDate === "Release Date TBA") return t("release_tba");
  return releaseDate.replaceAll("TBA", t("eps_tba"));
}

function getPlatformDeepLink(platform, title) {
  if (PLATFORM_URLS[platform]) return PLATFORM_URLS[platform];
  const u = new URL("https://www.justwatch.com/us/search");
  u.searchParams.set("q", title || "");
  return u.toString();
}

function getWatchedCount(id) {
  const val = Number(progressData[id] || 0);
  return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
}

function getLatestReleasedEpisode(anime) {
  if (anime.status === "RELEASING" && anime.nextEpisode && anime.nextEpisode > 1) {
    return anime.nextEpisode - 1;
  }
  if (anime.status === "FINISHED" && anime.episodesCount) {
    return anime.episodesCount;
  }
  return null;
}

function isCaughtUp(anime) {
  const watched = getWatchedCount(anime.id);
  if (watched <= 0) return false;
  if (anime.episodesCount && watched >= anime.episodesCount) return true;
  const latestAired = getLatestReleasedEpisode(anime);
  if (anime.status === "RELEASING" && latestAired && watched >= latestAired) return true;
  return false;
}

function hasNewEpisodeAvailable(anime) {
  if (anime.status !== "RELEASING") return false;
  const latestAired = getLatestReleasedEpisode(anime);
  if (!latestAired) return false;
  return getWatchedCount(anime.id) < latestAired;
}

function updateEpisodeProgress(id, delta, modalOpenId = null) {
  const anime = findAnimeById(id);
  if (!anime) return;
  const maxCap = anime.episodesCount || 999;
  const nextVal = Math.max(0, Math.min(maxCap, getWatchedCount(id) + delta));
  if (nextVal === 0) {
    delete progressData[id];
  } else {
    progressData[id] = nextVal;
  }
  localStorage.setItem("simulalert_progress", JSON.stringify(progressData));
  window.SimulAlertSync?.schedulePush();
  renderAnime();
  if (modalOpenId !== null) openModal(modalOpenId);
}

function updateOfflineBanner(reconnectedNotice = false) {
  const banner = document.getElementById("offline-banner");
  if (!banner) return;
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;

  if (offline) {
    banner.classList.remove("hidden", "reconnected");
    banner.querySelector("span").textContent = t("offline_banner");
    document.body.classList.add("has-offline-banner");
  } else if (reconnectedNotice) {
    banner.classList.remove("hidden");
    banner.classList.add("reconnected");
    banner.querySelector("span").textContent = t("reconnected_banner");
    document.body.classList.add("has-offline-banner");
    setTimeout(() => {
      if (navigator.onLine) {
        banner.classList.add("hidden");
        banner.classList.remove("reconnected");
        document.body.classList.remove("has-offline-banner");
      }
    }, 3500);
  } else {
    banner.classList.add("hidden");
    banner.classList.remove("reconnected");
    document.body.classList.remove("has-offline-banner");
  }
}

function sanitizeImageUrl(url) {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("./") || trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch (_) {}
  return "";
}

function applyWallpaperLayer() {
  const preset = ANIME_THEMES[currentAnimeTheme] || ANIME_THEMES["frieren"];
  const safeDim = ["light", "medium", "heavy"].includes(wallpaperDim) ? wallpaperDim : "medium";
  document.body.setAttribute("data-wallpaper-dim", safeDim);

  const chosenUrl = isSignedInUser
    ? (sanitizeImageUrl(customWallpaperUrl) || sanitizeImageUrl(preset.wallpaperUrl))
    : "";

  const showWallpaper = Boolean(isSignedInUser && wallpaperEnabled && chosenUrl);
  document.body.classList.toggle("wallpaper-off", !showWallpaper);

  if (showWallpaper) {
    document.body.style.setProperty("--wallpaper-image", `url("${chosenUrl.replace(/"/g, "%22")}")`);
  } else {
    document.body.style.setProperty("--wallpaper-image", "none");
  }
}

function renderThemeSwatches(themeKey) {
  const wrap = document.getElementById("theme-swatches");
  if (!wrap) return;
  wrap.innerHTML = "";
  const preset = ANIME_THEMES[themeKey] || ANIME_THEMES["frieren"];
  (preset.swatches || []).forEach((hex) => {
    const dot = document.createElement("span");
    dot.className = "theme-swatch-dot";
    dot.style.backgroundColor = hex;
    wrap.appendChild(dot);
  });
}

function syncPerkControlsUI() {
  const select = document.getElementById("anime-theme-select");
  const toggle = document.getElementById("wallpaper-toggle");
  const dimSelect = document.getElementById("wallpaper-dim-select");
  const customInput = document.getElementById("custom-wallpaper-url");

  if (select) {
    if (!select.options.length) {
      Object.entries(ANIME_THEMES).forEach(([key, cfg]) => {
        const opt = document.createElement("option");
        opt.value = key;
        opt.textContent = cfg.name;
        select.appendChild(opt);
      });
    }
    select.value = ANIME_THEMES[currentAnimeTheme] ? currentAnimeTheme : "frieren";
  }

  if (toggle) toggle.checked = Boolean(wallpaperEnabled);
  if (dimSelect) dimSelect.value = wallpaperDim;
  if (customInput) customInput.value = customWallpaperUrl;
  renderThemeSwatches(currentAnimeTheme);
}

function applyActiveThemeState() {
  document.body.classList.remove(...ALL_ANIME_THEME_CLASSES, "light-mode");

  if (isSignedInUser && ANIME_THEMES[currentAnimeTheme]) {
    const preset = ANIME_THEMES[currentAnimeTheme];
    if (preset.className) {
      document.body.classList.add(preset.className);
    }
    currentTheme = preset.baseMode || "dark";
    localStorage.setItem("simulalert_theme", currentTheme);
  } else if (currentTheme === "light") {
    document.body.classList.add("light-mode");
  }

  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) themeBtn.textContent = currentTheme === "light" ? "🌙" : "☀️";

  applyWallpaperLayer();
  syncPerkControlsUI();
}

function setSignedInThemePerks(signedIn, cloudPrefs = null) {
  isSignedInUser = Boolean(signedIn);

  if (cloudPrefs && typeof cloudPrefs === "object") {
    if (cloudPrefs.animeTheme && ANIME_THEMES[cloudPrefs.animeTheme]) {
      currentAnimeTheme = cloudPrefs.animeTheme;
      localStorage.setItem("simulalert_anime_theme", currentAnimeTheme);
    }
    if (typeof cloudPrefs.wallpaperEnabled === "boolean") {
      wallpaperEnabled = cloudPrefs.wallpaperEnabled;
      localStorage.setItem("simulalert_wallpaper_enabled", JSON.stringify(wallpaperEnabled));
    }
    if (cloudPrefs.wallpaperDim && ["light", "medium", "heavy"].includes(cloudPrefs.wallpaperDim)) {
      wallpaperDim = cloudPrefs.wallpaperDim;
      localStorage.setItem("simulalert_wallpaper_dim", wallpaperDim);
    }
    if (typeof cloudPrefs.customWallpaperUrl === "string") {
      customWallpaperUrl = cloudPrefs.customWallpaperUrl;
      localStorage.setItem("simulalert_custom_wallpaper", customWallpaperUrl);
    }
  }

  if (!isSignedInUser) {
    currentTheme = localStorage.getItem("simulalert_theme") || "dark";
  }

  applyActiveThemeState();
}

window.setSignedInThemePerks = setSignedInThemePerks;

function applyLanguage(lang) {
  currentLang = lang;
  localStorage.setItem("simulalert_lang", lang);
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  updateGenreOptions();
  renderAnime();
  renderTop10Sidebar();
  updateOfflineBanner(false);
  if (currentTab === "news" && newsCache.length > 0) renderNewsList(newsCache);
}

function applyTheme(theme) {
  currentTheme = theme;
  localStorage.setItem("simulalert_theme", theme);
  if (isSignedInUser) {
    isSignedInUser = false;
  }
  applyActiveThemeState();
}

function stripHtml(html) {
  if (!html) return t("no_synopsis");
  const doc = new DOMParser().parseFromString(html, "text/html");
  return doc.body.textContent || t("no_synopsis");
}

function detectSeasonLabel(title, relationsEdges, format) {
  if (format === "MOVIE") return "MOVIE";
  if (format === "OVA" || format === "ONA") return format;
  if (format === "SPECIAL") return "SPECIAL";

  const str = title || "";
  const seasonMatch = str.match(/Season\s*(\d+)/i) || str.match(/(\d+)(?:nd|rd|th)\s*Season/i) || str.match(/\bS(\d+)\b/i);
  if (seasonMatch) return `SEASON_${seasonMatch.at(1)}`;
  if (/Part\s*(\d+)/i.test(str)) return `PART_${str.match(/Part\s*(\d+)/i).at(1)}`;
  if (/Final Season/i.test(str)) return "FINAL_SEASON";
  const hasPrequel = (relationsEdges || []).some((e) => e.relationType === "PREQUEL");
  if (hasPrequel) return "SEQUEL_SEASON";
  return "SEASON_1";
}

function formatSeasonLabel(code) {
  if (!code || code === "Season 1" || code === "SEASON_1") return t("season_1");
  if (code === "🎬 Movie" || code === "MOVIE") return t("movie_label");
  if (code === "Final Season" || code === "FINAL_SEASON") return t("final_season");
  if (code === "Sequel Season" || code === "SEQUEL_SEASON") return t("sequel_season");
  if (code.startsWith("SEASON_")) return t("season_n", { n: code.replace("SEASON_", "") });
  if (code.startsWith("PART_")) return `${t("season_1")} (Part ${code.replace("PART_", "")})`;
  return code;
}

function buildYoutubeUrl(videoId) {
  if (!videoId) return null;
  const u = new URL("https://www.youtube.com/watch");
  u.searchParams.set("v", videoId);
  return u.toString();
}

function extractYoutubeVideoId(urlOrId) {
  if (!urlOrId) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(urlOrId)) return urlOrId;
  try {
    const u = new URL(urlOrId);
    if (u.hostname.includes("youtu.be")) {
      return u.pathname.replace("/", "").slice(0, 11) || null;
    }
    const v = u.searchParams.get("v");
    if (v) return v.slice(0, 11);
    const embedMatch = u.pathname.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch) return embedMatch[1];
  } catch (_) {}
  return null;
}

function detectPlatformFromLink(link) {
  if (!link || link.type === "INFO") return null;
  const site = String(link.site || "").toLowerCase();
  const url = String(link.url || "").toLowerCase();

  if (site.includes("crunchyroll") || url.includes("crunchyroll")) return "Crunchyroll";
  if (site.includes("netflix") || url.includes("netflix")) return "Netflix";
  if (site.includes("disney") || url.includes("disneyplus") || site.includes("star+") || url.includes("disneyplus")) return "Disney Plus";
  if (site.includes("hulu") || url.includes("hulu")) return "Hulu";
  if (site.includes("hidive") || url.includes("hidive")) return "HIDIVE";
  if (
    site.includes("max") ||
    site.includes("hbo") ||
    site.includes("adult swim") ||
    url.includes("max.com") ||
    url.includes("hbomax") ||
    url.includes("adultswim")
  ) return "Max";
  if (
    site.includes("amazon") ||
    site.includes("prime") ||
    url.includes("primevideo") ||
    url.includes("amazon")
  ) return "Amazon";
  return null;
}

function hasConfirmedReleaseDate(anime) {
  if (!anime) return false;
  if (anime.exactAiringMs) return true;
  if (anime.hasExactDate && anime.sortTimestamp < 9999999999999) return true;
  return Boolean(anime.releaseDate && /^\d{4}-\d{2}-\d{2}$/.test(anime.releaseDate));
}

function formatCountdown(targetMs) {
  if (!targetMs || targetMs >= 9999999999999) return "";
  const diff = targetMs - Date.now();
  if (diff <= 0) return "";
  const totalHours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days === 0 && hours === 0) return t("countdown_today");
  if (days === 0) return `${t("countdown_in")} ${hours}h`;
  return `${t("countdown_in")} ${days}d ${hours}h`;
}

function formatAiringBadge(anime) {
  if (anime.status === "RELEASING" && anime.nextEpisode && anime.nextAiringMs) {
    const epDate = new Date(anime.nextAiringMs).toLocaleDateString(
      currentLang === "ja" ? "ja-JP" : (currentLang === "es" ? "es-ES" : undefined),
      { month: "short", day: "numeric" }
    );
    return t("ep_airing_label", { ep: anime.nextEpisode, date: epDate });
  }
  if (anime.status === "FINISHED") {
    return anime.releaseYear ? t("streaming_now", { year: anime.releaseYear }) : t("streaming_now_generic");
  }
  return anime.airingInfo || "";
}

function downloadICS(anime) {
  if (!hasConfirmedReleaseDate(anime)) return;
  const startMs = anime.exactAiringMs || anime.sortTimestamp;
  if (!startMs || startMs >= 9999999999999) return;

  const start = new Date(startMs);
  const end = new Date(startMs + 30 * 60 * 1000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const cleanText = (str) => String(str || "").replace(/[\r\n]+/g, " ").replace(/,/g, "\\,");

  const airText = formatAiringBadge(anime);
  const summary = airText
    ? `${anime.title} (${airText})`
    : `${anime.title} — ${t("premiere")}`;
  const description = `${t("watch_on_label")} ${anime.platforms.map(formatPlatformLabel).join(", ")}. ${anime.description.slice(0, 220)}`;

  const icsLines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SimulAlert//Anime Release Tracker//EN",
    "BEGIN:VEVENT",
    `UID:simulalert-${anime.id}-${startMs}@simulalert.app`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${cleanText(summary)}`,
    `DESCRIPTION:${cleanText(description)}`,
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");

  const blob = new Blob([icsLines], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${anime.title.replace(/[^a-z0-9]+/gi, "_").toLowerCase()}_simulalert.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function mapAniListMedia(item, forcedStatus = null) {
  const links = item.externalLinks || [];
  const platforms = links
    .map(detectPlatformFromLink)
    .filter(Boolean);

  const platformLinks = {};
  links.forEach((l) => {
    const p = detectPlatformFromLink(l);
    if (p && l.url && !platformLinks[p]) {
      platformLinks[p] = l.url;
    }
  });

  const y = item.startDate?.year, m = item.startDate?.month, d = item.startDate?.day;
  const dateStr = y ? `${y}-${String(m || "TBA").padStart(2, "0")}-${String(d || "TBA").padStart(2, "0")}` : "Release Date TBA";
  const exactAiringMs = item.nextAiringEpisode?.airingAt ? item.nextAiringEpisode.airingAt * 1000 : null;
  const sortTimestamp = exactAiringMs || (y && m && d ? new Date(y, m - 1, d, 12, 0, 0).getTime() : (y ? new Date(y, (m || 12) - 1, d || 28).getTime() : 9999999999999));
  const resolvedStatus = forcedStatus || item.status || "NOT_YET_RELEASED";

  let airingInfo = "";
  if (resolvedStatus === "RELEASING" && item.nextAiringEpisode && exactAiringMs) {
    const epDate = new Date(exactAiringMs);
    airingInfo = `Ep ${item.nextAiringEpisode.episode} • ${epDate.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
  } else if (resolvedStatus === "FINISHED") {
    airingInfo = `Streaming Now (${y || "Released"})`;
  }

  const trailerUrl = item.trailer?.site === "youtube" ? buildYoutubeUrl(item.trailer.id) : null;
  const studioNodes = item.studios?.nodes || [];
  const displayTitle = item.title?.english || item.title?.romaji || "Untitled";
  const seasonLabel = detectSeasonLabel(displayTitle + " " + (item.title?.romaji || ""), item.relations?.edges, item.format);

  return {
    id: item.id,
    title: displayTitle,
    seasonLabel,
    format: item.format || "TV",
    status: resolvedStatus,
    cover: item.coverImage?.extraLarge || item.coverImage?.large || "",
    releaseDate: dateStr,
    releaseYear: y || null,
    nextEpisode: item.nextAiringEpisode?.episode || null,
    airingInfo,
    exactAiringMs,
    hasExactDate: Boolean(exactAiringMs || (y && m && d)),
    sortTimestamp,
    description: stripHtml(item.description),
    genres: item.genres || [],
    episodesCount: item.episodes || null,
    studio: studioNodes.length > 0 ? studioNodes.at(0).name : "Studio TBA",
    trailerUrl,
    platforms: platforms.length > 0 ? Array.from(new Set(platforms)) : ["Platform TBA"],
    platformLinks
  };
}

function adaptKitsuFallbackItem(item, status) {
  const startDate = item.startDate || "Release Date TBA";
  const parsedMs = item.startDate && /^\d{4}-\d{2}-\d{2}$/.test(item.startDate)
    ? Date.parse(`${item.startDate}T12:00:00Z`)
    : 9999999999999;

  const mappedPlatforms = Array.isArray(item.streamingLinks) && item.streamingLinks.length > 0
    ? item.streamingLinks
        .map((s) => (typeof s === "string" ? detectPlatformFromLink({ site: s, url: s }) || s : detectPlatformFromLink(s) || s.name))
        .filter(Boolean)
    : ["Platform TBA"];

  return {
    id: item.id,
    title: item.title || "Untitled",
    seasonLabel: detectSeasonLabel(item.title || "", [], "TV"),
    format: "TV",
    status: status || item.status || "FINISHED",
    cover: item.coverImage || "",
    releaseDate: startDate,
    releaseYear: item.startDate ? Number(item.startDate.slice(0, 4)) || null : null,
    nextEpisode: null,
    airingInfo: status === "FINISHED" ? `Streaming Now (${item.startDate ? item.startDate.slice(0, 4) : "Released"})` : "",
    exactAiringMs: item.nextAiringAt || null,
    hasExactDate: Boolean(item.nextAiringAt || (item.startDate && /^\d{4}-\d{2}-\d{2}$/.test(item.startDate))),
    sortTimestamp: item.nextAiringAt || parsedMs,
    description: item.synopsis || t("no_synopsis"),
    genres: Array.isArray(item.genres) ? item.genres : [],
    episodesCount: item.episodeCount ?? null,
    studio: "Studio TBA",
    trailerUrl: null,
    platforms: Array.from(new Set(mappedPlatforms)),
    platformLinks: {}
  };
}

async function fetchKitsuFallback(status, page = 1) {
  if (!window.SimulAlertFallback || typeof window.SimulAlertFallback.fetchAnime !== "function") {
    throw new Error("Kitsu fallback unavailable");
  }
  const limit = 20;
  const offset = Math.max(0, (Number(page) - 1) * limit);
  const rawItems = await window.SimulAlertFallback.fetchAnime({
    status,
    search: searchQuery,
    sort: sortBy,
    limit,
    offset
  });
  const items = (Array.isArray(rawItems) ? rawItems : [])
    .map((entry) => adaptKitsuFallbackItem(entry, status))
    .filter((a) => !isBlockedAdultEntry(a));

  return {
    items,
    hasNextPage: items.length >= limit
  };
}

async function fetchAniList(status, page = 1) {
  const url = "https://graphql.anilist.co";
  const query = `query ($status: MediaStatus, $page: Int) {
    Page(page: $page, perPage: 50) {
      pageInfo { hasNextPage }
      media(type: ANIME, status: $status, isAdult: false, sort: POPULARITY_DESC) {
        id format status
        title { english romaji }
        description(asHtml: false)
        genres episodes
        studios(isMain: true) { nodes { name } }
        trailer { id site }
        coverImage { extraLarge large }
        startDate { year month day }
        nextAiringEpisode { episode airingAt }
        externalLinks { site url type }
        relations { edges { relationType } }
      }
    }
  }`;
  const res = await fetchWithTimeout(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({ query, variables: { status, page } })
  }, 8000);
  if (!res.ok) throw new Error("AniList " + res.status);
  const json = await res.json();
  const items = (json.data?.Page?.media || [])
    .map((m) => mapAniListMedia(m, status))
    .filter((a) => !isBlockedAdultEntry(a));

  return {
    items,
    hasNextPage: Boolean(json.data?.Page?.pageInfo?.hasNextPage)
  };
}

async function fetchJikanFinished(page = 1) {
  const res = await fetchWithTimeout(`https://api.jikan.moe/v4/anime?status=complete&sfw=true&order_by=popularity&sort=asc&page=${page}`, {}, 8000);
  if (!res.ok) throw new Error("Jikan complete " + res.status);
  const json = await res.json();

  const items = (json.data || [])
    .map((item) => {
      const streaming = (item.streaming || [])
        .map((s) => detectPlatformFromLink({ site: s.name, url: s.url }))
        .filter(Boolean);

      const platformLinks = {};
      (item.streaming || []).forEach((s) => {
        const p = detectPlatformFromLink({ site: s.name, url: s.url });
        if (p && s.url && !platformLinks[p]) platformLinks[p] = s.url;
      });

      const yr = item.year || (item.aired?.from ? new Date(item.aired.from).getFullYear() : null);
      const dateStr = item.aired?.string && item.aired.string !== "Not available"
        ? item.aired.string.split(" to ").at(0)
        : (yr ? `${yr}` : "Release Date TBA");
      const sortTimestamp = item.aired?.from ? new Date(item.aired.from).getTime() : 9999999999999;
      const studios = item.studios || [];
      const displayTitle = item.title_english || item.title;
      const fmt = (item.type || "TV").toUpperCase();
      const seasonLabel = detectSeasonLabel(displayTitle + " " + (item.title || ""), [], fmt);

      return {
        id: item.mal_id,
        title: displayTitle,
        seasonLabel,
        format: fmt,
        status: "FINISHED",
        cover: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url || "",
        releaseDate: dateStr,
        releaseYear: yr || null,
        nextEpisode: null,
        airingInfo: `Streaming Now (${yr || "Released"})`,
        exactAiringMs: null,
        hasExactDate: Boolean(item.aired?.from),
        sortTimestamp,
        description: item.synopsis || t("no_synopsis"),
        genres: (item.genres || []).map((g) => g.name),
        episodesCount: item.episodes || null,
        studio: studios.length > 0 ? studios.at(0).name : "Studio TBA",
        trailerUrl: item.trailer?.url || null,
        platforms: streaming.length > 0 ? Array.from(new Set(streaming)) : ["Platform TBA"],
        platformLinks
      };
    })
    .filter((a) => !isBlockedAdultEntry(a));

  return {
    items,
    hasNextPage: Boolean(json.pagination?.has_next_page)
  };
}

async function ensureCompletedFallbackLoaded() {
  if (completedFallbackLoaded || completedFallbackLoading) return;
  completedFallbackLoading = true;
  const collected = [];

  try {
    for (let p = 1; p <= 8; p++) {
      if (p > 1) await sleep(250);
      const res = await fetchAniList("FINISHED", p);
      collected.push(...(res.items || []));
      if (!res.hasNextPage) break;
    }
  } catch (_) {}

  try {
    for (let p = 1; p <= 4; p++) {
      await sleep(350);
      const jRes = await fetchJikanFinished(p);
      collected.push(...(jRes.items || []));
      if (!jRes.hasNextPage) break;
    }
  } catch (_) {}

  try {
    const kRes = await fetchKitsuFallback("FINISHED", 1);
    collected.push(...(kRes.items || []));
  } catch (_) {}

  const seen = new Set();
  const merged = collected.concat(top10AllTime.map((a) => ({ ...a, status: "FINISHED" })));
  animeCache.FINISHED = merged.filter((a) => {
    if (!a || !a.id || seen.has(a.id)) return false;
    seen.add(a.id);
    return true;
  });

  completedFallbackLoaded = true;
  completedFallbackLoading = false;
}

function getRecommendationsList() {
  const wishList = Object.values(savedItems || {});
  const genreScores = {};
  const platformScores = {};

  wishList.forEach((item) => {
    (item.genres || []).forEach((g) => {
      genreScores[g] = (genreScores[g] || 0) + 2;
    });
    (item.platforms || []).forEach((p) => {
      if (p && p !== "Platform TBA") {
        platformScores[p] = (platformScores[p] || 0) + 1;
      }
    });
  });

  const pool = []
    .concat(animeCache.RELEASING || [])
    .concat(animeCache.NOT_YET_RELEASED || [])
    .concat(top10AllTime || [])
    .concat(animeCache.FINISHED || []);

  const seen = new Set();
  const candidates = pool.filter((a) => {
    if (!a || !a.id || seen.has(a.id) || isBlockedAdultEntry(a)) return false;
    seen.add(a.id);
    return !savedItems[a.id];
  });

  return candidates
    .map((anime, idx) => {
      let score = 0;
      (anime.genres || []).forEach((g) => {
        score += genreScores[g] || 0;
      });
      (anime.platforms || []).forEach((p) => {
        score += platformScores[p] || 0;
      });
      if (anime.status === "RELEASING") score += 2;
      if (anime.ratingScore) score += Number(anime.ratingScore) * 0.25;
      return { anime, score, idx };
    })
    .sort((a, b) => (b.score - a.score) || (a.idx - b.idx))
    .map((entry) => entry.anime)
    .slice(0, 10);
}

function getSidebarHeaderElements() {
  const listEl = document.getElementById("top-10-list");
  const container =
    document.querySelector(".top-10-sidebar") ||
    document.querySelector("[data-sidebar-widget]") ||
    listEl?.closest("aside, section, div") ||
    document;

  const titleEl =
    container.querySelector("[data-sidebar-title]") ||
    container.querySelector("[data-i18n='top_10_title']") ||
    container.querySelector("h1, h2, h3, .sidebar-title, .widget-title");

  const subEl =
    container.querySelector("[data-sidebar-sub]") ||
    container.querySelector("[data-i18n='top_10_sub']") ||
    container.querySelector(".top-10-sub, .sidebar-sub, .widget-sub");

  return { titleEl, subEl };
}

function updateSidebarHeaderUI(mode) {
  const { titleEl, subEl } = getSidebarHeaderElements();

  if (titleEl) {
    if (mode === "recommendations") titleEl.textContent = t("rec_title");
    else if (mode === "news") titleEl.textContent = t("newest_news_title");
    else titleEl.textContent = t("top_10_title");
  }

  if (subEl) {
    if (mode === "recommendations") subEl.textContent = t("rec_sub");
    else if (mode === "news") subEl.textContent = t("newest_news_sub");
    else subEl.textContent = t("top_10_sub");
  }
}

function renderTop10Sidebar() {
  const listEl = document.getElementById("top-10-list");
  if (!listEl) return;
  listEl.innerHTML = "";

  const activeMode = SIDEBAR_MODES[sidebarModeIndex] || "top10";
  updateSidebarHeaderUI(activeMode);

  if (activeMode === "news") {
    const articles = (newsCache && newsCache.length > 0 ? newsCache : fallbackNews).slice(0, 10);
    articles.forEach((article, idx) => {
      const li = document.createElement("li");
      li.className = "top-10-item";
      li.onclick = () => {
        if (article.link) {
          window.open(article.link, "_blank", "noopener,noreferrer");
        }
      };

      const rank = document.createElement("span");
      rank.className = "top-10-rank";
      rank.textContent = `#${idx + 1}`;

      const info = document.createElement("div");
      info.className = "top-10-info";

      const title = document.createElement("div");
      title.className = "top-10-title";
      title.textContent = article.title;

      const meta = document.createElement("div");
      meta.className = "top-10-meta";
      const subInfo = document.createElement("span");
      subInfo.textContent = [article.source, article.pubDate].filter(Boolean).join(" • ");
      if (subInfo.textContent) meta.appendChild(subInfo);

      info.append(title, meta);
      if (article.thumb) {
        const img = document.createElement("img");
        img.className = "top-10-thumb";
        img.src = article.thumb;
        img.alt = article.title;
        img.loading = "lazy";
        img.onerror = () => img.remove();
        li.append(rank, img, info);
      } else {
        li.append(rank, info);
      }
      listEl.appendChild(li);
    });
    return;
  }

  const items = activeMode === "recommendations"
    ? getRecommendationsList()
    : top10AllTime.slice(0, 10);

  items.slice(0, 10).forEach((anime, idx) => {
    const li = document.createElement("li");
    li.className = "top-10-item";
    li.onclick = () => openModal(anime.id);

    const rank = document.createElement("span");
    rank.className = "top-10-rank";
    rank.textContent = `#${idx + 1}`;

    const img = document.createElement("img");
    img.className = "top-10-thumb";
    img.src = anime.cover;
    img.alt = anime.title;
    img.loading = "lazy";

    const info = document.createElement("div");
    info.className = "top-10-info";

    const title = document.createElement("div");
    title.className = "top-10-title";
    title.textContent = anime.title;

    const meta = document.createElement("div");
    meta.className = "top-10-meta";

    if (anime.ratingScore) {
      const scoreSpan = document.createElement("span");
      scoreSpan.className = "top-10-score";
      scoreSpan.textContent = `★ ${anime.ratingScore}`;
      meta.appendChild(scoreSpan);
    }

    const subInfo = document.createElement("span");
    const yearStr = anime.releaseYear ? `${anime.releaseYear}` : "";
    const platStr = anime.platforms[0] !== "Platform TBA" ? formatPlatformLabel(anime.platforms[0]) : "";
    const genreStr = activeMode === "recommendations" && anime.genres?.[0] ? translateGenre(anime.genres[0]) : "";
    subInfo.textContent = [yearStr, genreStr || platStr].filter(Boolean).join(" • ");
    if (subInfo.textContent) meta.appendChild(subInfo);

    info.append(title, meta);
    li.append(rank, img, info);
    listEl.appendChild(li);
  });
}

function setSidebarMode(nextIndex) {
  sidebarModeIndex = ((nextIndex % SIDEBAR_MODES.length) + SIDEBAR_MODES.length) % SIDEBAR_MODES.length;
  const nextMode = SIDEBAR_MODES[sidebarModeIndex];
  updateSidebarHeaderUI(nextMode);

  if (nextMode === "news" && (!newsCache || newsCache.length === 0)) {
    fetchLiveNews(false).then(() => renderTop10Sidebar());
  } else {
    renderTop10Sidebar();
  }
}

function startSidebarRotation() {
  if (sidebarRotationTimer) clearInterval(sidebarRotationTimer);

  const aside =
    document.querySelector(".top-10-sidebar") ||
    document.getElementById("top-10-list")?.closest("aside, section, div");

  if (aside && !aside.dataset.rotationHoverBound) {
    aside.dataset.rotationHoverBound = "true";
    aside.addEventListener("mouseenter", () => {
      sidebarPausedByHover = true;
    });
    aside.addEventListener("mouseleave", () => {
      sidebarPausedByHover = false;
    });
  }

  updateSidebarHeaderUI(SIDEBAR_MODES[sidebarModeIndex] || "top10");

  sidebarRotationTimer = setInterval(() => {
    if (sidebarPausedByHover) return;
    setSidebarMode(sidebarModeIndex + 1);
  }, 10000);
}

async function loadTop10AllTime() {
  try {
    const url = "https://graphql.anilist.co";
    const query = `query {
      Page(page: 1, perPage: 15) {
        media(type: ANIME, isAdult: false, sort: SCORE_DESC) {
          id format status averageScore
          title { english romaji }
          description(asHtml: false)
          genres episodes
          studios(isMain: true) { nodes { name } }
          trailer { id site }
          coverImage { extraLarge large }
          startDate { year month day }
          nextAiringEpisode { episode airingAt }
          externalLinks { site url type }
          relations { edges { relationType } }
        }
      }
    }`;
    const res = await fetchWithTimeout(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ query })
    }, 8000);
    if (!res.ok) throw new Error("AniList top score " + res.status);
    const json = await res.json();
    top10AllTime = (json.data?.Page?.media || [])
      .map((item) => {
        const mapped = mapAniListMedia(item);
        mapped.ratingScore = item.averageScore ? (item.averageScore / 10).toFixed(2) : null;
        return mapped;
      })
      .filter((a) => !isBlockedAdultEntry(a))
      .slice(0, 10);
    renderTop10Sidebar();
  } catch (e) {
    try {
      const res = await fetchWithTimeout("https://api.jikan.moe/v4/top/anime?sfw=true&limit=12", {}, 8000);
      if (!res.ok) throw new Error("Jikan top " + res.status);
      const json = await res.json();
      top10AllTime = (json.data || [])
        .map((item) => ({
          id: item.mal_id,
          title: item.title_english || item.title,
          seasonLabel: detectSeasonLabel((item.title_english || item.title) + " " + (item.title || ""), [], (item.type || "TV").toUpperCase()),
          format: (item.type || "TV").toUpperCase(),
          status: item.airing ? "RELEASING" : "FINISHED",
          cover: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url || "",
          releaseDate: item.aired?.string ? item.aired.string.split(" to ").at(0) : "Release Date TBA",
          releaseYear: item.year || null,
          nextEpisode: null,
          airingInfo: "",
          exactAiringMs: null,
          hasExactDate: Boolean(item.aired?.from),
          sortTimestamp: item.aired?.from ? new Date(item.aired.from).getTime() : 9999999999999,
          description: item.synopsis || t("no_synopsis"),
          genres: (item.genres || []).map((g) => g.name),
          episodesCount: item.episodes || null,
          studio: (item.studios || []).length > 0 ? item.studios.at(0).name : "Studio TBA",
          trailerUrl: item.trailer?.url || null,
          platforms: ["Platform TBA"],
          platformLinks: {},
          ratingScore: item.score ? Number(item.score).toFixed(2) : null
        }))
        .filter((a) => !isBlockedAdultEntry(a))
        .slice(0, 10);
      renderTop10Sidebar();
    } catch (_) {}
  }
}

async function refreshSavedItemsDates() {
  const ids = Object.keys(savedItems).map(Number).filter(Boolean);
  if (ids.length === 0 || wishlistSynced) return;
  wishlistSynced = true;
  try {
    const url = "https://graphql.anilist.co";
    const query = `query ($ids: [Int]) {
      Page(page: 1, perPage: 50) {
        media(type: ANIME, id_in: $ids, isAdult: false) {
          id format status
          title { english romaji }
          description(asHtml: false)
          genres episodes
          studios(isMain: true) { nodes { name } }
          trailer { id site }
          coverImage { extraLarge large }
          startDate { year month day }
          nextAiringEpisode { episode airingAt }
          externalLinks { site url type }
          relations { edges { relationType } }
        }
      }
    }`;
    const res = await fetchWithTimeout(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ query, variables: { ids } })
    }, 8000);
    if (!res.ok) return;
    const json = await res.json();
    const updated = (json.data?.Page?.media || [])
      .map((m) => mapAniListMedia(m))
      .filter((a) => !isBlockedAdultEntry(a));
    updated.forEach((fresh) => {
      if (savedItems[fresh.id]) savedItems[fresh.id] = fresh;
    });
    localStorage.setItem("simulalert_saved_items", JSON.stringify(savedItems));
    if (currentTab === "wishlist") renderAnime();
  } catch (e) {
    // Keep cached wishlist items if offline
  }
}

async function searchJikanDatabase(term) {
  const q = encodeURIComponent(term);
  const res = await fetchWithTimeout(`https://api.jikan.moe/v4/anime?q=${q}&sfw=true&limit=25`, {}, 8000);
  if (!res.ok) throw new Error("Jikan search " + res.status);
  const json = await res.json();
  return (json.data || [])
    .map((item) => {
      const streaming = (item.streaming || [])
        .map((s) => detectPlatformFromLink({ site: s.name, url: s.url }))
        .filter(Boolean);

      const platformLinks = {};
      (item.streaming || []).forEach((s) => {
        const p = detectPlatformFromLink({ site: s.name, url: s.url });
        if (p && s.url && !platformLinks[p]) platformLinks[p] = s.url;
      });

      const yr = item.year || (item.aired?.from ? new Date(item.aired.from).getFullYear() : null);
      const dateStr = item.aired?.string && item.aired.string !== "Not available"
        ? item.aired.string.split(" to ").at(0)
        : (yr ? `${yr}` : "Release Date TBA");
      const sortTimestamp = item.aired?.from ? new Date(item.aired.from).getTime() : 9999999999999;
      const studios = item.studios || [];
      const displayTitle = item.title_english || item.title;
      const fmt = (item.type || "TV").toUpperCase();
      const statusMapped = item.airing ? "RELEASING" : (item.status === "Not yet aired" ? "NOT_YET_RELEASED" : "FINISHED");
      const seasonLabel = detectSeasonLabel(displayTitle + " " + (item.title || ""), [], fmt);

      return {
        id: item.mal_id,
        title: displayTitle,
        seasonLabel,
        format: fmt,
        status: statusMapped,
        cover: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url || "",
        releaseDate: dateStr,
        releaseYear: yr || null,
        nextEpisode: null,
        airingInfo: statusMapped === "FINISHED" ? `Streaming Now (${yr || "Released"})` : "",
        exactAiringMs: null,
        hasExactDate: Boolean(item.aired?.from),
        sortTimestamp,
        description: item.synopsis || t("no_synopsis"),
        genres: (item.genres || []).map((g) => g.name),
        episodesCount: item.episodes || null,
        studio: studios.length > 0 ? studios.at(0).name : "Studio TBA",
        trailerUrl: item.trailer?.url || null,
        platforms: streaming.length > 0 ? Array.from(new Set(streaming)) : ["Platform TBA"],
        platformLinks
      };
    })
    .filter((a) => !isBlockedAdultEntry(a));
}

async function searchAniListGlobal(term) {
  const loadingEl = document.getElementById("loading");
  if (loadingEl) {
    loadingEl.classList.remove("hidden");
    loadingEl.textContent = t("loading_msg");
  }
  try {
    const url = "https://graphql.anilist.co";
    const query = `query ($search: String) {
      Page(page: 1, perPage: 30) {
        media(type: ANIME, search: $search, format_in: [TV, MOVIE, OVA, ONA], isAdult: false, sort: SEARCH_MATCH) {
          id format status
          title { english romaji }
          description(asHtml: false)
          genres episodes
          studios(isMain: true) { nodes { name } }
          trailer { id site }
          coverImage { extraLarge large }
          startDate { year month day }
          nextAiringEpisode { episode airingAt }
          externalLinks { site url type }
          relations { edges { relationType } }
        }
      }
    }`;
    const res = await fetchWithTimeout(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ query, variables: { search: term } })
    }, 8000);
    if (!res.ok) throw new Error("Search " + res.status);
    const json = await res.json();
    liveSearchResults = (json.data?.Page?.media || [])
      .map((m) => mapAniListMedia(m))
      .filter((a) => !isBlockedAdultEntry(a));

    updateGenreOptions();
    renderAnime();
  } catch (e) {
    try {
      liveSearchResults = await searchJikanDatabase(term);
      updateGenreOptions();
      renderAnime();
    } catch (_) {
      if (loadingEl) loadingEl.textContent = t("search_failed");
    }
  } finally {
    if (loadingEl && !loadingEl.textContent.includes(t("search_failed"))) {
      loadingEl.classList.add("hidden");
    }
  }
}

async function fetchFranchiseDetails(id, title, currentFormat) {
  const box = document.getElementById("modal-extra-details");
  if (!box) return;

  const normalizePlatform = (link) => {
    const detected = detectPlatformFromLink(link);
    if (detected === "Disney Plus") return "Disney+";
    if (detected === "Amazon") return "Prime Video";
    return detected;
  };

  try {
    const url = "https://graphql.anilist.co";
    const query = `query ($id: Int) {
      Media(id: $id) {
        relations {
          edges {
            relationType
            node {
              id
              format
              status
              genres
              startDate { year }
              episodes
              title { english romaji }
              externalLinks { site url type }
            }
          }
        }
      }
    }`;

    const res = await fetchWithTimeout(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ query, variables: { id } })
    }, 8000);
    if (!res.ok) throw new Error("AniList relations " + res.status);

    const json = await res.json();
    const edges = json.data?.Media?.relations?.edges || [];

    const relatedEntries = edges
      .filter((e) =>
        ["PREQUEL", "SEQUEL", "SIDE_STORY", "PARENT"].includes(e.relationType) &&
        ["TV", "MOVIE"].includes(e.node?.format) &&
        !isBlockedAdultEntry(e.node)
      )
      .map((e) => {
        const n = e.node;
        const name = n.title?.english || n.title?.romaji || "Untitled";
        const typeTag = n.format === "MOVIE" ? t("feature_film") : "TV";
        const yr = n.startDate?.year ? ` (${n.startDate.year})` : "";
        const eps = n.format === "TV" && n.episodes ? ` • ${n.episodes} ${t("eps_suffix")}` : "";
        const st = n.status === "FINISHED"
          ? t("status_released")
          : (n.status === "RELEASING" ? t("status_airing") : t("status_upcoming"));

        const seenUrls = new Set();
        const watchLinks = (n.externalLinks || [])
          .filter((l) => l.url && normalizePlatform(l))
          .map((l) => ({ label: normalizePlatform(l), url: l.url }))
          .filter((sl) => {
            if (seenUrls.has(sl.url)) return false;
            seenUrls.add(sl.url);
            return true;
          });

        return {
          isTV: n.format === "TV",
          seasonName: name,
          text: `• [${typeTag}] ${name}${yr}${eps} — ${st}`,
          watchLinks
        };
      });

    const tvCount = relatedEntries.filter((r) => r.isTV).length + (currentFormat === "TV" ? 1 : 0);
    box.innerHTML = "";

    const seasonHeader = document.createElement("div");
    seasonHeader.style.cssText = "font-weight:700; font-size:0.88rem; color:var(--primary); margin-bottom:0.35rem;";
    seasonHeader.textContent = t("franchise_header", {
      count: tvCount,
      seasonWord: tvCount === 1 ? t("season_singular") : t("season_plural")
    });
    box.appendChild(seasonHeader);

    if (relatedEntries.length > 0) {
      relatedEntries.forEach((entry) => {
        const itemWrap = document.createElement("div");
        itemWrap.style.cssText = "margin-bottom:0.5rem;";

        const p = document.createElement("div");
        p.style.cssText = "font-size:0.83rem; color:var(--desc-text);";
        p.textContent = entry.text;
        itemWrap.appendChild(p);

        const watchRow = document.createElement("div");
        watchRow.style.cssText = "display:flex; flex-wrap:wrap; align-items:center; gap:0.4rem; margin-top:0.25rem; padding-left:0.75rem;";

        const watchLabel = document.createElement("span");
        watchLabel.style.cssText = "font-size:0.76rem; color:var(--text-muted); font-weight:600;";
        watchLabel.textContent = t("watch_on_label");
        watchRow.appendChild(watchLabel);

        if (entry.watchLinks.length > 0) {
          entry.watchLinks.forEach((wl) => {
            const a = document.createElement("a");
            a.href = wl.url;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            a.textContent = `${wl.label} ↗`;
            a.style.cssText = "font-size:0.76rem; font-weight:700; color:var(--primary); background:color-mix(in srgb, var(--primary) 14%, transparent); border:1px solid color-mix(in srgb, var(--primary) 35%, transparent); padding:0.12rem 0.5rem; border-radius:6px; text-decoration:none;";
            watchRow.appendChild(a);
          });
        } else {
          const searchUrl = new URL("https://www.justwatch.com/us/search");
          searchUrl.searchParams.set("q", entry.seasonName);
          const fallbackA = document.createElement("a");
          fallbackA.href = searchUrl.toString();
          fallbackA.target = "_blank";
          fallbackA.rel = "noopener noreferrer";
          fallbackA.textContent = t("search_streaming_for", { title: entry.seasonName });
          fallbackA.style.cssText = "font-size:0.76rem; font-weight:600; color:var(--primary); text-decoration:underline;";
          watchRow.appendChild(fallbackA);
        }

        itemWrap.appendChild(watchRow);
        box.appendChild(itemWrap);
      });
    } else {
      const p = document.createElement("div");
      p.style.cssText = "font-size:0.83rem; color:var(--text-muted); margin-bottom:0.2rem;";
      p.textContent = currentFormat === "MOVIE" ? t("standalone_movie") : t("first_tv_season");
      box.appendChild(p);
    }

    const newsHeader = document.createElement("div");
    newsHeader.style.cssText = "font-weight:700; font-size:0.88rem; color:#0284c7; margin-top:0.75rem; margin-bottom:0.3rem;";
    newsHeader.textContent = t("latest_news_header");
    box.appendChild(newsHeader);

    const newsLink = document.createElement("a");
    const annSearch = new URL("https://www.animenewsnetwork.com/search");
    annSearch.searchParams.set("q", title);
    newsLink.href = annSearch.toString();
    newsLink.target = "_blank";
    newsLink.rel = "noopener noreferrer";
    newsLink.style.cssText = "font-size:0.84rem; color:var(--text); text-decoration:underline;";
    newsLink.textContent = t("view_news_for", { title });
    box.appendChild(newsLink);
  } catch (e) {
    box.innerHTML = "";
    const errDiv = document.createElement("div");
    errDiv.style.cssText = "font-size:0.83rem; color:var(--text-muted);";
    errDiv.textContent = t("franchise_error", { error: e.message });
    box.appendChild(errDiv);
  }
}

async function fetchJikan(status, page = 1) {
  let endpoint;
  if (status === "RELEASING") {
    endpoint = `/v4/seasons/now?page=${page}`;
  } else if (status === "FINISHED") {
    endpoint = `/v4/anime?status=complete&sfw=true&order_by=popularity&sort=asc&page=${page}`;
  } else {
    endpoint = `/v4/seasons/upcoming?page=${page}`;
  }

  const res = await fetchWithTimeout(`https://api.jikan.moe${endpoint}`, {}, 8000);
  if (!res.ok) throw new Error("Jikan " + res.status);
  const json = await res.json();
  const map = new Map();
  (json.data || []).forEach((item) => { if (!map.has(item.mal_id)) map.set(item.mal_id, item); });

  const items = Array.from(map.values())
    .map((item) => {
      const streaming = (item.streaming || [])
        .map((s) => detectPlatformFromLink({ site: s.name, url: s.url }))
        .filter(Boolean);

      const platformLinks = {};
      (item.streaming || []).forEach((s) => {
        const p = detectPlatformFromLink({ site: s.name, url: s.url });
        if (p && s.url && !platformLinks[p]) platformLinks[p] = s.url;
      });

      const yr = item.year || (item.aired?.from ? new Date(item.aired.from).getFullYear() : null);
      const dateStr = item.aired?.string && item.aired.string !== "Not available"
        ? item.aired.string.split(" to ").at(0)
        : (item.season && item.year ? `${item.season.toUpperCase()} ${item.year}` : (yr ? `${yr}` : "Release Date TBA"));
      const sortTimestamp = item.aired?.from ? new Date(item.aired.from).getTime() : 9999999999999;
      const studios = item.studios || [];
      const displayTitle = item.title_english || item.title;
      const fmt = (item.type || "TV").toUpperCase();
      const seasonLabel = detectSeasonLabel(displayTitle + " " + (item.title || ""), [], fmt);

      return {
        id: item.mal_id,
        title: displayTitle,
        seasonLabel,
        format: fmt,
        status,
        cover: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url || "",
        releaseDate: dateStr,
        releaseYear: yr || null,
        nextEpisode: null,
        airingInfo: status === "FINISHED" ? `Streaming Now (${yr || "Released"})` : "",
        exactAiringMs: null,
        hasExactDate: Boolean(item.aired?.from),
        sortTimestamp,
        description: item.synopsis || t("no_synopsis"),
        genres: (item.genres || []).map((g) => g.name),
        episodesCount: item.episodes || null,
        studio: studios.length > 0 ? studios.at(0).name : "Studio TBA",
        trailerUrl: item.trailer?.url || null,
        platforms: streaming.length > 0 ? Array.from(new Set(streaming)) : ["Platform TBA"],
        platformLinks
      };
    })
    .filter((a) => !isBlockedAdultEntry(a));

  return {
    items,
    hasNextPage: Boolean(json.pagination?.has_next_page)
  };
}

function updateLoadMoreButton() {
  const wrap = document.getElementById("load-more-wrap");
  const btn = document.getElementById("load-more-btn");
  if (!wrap || !btn) return;
  const shouldShow = currentTab === "upcoming" && !isLiveSearching && !isCompletedFallbackActive && pageState[currentStatus]?.hasNextPage;
  wrap.classList.toggle("hidden", !shouldShow);
  btn.disabled = false;
  btn.textContent = t("btn_load_more");
}

function updateGenreOptions() {
  const select = document.getElementById("genre-select");
  if (!select) return;
  const baseSource = currentTab === "wishlist"
    ? Object.values(savedItems)
    : (isLiveSearching ? liveSearchResults : animeCache[currentStatus]);
  const combinedSource = currentTab === "wishlist"
    ? baseSource
    : baseSource.concat(animeCache.FINISHED || [], top10AllTime || []);
  const source = combinedSource.filter((a) => !isBlockedAdultEntry(a));

  const genres = new Set();
  source.forEach((a) => (a.genres || []).forEach((g) => {
    if (!isBlockedAdultEntry({ genres: [g] })) genres.add(g);
  }));

  const prev = selectedGenre;
  select.innerHTML = "";
  const allOpt = document.createElement("option");
  allOpt.value = "ALL";
  allOpt.textContent = t("filter_genre_all");
  select.appendChild(allOpt);

  Array.from(genres).sort().forEach((g) => {
    const opt = document.createElement("option");
    opt.value = g;
    opt.textContent = translateGenre(g);
    select.appendChild(opt);
  });

  if (prev !== "ALL" && genres.has(prev)) {
    select.value = prev;
  } else {
    selectedGenre = "ALL";
    select.value = "ALL";
  }
}

async function loadAnime(status, append = false, silent = false) {
  const loadingEl = document.getElementById("loading");
  const loadMoreBtn = document.getElementById("load-more-btn");

  if (!append && animeCache[status]?.length > 0) {
    if (loadingEl) loadingEl.classList.add("hidden");
    updateGenreOptions();
    renderAnime();
    updateLoadMoreButton();
    return { addedCount: 0, hasNextPage: pageState[status].hasNextPage };
  }

  const targetPage = append ? pageState[status].page + 1 : 1;
  if (!silent) {
    if (!append) {
      if (loadingEl) {
        loadingEl.classList.remove("hidden");
        loadingEl.textContent = t("loading_msg");
      }
      const grid = document.getElementById("anime-grid");
      if (grid) grid.innerHTML = "";
    } else if (loadMoreBtn) {
      loadMoreBtn.disabled = true;
      loadMoreBtn.textContent = t("loading_more");
    }
  }

  const applyFetchedItems = (res) => {
    const existingIds = new Set(animeCache[status].map((x) => x.id));
    const fresh = (res.items || []).filter((x) => !existingIds.has(x.id));
    animeCache[status] = append ? animeCache[status].concat(fresh) : (res.items || []);
    pageState[status] = { page: targetPage, hasNextPage: Boolean(res.hasNextPage) };
    if (!silent && loadingEl) loadingEl.classList.add("hidden");
    updateGenreOptions();
    renderAnime();
    updateLoadMoreButton();
    return { addedCount: fresh.length, hasNextPage: Boolean(res.hasNextPage) };
  };

  try {
    let res;
    try {
      res = await fetchAniList(status, targetPage);
    } catch (e1) {
      try {
        res = await fetchJikan(status, targetPage);
      } catch (e2) {
        res = await fetchKitsuFallback(status, targetPage);
      }
    }
    return applyFetchedItems(res);
  } catch (e3) {
    if (!silent && loadingEl) {
      loadingEl.textContent = t("feed_error", { err1: "Feed", err2: e3.message });
    }
    return { addedCount: 0, hasNextPage: false };
  } finally {
    if (loadMoreBtn) {
      loadMoreBtn.disabled = false;
      loadMoreBtn.textContent = t("btn_load_more");
    }
    if (!silent && loadingEl && !loadingEl.textContent.includes(t("feed_error", { err1: "Feed", err2: "" }).slice(0, 10))) {
      loadingEl.classList.add("hidden");
    }
  }
}

async function autoLoadMoreForActiveFilter(status) {
  const filterKey = `${status}:${selectedPlatform}:${selectedGenre}`;
  if (autoLoadedPagesForFilter.has(filterKey)) {
    isAutoLoadingFilteredPages = false;
    return;
  }
  autoLoadedPagesForFilter.add(filterKey);

  try {
    let steps = 0;
    while (steps < 12 && pageState[status]?.hasNextPage) {
      steps++;
      await sleep(250);
      const res = await loadAnime(status, true, true);
      if (!res || res.addedCount === 0) break;
      const matchesNow = filterAnimeList(animeCache[status]);
      if (matchesNow.length >= 8) break;
    }

    if (selectedPlatform !== "ALL" && filterAnimeList(animeCache[status]).length === 0) {
      await ensureCompletedFallbackLoaded();
    }
  } finally {
    isAutoLoadingFilteredPages = false;
    renderAnime();
  }
}

function getBadgeClass(platform) {
  const p = platform.toLowerCase();
  if (p.includes("crunchyroll")) return "badge badge-crunchyroll";
  if (p.includes("netflix")) return "badge badge-netflix";
  if (p.includes("disney")) return "badge badge-disney";
  if (p.includes("amazon")) return "badge badge-amazon";
  if (p.includes("max")) return "badge badge-max";
  if (p.includes("hulu")) return "badge badge-hulu";
  if (p.includes("hidive")) return "badge badge-hidive";
  return "badge";
}

function formatPlatformLabel(platform) {
  if (platform === "Disney Plus") return "Disney+";
  if (platform === "Amazon") return "Prime Video";
  return platform;
}

function buildPlatformBadgeEl(platform, animeTitle, platformLinks = {}) {
  const href = platformLinks[platform] || getPlatformDeepLink(platform, animeTitle);
  const a = document.createElement("a");
  a.className = getBadgeClass(platform);
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.title = `${t("watch_on_label")} ${formatPlatformLabel(platform)}`;
  a.textContent = `${formatPlatformLabel(platform)} ↗`;
  a.addEventListener("click", (e) => e.stopPropagation());
  return a;
}

function findAnimeById(id) {
  return liveSearchResults.find((a) => a.id === id)
    || animeCache.NOT_YET_RELEASED.find((a) => a.id === id)
    || animeCache.RELEASING.find((a) => a.id === id)
    || animeCache.FINISHED.find((a) => a.id === id)
    || top10AllTime.find((a) => a.id === id)
    || savedItems[id];
}

function toggleWishlist(id) {
  if (savedItems[id]) {
    delete savedItems[id];
  } else {
    const anime = findAnimeById(id);
    if (anime) savedItems[id] = anime;
  }
  localStorage.setItem("simulalert_saved_items", JSON.stringify(savedItems));
  window.SimulAlertSync?.schedulePush();
  const countEl = document.getElementById("wishlist-count");
  if (countEl) countEl.textContent = Object.keys(savedItems).length;
  if (currentTab === "wishlist") updateGenreOptions();
  renderAnime();
  renderTop10Sidebar();
}

function buildProgressControls(anime, modalOpenId = null) {
  if (anime.format === "MOVIE" || anime.status === "NOT_YET_RELEASED") return null;

  const watched = getWatchedCount(anime.id);
  const totalPart = anime.episodesCount ? ` / ${anime.episodesCount}` : "";
  const wrap = document.createElement("div");
  wrap.className = modalOpenId !== null ? "modal-progress-box" : "progress-bar-box";

  const lbl = document.createElement("span");
  lbl.className = "progress-label";
  lbl.textContent = t("progress_label", { watched, total: totalPart });

  const btns = document.createElement("div");
  btns.className = "progress-btns";

  const minusBtn = document.createElement("button");
  minusBtn.type = "button";
  minusBtn.className = "prog-step-btn";
  minusBtn.textContent = "-1";
  minusBtn.disabled = watched <= 0;
  minusBtn.onclick = (e) => {
    e.stopPropagation();
    updateEpisodeProgress(anime.id, -1, modalOpenId);
  };

  const plusBtn = document.createElement("button");
  plusBtn.type = "button";
  plusBtn.className = "prog-step-btn";
  plusBtn.textContent = "+1 Ep";
  plusBtn.disabled = Boolean(anime.episodesCount && watched >= anime.episodesCount);
  plusBtn.onclick = (e) => {
    e.stopPropagation();
    updateEpisodeProgress(anime.id, 1, modalOpenId);
  };

  btns.append(minusBtn, plusBtn);
  wrap.append(lbl, btns);
  return wrap;
}

function buildAlertStatusRow(anime, isSaved) {
  const row = document.createElement("div");
  row.className = "alert-pill-row";

  if (hasNewEpisodeAvailable(anime)) {
    const pill = document.createElement("span");
    pill.className = "alert-status-pill alert-pill-new";
    pill.textContent = t("new_ep_badge");
    row.appendChild(pill);
  } else if (isCaughtUp(anime)) {
    const pill = document.createElement("span");
    pill.className = "alert-status-pill alert-pill-caughtup";
    pill.textContent = t("caught_up_badge");
    row.appendChild(pill);
  } else if (isCompletedFallbackActive && anime.status === "FINISHED") {
    const compPill = document.createElement("span");
    compPill.className = "alert-status-pill alert-pill-caughtup";
    compPill.textContent = t("completed_badge");
    row.appendChild(compPill);
  }

  if (isSaved && hasConfirmedReleaseDate(anime) && anime.status !== "FINISHED") {
    const datePill = document.createElement("span");
    datePill.className = "alert-status-pill alert-pill-date";
    datePill.textContent = t("confirmed_date_badge");
    row.appendChild(datePill);
  }

  return row;
}

function openModal(id) {
  const anime = findAnimeById(id);
  if (!anime) return;
  const isSaved = Boolean(savedItems[id]);
  const body = document.getElementById("modal-body");
  if (!body) return;
  body.innerHTML = "";

  const grid = document.createElement("div"); grid.className = "modal-grid";
  const img = document.createElement("img"); img.className = "modal-poster"; img.src = anime.cover; img.alt = anime.title;
  const info = document.createElement("div"); info.className = "modal-info";
  const h2 = document.createElement("h2"); h2.textContent = anime.title;

  const countdown = formatCountdown(anime.sortTimestamp);
  const dateOrAirText = formatAiringBadge(anime) || formatReleaseDateLabel(anime.releaseDate);
  const meta = document.createElement("div"); meta.className = "modal-meta";
  meta.textContent = `${formatSeasonLabel(anime.seasonLabel)} • ${t("studio_label")}: ${formatStudioLabel(anime.studio)} • ${formatEpisodesLabel(anime.format, anime.episodesCount)} • ${dateOrAirText}${countdown ? ` (${countdown})` : ""}`;

  const alertRow = buildAlertStatusRow(anime, isSaved);
  if (alertRow.children.length > 0) {
    alertRow.style.marginBottom = "0.65rem";
    info.appendChild(alertRow);
  }

  const genres = document.createElement("div"); genres.className = "genre-list";
  anime.genres.forEach((g) => {
    const s = document.createElement("span");
    s.className = "genre-pill";
    s.textContent = translateGenre(g);
    genres.appendChild(s);
  });

  const badges = document.createElement("div"); badges.className = "badges"; badges.style.marginBottom = "0.9rem";
  anime.platforms.forEach((p) => {
    if (p === "Platform TBA") {
      const b = document.createElement("span");
      b.className = getBadgeClass(p);
      b.textContent = formatPlatformLabel(p);
      badges.appendChild(b);
    } else {
      badges.appendChild(buildPlatformBadgeEl(p, anime.title, anime.platformLinks));
    }
  });

  const progressBox = buildProgressControls(anime, anime.id);

  const youtubeId = extractYoutubeVideoId(anime.trailerUrl);
  let trailerWrap = null;
  if (youtubeId) {
    trailerWrap = document.createElement("div");
    trailerWrap.className = "modal-trailer-wrap";

    const tHeader = document.createElement("div");
    tHeader.className = "modal-trailer-header";
    tHeader.textContent = t("watch_trailer");

    const frameBox = document.createElement("div");
    frameBox.className = "modal-trailer-frame";

    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`;
    iframe.title = `${anime.title} Trailer`;
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    iframe.allowFullscreen = true;
    iframe.loading = "lazy";

    frameBox.appendChild(iframe);
    trailerWrap.append(tHeader, frameBox);
  }

  const desc = document.createElement("p"); desc.className = "modal-desc"; desc.textContent = anime.description;

  const extraBox = document.createElement("div");
  extraBox.id = "modal-extra-details";
  extraBox.className = "modal-extra-box";
  extraBox.textContent = t("modal_loading_extra");

  const actions = document.createElement("div"); actions.className = "modal-actions";

  const wishBtn = document.createElement("button");
  wishBtn.className = isSaved ? "wish-btn saved" : "wish-btn";
  wishBtn.style.cssText = "margin-top:0; width:auto; padding:0.65rem 1.2rem; flex:none;";
  wishBtn.textContent = isSaved ? t("in_wishlist") : t("alert_me");
  wishBtn.onclick = () => { toggleWishlist(anime.id); openModal(anime.id); };
  actions.appendChild(wishBtn);

  if (isSaved && hasConfirmedReleaseDate(anime)) {
    const calBtn = document.createElement("button");
    calBtn.className = "cal-btn";
    calBtn.textContent = t("add_calendar");
    calBtn.onclick = () => downloadICS(anime);
    actions.appendChild(calBtn);
  }

  if (anime.trailerUrl) {
    const a = document.createElement("a");
    a.className = "trailer-btn";
    a.href = anime.trailerUrl;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = t("watch_trailer");
    actions.appendChild(a);
  }

  const searchUrl = new URL("https://www.justwatch.com/us/search");
  searchUrl.searchParams.set("q", anime.title);
  const searchA = document.createElement("a");
  searchA.className = "cal-btn";
  searchA.href = searchUrl.toString();
  searchA.target = "_blank";
  searchA.rel = "noopener noreferrer";
  searchA.textContent = t("search_streaming_btn");
  actions.appendChild(searchA);

  info.append(h2, meta, genres, badges);
  if (progressBox) info.appendChild(progressBox);
  if (trailerWrap) info.appendChild(trailerWrap);
  info.append(desc, extraBox, actions);
  grid.append(img, info);
  body.appendChild(grid);
  document.getElementById("anime-modal").classList.remove("hidden");

  fetchFranchiseDetails(anime.id, anime.title, anime.format);
}

function closeModal() {
  document.getElementById("anime-modal").classList.add("hidden");
  const body = document.getElementById("modal-body");
  if (body) body.innerHTML = "";
}

function matchesSelectedPlatform(anime) {
  if (selectedPlatform === "ALL") return true;
  const platforms = anime.platforms || [];
  if (platforms.includes(selectedPlatform)) return true;

  const normalized = platforms.map((p) => {
    if (p === "Disney Plus" || p === "Disney+") return "Disney Plus";
    if (p === "Hulu") return "Hulu";
    if (p === "HIDIVE" || p === "Hidive") return "HIDIVE";
    if (p === "Amazon" || p === "Prime Video") return "Amazon";
    if (p === "Max" || p === "HBO") return "Max";
    return p;
  });
  return normalized.includes(selectedPlatform);
}

function filterAnimeList(list) {
  const q = searchQuery.toLowerCase();
  return list.filter((a) => {
    if (isBlockedAdultEntry(a)) return false;
    const matchesPlatform = matchesSelectedPlatform(a);
    const matchesGenre = selectedGenre === "ALL" || (a.genres || []).includes(selectedGenre);
    const matchesLocalSearch = isLiveSearching || !q || a.title.toLowerCase().includes(q);
    return matchesPlatform && matchesGenre && matchesLocalSearch;
  });
}

function renderAnime() {
  const grid = document.getElementById("anime-grid");
  if (!grid) return;
  grid.innerHTML = "";
  isCompletedFallbackActive = false;

  let source = animeCache[currentStatus] || [];
  if (currentTab === "wishlist") source = Object.values(savedItems);
  else if (isLiveSearching) source = liveSearchResults;

  let filtered = filterAnimeList(source);

  const hasActiveFilter = selectedPlatform !== "ALL" || selectedGenre !== "ALL";
  if (
    currentTab === "upcoming" &&
    !isLiveSearching &&
    hasActiveFilter &&
    filtered.length < 8 &&
    pageState[currentStatus]?.hasNextPage &&
    !isAutoLoadingFilteredPages
  ) {
    isAutoLoadingFilteredPages = true;
    autoLoadMoreForActiveFilter(currentStatus);
  }

  if (
    filtered.length === 0 &&
    currentTab === "upcoming" &&
    !isLiveSearching &&
    selectedPlatform !== "ALL" &&
    !isAutoLoadingFilteredPages
  ) {
    if (!completedFallbackLoaded && !completedFallbackLoading) {
      ensureCompletedFallbackLoaded().then(() => renderAnime());
    }
    const completedPool = (animeCache.FINISHED || [])
      .concat(top10AllTime.map((a) => ({ ...a, status: "FINISHED" })));
    const seenIds = new Set();
    const uniqueCompleted = completedPool.filter((a) => {
      if (!a || seenIds.has(a.id)) return false;
      seenIds.add(a.id);
      return true;
    });
    const completedMatches = filterAnimeList(uniqueCompleted);
    if (completedMatches.length > 0) {
      filtered = completedMatches;
      isCompletedFallbackActive = true;
    }
  }

  if (sortBy === "DATE_ASC") filtered = filtered.slice().sort((a, b) => a.sortTimestamp - b.sortTimestamp);

  if (isCompletedFallbackActive) {
    const note = document.createElement("p");
    note.className = "status-msg";
    note.style.cssText = "grid-column: 1 / -1; margin-bottom: 0.25rem; font-size: 0.88rem; opacity: 0.9;";
    note.textContent = t("completed_fallback_note");
    grid.appendChild(note);
  }

  if (filtered.length === 0) {
    const msg = document.createElement("p");
    msg.className = "status-msg";
    if (currentTab === "wishlist" && Object.keys(savedItems).length === 0) {
      msg.textContent = t("empty_wish");
    } else if (isLiveSearching && liveSearchResults.length > 0 && hasActiveFilter) {
      msg.textContent = t("search_filter_narrowed");
    } else {
      msg.textContent = t("no_match");
    }
    grid.appendChild(msg);
    updateLoadMoreButton();
    return;
  }

  filtered.forEach((anime) => {
    const isSaved = Boolean(savedItems[anime.id]);
    const card = document.createElement("div"); card.className = "card";
    const wrap = document.createElement("div"); wrap.className = "poster-wrap"; wrap.onclick = () => openModal(anime.id);
    const img = document.createElement("img"); img.src = anime.cover; img.alt = anime.title; img.loading = "lazy";

    const countdownText = formatCountdown(anime.sortTimestamp);
    if (countdownText) {
      const cd = document.createElement("span");
      cd.className = "countdown-pill";
      cd.textContent = `⏳ ${countdownText}`;
      wrap.appendChild(cd);
    }

    const hint = document.createElement("span"); hint.className = "poster-hint"; hint.textContent = formatSeasonLabel(anime.seasonLabel);
    wrap.append(img, hint);

    const body = document.createElement("div"); body.className = "card-body";
    const title = document.createElement("div"); title.className = "card-title"; title.textContent = anime.title; title.onclick = () => openModal(anime.id);
    const meta = document.createElement("div"); meta.className = "meta";
    const airBadge = formatAiringBadge(anime);
    meta.textContent = airBadge
      ? (anime.status === "FINISHED" ? airBadge : `${t("next_ep")}: ${airBadge}`)
      : `${t("premiere")}: ${formatReleaseDateLabel(anime.releaseDate)}`;

    const alertRow = buildAlertStatusRow(anime, isSaved);
    const progressBox = buildProgressControls(anime, null);

    const badges = document.createElement("div"); badges.className = "badges";
    anime.platforms.forEach((p) => {
      if (p === "Platform TBA") {
        const b = document.createElement("span");
        b.className = getBadgeClass(p);
        b.textContent = formatPlatformLabel(p);
        badges.appendChild(b);
      } else {
        badges.appendChild(buildPlatformBadgeEl(p, anime.title, anime.platformLinks));
      }
    });

    const cardActions = document.createElement("div"); cardActions.className = "card-actions";
    const btn = document.createElement("button");
    btn.className = isSaved ? "wish-btn saved" : "wish-btn";
    btn.style.marginTop = "0";
    btn.textContent = isSaved ? t("in_wishlist") : t("alert_me");
    btn.onclick = () => toggleWishlist(anime.id);
    cardActions.appendChild(btn);

    if (isSaved && hasConfirmedReleaseDate(anime)) {
      const calIconBtn = document.createElement("button");
      calIconBtn.className = "cal-icon-btn";
      calIconBtn.title = t("add_calendar");
      calIconBtn.ariaLabel = t("add_calendar");
      calIconBtn.textContent = "📅";
      calIconBtn.onclick = () => downloadICS(anime);
      cardActions.appendChild(calIconBtn);
    }

    body.append(title, meta);
    if (alertRow.children.length > 0) body.appendChild(alertRow);
    if (progressBox) body.appendChild(progressBox);
    body.append(badges, cardActions);
    card.append(wrap, body);
    grid.appendChild(card);
  });

  updateLoadMoreButton();
}

function extractNewsThumbnail(item) {
  const direct = item.thumbnail || item.enclosure?.link || "";
  if (direct && /^https?:\/\//i.test(direct)) return direct;

  const html = item.description || item.content || "";
  if (html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const img = doc.querySelector("img[src]");
    if (img && /^https?:\/\//i.test(img.src)) return img.src;
  }
  return "";
}

async function fetchSingleFeed(feed) {
  const encoded = encodeURIComponent(feed.url);
  const res = await fetchWithTimeout(`https://api.rss2json.com/v1/api.json?rss_url=${encoded}`, {}, 8000);
  if (!res.ok) throw new Error(`${feed.source} ${res.status}`);
  const json = await res.json();

  return (json.items || []).map((item) => {
    const category = (item.categories && item.categories[0]) || "Anime News";
    const cleanSummary = stripHtml(item.description || item.content || "").replace(/\s+/g, " ").slice(0, 200).trim();
    const parsedTime = item.pubDate ? Date.parse(item.pubDate.replace(" ", "T") + "Z") : 0;
    const dateLabel = parsedTime
      ? new Date(parsedTime).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
      : "";

    return {
      source: feed.source,
      tag: category,
      title: item.title || "Untitled Article",
      summary: cleanSummary ? `${cleanSummary}...` : t("news_fallback_summary"),
      link: item.link || "https://www.animenewsnetwork.com/",
      thumb: extractNewsThumbnail(item),
      pubDate: dateLabel,
      timestamp: Number.isNaN(parsedTime) ? 0 : parsedTime
    };
  });
}

async function fetchLiveNews(force = false) {
  const list = document.getElementById("news-list");
  const loadingEl = document.getElementById("news-loading");
  if (!force && newsCache.length > 0) {
    renderNewsList(newsCache);
    return;
  }

  newsVisibleCount = 12;
  if (list) list.innerHTML = "";
  if (loadingEl) {
    loadingEl.classList.remove("hidden");
    loadingEl.textContent = t("news_loading");
  }

  try {
    const results = await Promise.allSettled(NEWS_FEEDS.map(fetchSingleFeed));
    const combined = results
      .filter((r) => r.status === "fulfilled")
      .flatMap((r) => r.value);

    const seen = new Set();
    const unique = combined.filter((article) => {
      const key = (article.link || article.title).toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).sort((a, b) => b.timestamp - a.timestamp);

    newsCache = unique.length > 0 ? unique : fallbackNews;
  } catch (e) {
    newsCache = fallbackNews;
  } finally {
    if (loadingEl) loadingEl.classList.add("hidden");
    renderNewsList(newsCache);
    if (SIDEBAR_MODES[sidebarModeIndex] === "news") {
      renderTop10Sidebar();
    }
  }
}

function renderNewsList(articles) {
  const list = document.getElementById("news-list");
  const loadMoreWrap = document.getElementById("news-load-more-wrap");
  if (!list) return;
  list.innerHTML = "";

  const filtered = newsSourceFilter === "ALL"
    ? articles
    : articles.filter((n) => n.source === newsSourceFilter);

  const visible = filtered.slice(0, newsVisibleCount);

  visible.forEach((n) => {
    const card = document.createElement("a");
    card.className = "news-card";
    card.href = n.link || "https://www.animenewsnetwork.com/";
    card.target = "_blank";
    card.rel = "noopener noreferrer";

    if (n.thumb) {
      const img = document.createElement("img");
      img.className = "news-thumb";
      img.src = n.thumb;
      img.alt = n.title;
      img.loading = "lazy";
      img.onerror = () => img.remove();
      card.appendChild(img);
    }

    const body = document.createElement("div");
    body.className = "news-card-body";

    const metaRow = document.createElement("div");
    metaRow.className = "news-meta-row";

    if (n.source) {
      const srcPill = document.createElement("span");
      srcPill.className = "news-source-pill";
      srcPill.textContent = n.source;
      metaRow.appendChild(srcPill);
    }

    const tag = document.createElement("span");
    tag.className = "news-tag";
    tag.textContent = n.tag;
    metaRow.appendChild(tag);

    if (n.pubDate) {
      const dt = document.createElement("span");
      dt.className = "news-date";
      dt.textContent = `• ${n.pubDate}`;
      metaRow.appendChild(dt);
    }

    const h3 = document.createElement("h3");
    h3.textContent = n.title;
    const p = document.createElement("p");
    p.textContent = n.summary;

    body.append(metaRow, h3, p);
    card.appendChild(body);
    list.appendChild(card);
  });

  if (loadMoreWrap) {
    loadMoreWrap.classList.toggle("hidden", visible.length >= filtered.length);
  }
}

function setWishlistStatusMessage(text, type = "") {
  const el = document.getElementById("wishlist-status-msg");
  if (!el) return;
  el.textContent = text;
  el.classList.remove("status-ok", "status-err");
  if (type) el.classList.add(type);
}

function exportWishlist() {
  const payload = {
    app: "SimulAlert",
    exportedAt: new Date().toISOString(),
    items: savedItems,
    progress: progressData
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `simulalert-wishlist-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function importWishlistFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const parsed = JSON.parse(ev.target.result);
      const incoming = parsed?.items && typeof parsed.items === "object" ? parsed.items : parsed;
      if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) {
        throw new Error("Invalid format");
      }
      let added = 0;
      Object.entries(incoming).forEach(([id, entry]) => {
        if (entry && entry.id && entry.title) {
          savedItems[id] = entry;
          added++;
        }
      });
      if (parsed.progress && typeof parsed.progress === "object" && !Array.isArray(parsed.progress)) {
        progressData = { ...progressData, ...parsed.progress };
        localStorage.setItem("simulalert_progress", JSON.stringify(progressData));
      }
      localStorage.setItem("simulalert_saved_items", JSON.stringify(savedItems));
      window.SimulAlertSync?.schedulePush();
      const countEl = document.getElementById("wishlist-count");
      if (countEl) countEl.textContent = Object.keys(savedItems).length;
      wishlistSynced = false;
      refreshSavedItemsDates();
      updateGenreOptions();
      renderAnime();
      renderTop10Sidebar();
      setWishlistStatusMessage(t("import_success", { count: added }), "status-ok");
    } catch (err) {
      setWishlistStatusMessage(t("import_error"), "status-err");
    }
  };
  reader.readAsText(file);
}

function centerAppGridInViewport(grid) {
  if (!grid || !isStandaloneAppMode()) return;
  requestAnimationFrame(() => {
    grid.style.marginInline = "auto";
    const rect = grid.getBoundingClientRect();
    const headerHeight = document.querySelector(".navbar")?.offsetHeight || 72;
    if (rect.top < headerHeight) {
      window.scrollBy({
        top: rect.top - headerHeight - 12,
        behavior: "smooth"
      });
    }
  });
}

function applySavedGridMode(grid, btn, optionButtons, mode, shouldCenter = false) {
  const validModes = new Set(["auto", "2", "3", "4", "5", "compact"]);
  const safeMode = validModes.has(mode) ? mode : "auto";
  localStorage.setItem("simulalert_grid_layout_mode", safeMode);

  if (safeMode === "auto") {
    grid.removeAttribute("data-cols");
    btn.classList.remove("has-custom-grid");
  } else {
    grid.setAttribute("data-cols", safeMode);
    btn.classList.add("has-custom-grid");
  }

  optionButtons.forEach((opt) => {
    opt.classList.toggle("active", opt.dataset.gridCols === safeMode);
  });

  if (shouldCenter) {
    centerAppGridInViewport(grid);
  }
}

let gridPickerInitialized = false;

function initGridLayoutPicker() {
  const grid = document.querySelector("#anime-view .anime-grid");
  const btn = document.getElementById("grid-layout-btn");
  const menu = document.getElementById("grid-layout-menu");
  if (!grid || !btn || !menu) return;

  const STORAGE_KEY = "simulalert_grid_layout_mode";
  const optionButtons = Array.from(menu.querySelectorAll(".grid-option-btn"));

  if (!gridPickerInitialized) {
    gridPickerInitialized = true;

    function setMenuOpen(open) {
      menu.classList.toggle("hidden", !open);
      btn.setAttribute("aria-expanded", String(open));
    }

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = !menu.classList.contains("hidden");
      setMenuOpen(!isOpen);
    });

    optionButtons.forEach((opt) => {
      opt.addEventListener("click", (e) => {
        e.stopPropagation();
        applySavedGridMode(grid, btn, optionButtons, opt.dataset.gridCols, true);
        setMenuOpen(false);
      });
    });

    document.addEventListener("click", (e) => {
      if (!menu.classList.contains("hidden") && !menu.contains(e.target) && e.target !== btn) {
        setMenuOpen(false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !menu.classList.contains("hidden")) {
        setMenuOpen(false);
      }
    });
  }

  applySavedGridMode(grid, btn, optionButtons, localStorage.getItem(STORAGE_KEY) || "auto", false);
}

function initAnimeThemePerksListeners() {
  document.getElementById("anime-theme-select")?.addEventListener("change", (e) => {
    isSignedInUser = true;
    currentAnimeTheme = ANIME_THEMES[e.target.value] ? e.target.value : "frieren";
    localStorage.setItem("simulalert_anime_theme", currentAnimeTheme);
    applyActiveThemeState();
    window.SimulAlertSync?.schedulePush();
  });

  document.getElementById("wallpaper-toggle")?.addEventListener("change", (e) => {
    isSignedInUser = true;
    wallpaperEnabled = Boolean(e.target.checked);
    localStorage.setItem("simulalert_wallpaper_enabled", JSON.stringify(wallpaperEnabled));
    applyWallpaperLayer();
    window.SimulAlertSync?.schedulePush();
  });

  document.getElementById("wallpaper-dim-select")?.addEventListener("change", (e) => {
    isSignedInUser = true;
    wallpaperDim = ["light", "medium", "heavy"].includes(e.target.value) ? e.target.value : "medium";
    localStorage.setItem("simulalert_wallpaper_dim", wallpaperDim);
    applyWallpaperLayer();
    window.SimulAlertSync?.schedulePush();
  });

  document.getElementById("custom-wallpaper-url")?.addEventListener("change", (e) => {
    isSignedInUser = true;
    customWallpaperUrl = e.target.value.trim();
    localStorage.setItem("simulalert_custom_wallpaper", customWallpaperUrl);
    applyWallpaperLayer();
    window.SimulAlertSync?.schedulePush();
  });

  document.getElementById("clear-custom-wallpaper-btn")?.addEventListener("click", () => {
    isSignedInUser = true;
    customWallpaperUrl = "";
    localStorage.removeItem("simulalert_custom_wallpaper");
    const input = document.getElementById("custom-wallpaper-url");
    if (input) input.value = "";
    applyWallpaperLayer();
    window.SimulAlertSync?.schedulePush();
  });
}

window.applySyncedStateFromCloud = function applySyncedStateFromCloud({ savedItems: cloudSaved, progressData: cloudProgress, prefs } = {}) {
  if (cloudSaved && typeof cloudSaved === "object") {
    savedItems = cloudSaved;
  }
  if (cloudProgress && typeof cloudProgress === "object") {
    progressData = cloudProgress;
  }

  const countEl = document.getElementById("wishlist-count");
  if (countEl) countEl.textContent = Object.keys(savedItems).length;

  if (prefs?.theme && (prefs.theme === "dark" || prefs.theme === "light") && prefs.theme !== currentTheme) {
    currentTheme = prefs.theme;
    localStorage.setItem("simulalert_theme", currentTheme);
  }

  setSignedInThemePerks(true, prefs);

  if (prefs?.lang && I18N[prefs.lang] && prefs.lang !== currentLang) {
    const langSelect = document.getElementById("lang-select");
    if (langSelect) langSelect.value = prefs.lang;
    applyLanguage(prefs.lang);
  }
  if (prefs?.gridMode) {
    localStorage.setItem("simulalert_grid_layout_mode", prefs.gridMode);
    initGridLayoutPicker();
  }

  wishlistSynced = false;
  refreshSavedItemsDates();
  updateGenreOptions();
  renderAnime();
  renderTop10Sidebar();
};

function initApp() {
  syncStandaloneAppMode();
  if (typeof window.matchMedia === "function") {
    const standaloneMedia = window.matchMedia("(display-mode: standalone)");
    if (typeof standaloneMedia.addEventListener === "function") {
      standaloneMedia.addEventListener("change", syncStandaloneAppMode);
    }
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentTab = btn.dataset.tab;
      const isNews = currentTab === "news";
      const isWishlist = currentTab === "wishlist";

      document.getElementById("anime-view")?.classList.toggle("hidden", isNews);
      document.getElementById("filter-bar")?.classList.toggle("hidden", isNews);
      document.getElementById("news-view")?.classList.toggle("hidden", !isNews);
      document.getElementById("season-toggle")?.classList.toggle("hidden", isNews || isWishlist);
      document.getElementById("wishlist-toolbar")?.classList.toggle("hidden", !isWishlist);
      document.getElementById("grid-picker-wrap")?.classList.toggle("hidden", isNews);
      if (isNews) {
        document.getElementById("grid-layout-menu")?.classList.add("hidden");
        document.getElementById("grid-layout-btn")?.setAttribute("aria-expanded", "false");
      }

      if (isNews) {
        fetchLiveNews();
      } else {
        if (isWishlist) {
          setWishlistStatusMessage(t("wishlist_backup_hint"));
          refreshSavedItemsDates();
        }
        updateGenreOptions();
        renderAnime();
      }
    });
  });

  document.querySelectorAll(".season-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".season-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentStatus = btn.dataset.status;
      isLiveSearching = false;
      searchQuery = "";
      selectedGenre = "ALL";
      autoLoadedPagesForFilter.clear();
      const searchEl = document.getElementById("search-input");
      if (searchEl) searchEl.value = "";
      loadAnime(currentStatus);
    });
  });

  document.querySelectorAll(".filter-chip:not(.news-source-chip)").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".filter-chip:not(.news-source-chip)").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      selectedPlatform = chip.dataset.platform;
      autoLoadedPagesForFilter.clear();
      renderAnime();
    });
  });

  document.querySelectorAll(".news-source-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".news-source-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      newsSourceFilter = chip.dataset.source;
      newsVisibleCount = 12;
      renderNewsList(newsCache);
    });
  });

  document.getElementById("genre-select")?.addEventListener("change", (e) => {
    selectedGenre = e.target.value;
    autoLoadedPagesForFilter.clear();
    renderAnime();
  });

  document.getElementById("search-input")?.addEventListener("input", (e) => {
    searchQuery = e.target.value.trim();
    clearTimeout(searchDebounce);
    if (currentTab === "wishlist") {
      isLiveSearching = false;
      renderAnime();
      return;
    }
    if (searchQuery.length >= 2) {
      isLiveSearching = true;
      searchDebounce = setTimeout(() => searchAniListGlobal(searchQuery), 350);
    } else {
      isLiveSearching = false;
      document.getElementById("loading")?.classList.add("hidden");
      updateGenreOptions();
      renderAnime();
    }
  });

  document.getElementById("sort-select")?.addEventListener("change", (e) => {
    sortBy = e.target.value;
    renderAnime();
  });

  document.getElementById("load-more-btn")?.addEventListener("click", () => {
    loadAnime(currentStatus, true);
  });

  document.getElementById("refresh-news-btn")?.addEventListener("click", () => {
    fetchLiveNews(true);
  });

  document.getElementById("news-load-more-btn")?.addEventListener("click", () => {
    newsVisibleCount += 12;
    renderNewsList(newsCache);
  });

  document.getElementById("export-wishlist-btn")?.addEventListener("click", exportWishlist);
  document.getElementById("import-wishlist-btn")?.addEventListener("click", () => {
    document.getElementById("import-wishlist-file")?.click();
  });
  document.getElementById("import-wishlist-file")?.addEventListener("change", (e) => {
    importWishlistFile(e.target.files[0]);
    e.target.value = "";
  });

  document.getElementById("modal-close")?.addEventListener("click", closeModal);
  document.getElementById("modal-backdrop")?.addEventListener("click", closeModal);

  document.getElementById("theme-toggle")?.addEventListener("click", () => {
    applyTheme(currentTheme === "dark" ? "light" : "dark");
  });

  const langSelectEl = document.getElementById("lang-select");
  if (langSelectEl) {
    langSelectEl.value = currentLang;
    langSelectEl.addEventListener("change", (e) => applyLanguage(e.target.value));
  }

  initAnimeThemePerksListeners();

  window.addEventListener("offline", () => updateOfflineBanner(false));
  window.addEventListener("online", () => {
    updateOfflineBanner(true);
    if (animeCache[currentStatus]?.length === 0) loadAnime(currentStatus);
    if (top10AllTime.length === 0) loadTop10AllTime();
  });

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  const countEl = document.getElementById("wishlist-count");
  if (countEl) countEl.textContent = Object.keys(savedItems).length;
  applyActiveThemeState();
  applyLanguage(currentLang);
  updateOfflineBanner(false);
  loadAnime("NOT_YET_RELEASED");
  loadTop10AllTime();
  initGridLayoutPicker();
  startSidebarRotation();
  window.SimulAlertSync?.init();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
