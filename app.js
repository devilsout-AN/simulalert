let animeCache = { NOT_YET_RELEASED: new Array(), RELEASING: new Array() };
let liveSearchResults = new Array();
let isLiveSearching = false;
let searchDebounce = null;
let savedItems = JSON.parse(localStorage.getItem("simulalert_saved_items")) || {};
let currentTab = "upcoming", currentStatus = "NOT_YET_RELEASED", selectedPlatform = "ALL", searchQuery = "", sortBy = "POPULARITY";
let currentLang = localStorage.getItem("simulalert_lang") || "en";
let currentTheme = localStorage.getItem("simulalert_theme") || "dark";

const I18N = {
  en: {
    tab_browse: "Browse", tab_wishlist: "Wishlist", tab_news: "News",
    hero_pill: "✨ Seasonal Simulcast Radar", hero_title: "Never miss a simulcast drop.",
    hero_desc: "Track currently airing & upcoming anime, see where they stream, and build your personal release wishlist.",
    btn_upcoming: "Upcoming", btn_airing: "Airing Now", search_placeholder: "Search anime titles...",
    sort_pop: "Sort: Most Popular", sort_date: "Sort: Earliest Premiere", filter_all: "All Platforms",
    loading_msg: "Fetching seasonal simulcasts & posters...", news_title: "Quick Simulcast Updates",
    news_desc: "Short, spoiler-free announcements and streaming license drops.",
    alert_me: "+ Alert Me", in_wishlist: "🔔 In Wishlist", premiere: "Premiere", next_ep: "Next",
    watch_trailer: "▶ Watch Trailer", empty_wish: "Your wishlist is empty. Tap '+ Alert Me' on any anime!",
    no_match: "No anime match those filters right now."
  },
  es: {
    tab_browse: "Explorar", tab_wishlist: "Lista", tab_news: "Noticias",
    hero_pill: "✨ Radar de Estrenos Simulcast", hero_title: "No te pierdas ningún estreno de anime.",
    hero_desc: "Sigue los animes en emisión y próximos estrenos, dónde verlos y crea tu lista de alertas.",
    btn_upcoming: "Próximos", btn_airing: "En Emisión", search_placeholder: "Buscar títulos de anime...",
    sort_pop: "Orden: Más Populares", sort_date: "Orden: Estreno Más Cercano", filter_all: "Todas las Plataformas",
    loading_msg: "Cargando estrenos y pósters...", news_title: "Actualizaciones Rápidas",
    news_desc: "Anuncios breves sin spoilers y nuevas licencias de streaming.",
    alert_me: "+ Avisarme", in_wishlist: "🔔 En Mi Lista", premiere: "Estreno", next_ep: "Próximo",
    watch_trailer: "▶ Ver Tráiler", empty_wish: "Tu lista está vacía. ¡Toca '+ Avisarme' en cualquier anime!",
    no_match: "No hay animes que coincidan con esos filtros."
  },
  ja: {
    tab_browse: "一覧", tab_wishlist: "お気に入り", tab_news: "ニュース",
    hero_pill: "✨ サイマル配信レーダー", hero_title: "新作アニメの配信を見逃さない。",
    hero_desc: "放送中・放送予定のアニメや配信サイトをチェックして、自分だけの通知リストを作ろう。",
    btn_upcoming: "放送予定", btn_airing: "放送中", search_placeholder: "アニメタイトルを検索...",
    sort_pop: "並び替え: 人気順", sort_date: "並び替え: 放送日が近い順", filter_all: "すべての配信サイト",
    loading_msg: "アニメ情報を読み込み中...", news_title: "最新アニメ速報",
    news_desc: "ネタバレなしの最新発表や配信決定ニュース。",
    alert_me: "+ 通知登録", in_wishlist: "🔔 登録済み", premiere: "放送予定", next_ep: "次回",
    watch_trailer: "▶ 予告編を見る", empty_wish: "リストは空です。「+ 通知登録」で追加しましょう！",
    no_match: "条件に一致するアニメが見つかりません。"
  }
};

function t(key) {
  return (I18N[currentLang] && I18N[currentLang][key]) || I18N.en[key] || key;
}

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
  renderAnime();
}

function applyTheme(theme) {
  currentTheme = theme;
  localStorage.setItem("simulalert_theme", theme);
  const isLight = theme === "light";
  document.body.classList.toggle("light-mode", isLight);
  const btn = document.getElementById("theme-toggle");
  if (btn) btn.textContent = isLight ? "🌙" : "☀️";
}

const sampleNews = [
  { tag: "Streaming Drop", title: "Crunchyroll Confirms Global Simulcast Lineup for Upcoming Season", summary: "Over 30 new and returning series will stream same-day with English subtitles starting next month." },
  { tag: "Release Date", title: "New Sci-Fi Action Original Locks In Premiere Window", summary: "The studio released a 60-second teaser confirming Episode 1 drops globally on Netflix and Disney+." },
  { tag: "Dub Update", title: "Same-Day English Dub Announced for Top Fantasy Adaptation", summary: "Fans won't have to wait two weeks—Episode 1 sub and dub launch simultaneously on Max and Crunchyroll." }
];

function stripHtml(html) {
  if (!html) return "No synopsis available yet.";
  const doc = new DOMParser().parseFromString(html, "text/html");
  return doc.body.textContent || "No synopsis available yet.";
}

function detectSeasonLabel(title, relationsEdges, format) {
  if (format === "MOVIE") return "🎬 Movie";
  if (format === "OVA" || format === "ONA") return format;
  if (format === "SPECIAL") return "Special";

  const str = title || "";
  const seasonMatch = str.match(/Season\s*(\d+)/i) || str.match(/(\d+)(?:nd|rd|th)\s*Season/i) || str.match(/\bS(\d+)\b/i);
  if (seasonMatch) return `Season ${seasonMatch.at(1)}`;
  if (/Part\s*(\d+)/i.test(str)) return `Season 1 (${str.match(/Part\s*(\d+)/i).at(0)})`;
  if (/Final Season/i.test(str)) return "Final Season";
  const hasPrequel = (relationsEdges || new Array()).some((e) => e.relationType === "PREQUEL");
  if (hasPrequel) return "Sequel Season";
  return "Season 1";
}

function buildYoutubeUrl(videoId) {
  if (!videoId) return null;
  const host = ["https://", "www", ".youtube.com"].join("");
  const u = new URL(host);
  u.pathname = "/watch";
  u.searchParams.set("v", videoId);
  return u.toString();
}
function mapAniListMedia(item) {
  const links = item.externalLinks || new Array();
  const platforms = links.map((l) => (l.site === "HBO Max" ? "Max" : l.site)).filter((s) => ["Crunchyroll", "Netflix", "Disney Plus", "Max", "Hulu", "HIDIVE", "Amazon"].includes(s));
  const y = item.startDate?.year, m = item.startDate?.month, d = item.startDate?.day;
  const dateStr = y ? `${y}-${String(m || "TBA").padStart(2, "0")}-${String(d || "TBA").padStart(2, "0")}` : "Release Date TBA";
  const sortTimestamp = y ? new Date(y, (m || 12) - 1, d || 28).getTime() : 9999999999999;

  let airingInfo = "";
  if (item.status === "RELEASING" && item.nextAiringEpisode) {
    const epDate = new Date(item.nextAiringEpisode.airingAt * 1000);
    airingInfo = `Ep ${item.nextAiringEpisode.episode} • ${epDate.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
  } else if (item.status === "FINISHED") {
    airingInfo = `Streaming Now (${y || "Released"})`;
  }

  const trailerUrl = item.trailer?.site === "youtube" ? buildYoutubeUrl(item.trailer.id) : null;
  const studioNodes = item.studios?.nodes || new Array();
  const displayTitle = item.title.english || item.title.romaji;
  const seasonLabel = detectSeasonLabel(displayTitle + " " + (item.title.romaji || ""), item.relations?.edges, item.format);
  const lengthText = item.format === "MOVIE" ? "Feature Film" : (item.episodes ? `${item.episodes} eps` : "Ongoing / TBA");

  return {
    id: item.id, title: displayTitle, seasonLabel, format: item.format || "TV", status: item.status || "NOT_YET_RELEASED",
    cover: item.coverImage.extraLarge || item.coverImage.large, releaseDate: dateStr, airingInfo, sortTimestamp,
    description: stripHtml(item.description), genres: item.genres || new Array(),
    episodes: lengthText, studio: studioNodes.length > 0 ? studioNodes.at(0).name : "Studio TBA",
    trailerUrl, platforms: platforms.length > 0 ? Array.from(new Set(platforms)) : ["Platform TBA"]
  };
}

async function fetchAniList(status) {
  const url = ["https://", "graphql", ".anilist.co"].join("");
  const query = `query ($status: MediaStatus) { Page(page: 1, perPage: 30) { media(type: ANIME, status: $status, sort: POPULARITY_DESC) { id format status title { english romaji } description(asHtml: false) genres episodes studios(isMain: true) { nodes { name } } trailer { id site } coverImage { extraLarge large } startDate { year month day } nextAiringEpisode { episode airingAt } externalLinks { site } relations { edges { relationType } } } } }`;
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify({ query, variables: { status } }) });
  if (!res.ok) throw new Error("AniList " + res.status);
  const json = await res.json();
  return json.data.Page.media.map(mapAniListMedia);
}

async function searchAniListGlobal(term) {
  const loadingEl = document.getElementById("loading");
  loadingEl.classList.remove("hidden");
  loadingEl.textContent = `${t("loading_msg")}`;
  try {
    const url = ["https://", "graphql", ".anilist.co"].join("");
    const query = `query ($search: String) { Page(page: 1, perPage: 20) { media(type: ANIME, search: $search, format_in: [TV, MOVIE], sort: SEARCH_MATCH) { id format status title { english romaji } description(asHtml: false) genres episodes studios(isMain: true) { nodes { name } } trailer { id site } coverImage { extraLarge large } startDate { year month day } nextAiringEpisode { episode airingAt } externalLinks { site } relations { edges { relationType } } } } }`;
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify({ query, variables: { search: term } }) });
    const json = await res.json();
    const allMatches = (json.data?.Page?.media || new Array()).map(mapAniListMedia);

    const activeOrUpcoming = allMatches.filter((m) => m.status === "NOT_YET_RELEASED" || m.status === "RELEASING");
    const hasUpcomingOrAiringTV = activeOrUpcoming.some((m) => m.format === "TV");

    if (!hasUpcomingOrAiringTV) {
      const latestFinishedTV = allMatches.find((m) => m.status === "FINISHED" && m.format === "TV");
      if (latestFinishedTV) activeOrUpcoming.unshift(latestFinishedTV);
    }

    liveSearchResults = activeOrUpcoming.length > 0 ? activeOrUpcoming : allMatches.slice(0, 6);
    loadingEl.classList.add("hidden");
    renderAnime();
  } catch (e) {
    loadingEl.textContent = "Search failed. Please try again.";
  }
}

async function fetchFranchiseDetails(id, title, currentFormat) {
  const box = document.getElementById("modal-extra-details");
  if (!box) return;
  try {
    const url = ["https://", "graphql", ".anilist.co"].join("");
    const query = `query ($id: Int) { Media(id: $id) { relations { edges { relationType node { id format status startDate { year } episodes title { english romaji } } } } } }`;
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify({ query, variables: { id } }) });
    const json = await res.json();
    const edges = json.data?.Media?.relations?.edges || new Array();

    const relatedEntries = edges
      .filter((e) => ["PREQUEL", "SEQUEL", "SIDE_STORY", "PARENT"].includes(e.relationType) && ["TV", "MOVIE"].includes(e.node?.format))
      .map((e) => {
        const n = e.node;
        const name = n.title.english || n.title.romaji;
        const typeTag = n.format === "MOVIE" ? "Movie" : "TV";
        const yr = n.startDate?.year ? ` (${n.startDate.year})` : "";
        const eps = n.format === "TV" && n.episodes ? ` • ${n.episodes} eps` : "";
        const st = n.status === "FINISHED" ? "Released" : (n.status === "RELEASING" ? "Airing Now" : "Upcoming");
        return { isTV: n.format === "TV", text: `• [${typeTag}] ${name}${yr}${eps} — ${st}` };
      });

    const tvCount = relatedEntries.filter((r) => r.isTV).length + (currentFormat === "TV" ? 1 : 0);
    box.innerHTML = "";

    const seasonHeader = document.createElement("div");
    seasonHeader.style.cssText = "font-weight:700; font-size:0.88rem; color:var(--primary); margin-bottom:0.35rem;";
    seasonHeader.textContent = `📺 Franchise History (${tvCount} TV ${tvCount === 1 ? "Season" : "Seasons"} Tracked)`;
    box.appendChild(seasonHeader);

    if (relatedEntries.length > 0) {
      relatedEntries.forEach((entry) => {
        const p = document.createElement("div");
        p.style.cssText = "font-size:0.83rem; color:var(--desc-text); margin-bottom:0.2rem;";
        p.textContent = entry.text;
        box.appendChild(p);
      });
    } else {
      const p = document.createElement("div");
      p.style.cssText = "font-size:0.83rem; color:var(--text-muted); margin-bottom:0.2rem;";
      p.textContent = currentFormat === "MOVIE" ? "• Standalone or upcoming theatrical release." : "• First TV season in this series.";
      box.appendChild(p);
    }

    const newsHeader = document.createElement("div");
    newsHeader.style.cssText = "font-weight:700; font-size:0.88rem; color:#0284c7; margin-top:0.75rem; margin-bottom:0.3rem;";
    newsHeader.textContent = "📰 Latest News & Updates";
    box.appendChild(newsHeader);

    const newsLink = document.createElement("a");
    const annHost = ["https://", "www", ".animenewsnetwork.com"].join("");
    const annSearch = new URL(annHost);
    annSearch.pathname = "/search";
    annSearch.searchParams.set("q", title);
    newsLink.href = annSearch.toString();
    newsLink.target = "_blank";
    newsLink.rel = "noopener";
    newsLink.style.cssText = "font-size:0.84rem; color:var(--text); text-decoration:underline;";
    newsLink.textContent = `View latest announcements & news for ${title} →`;
    box.appendChild(newsLink);
  } catch (e) {
    box.textContent = "Could not load additional season history.";
  }
}
async function fetchJikan(status) {
  const endpoint = status === "RELEASING" ? "/v4/seasons/now" : "/v4/seasons/upcoming";
  const res = await fetch(["https://", "api.jikan.moe", endpoint].join(""));
  if (!res.ok) throw new Error("Jikan " + res.status);
  const json = await res.json();
  const map = new Map();
  (json.data || new Array()).forEach((item) => { if (!map.has(item.mal_id)) map.set(item.mal_id, item); });

  return Array.from(map.values()).map((item) => {
    const streaming = (item.streaming || new Array()).map((s) => (s.name === "HBO Max" ? "Max" : s.name)).filter((n) => ["Crunchyroll", "Netflix", "Disney Plus", "Max", "Hulu", "HIDIVE", "Amazon Prime Video"].includes(n));
    const dateStr = item.aired?.string && item.aired.string !== "Not available" ? item.aired.string.split(" to ").at(0) : (item.season && item.year ? `${item.season.toUpperCase()} ${item.year}` : "Release Date TBA");
    const sortTimestamp = item.aired?.from ? new Date(item.aired.from).getTime() : 9999999999999;
    const studios = item.studios || new Array();
    const displayTitle = item.title_english || item.title;
    const fmt = (item.type || "TV").toUpperCase();
    const seasonLabel = detectSeasonLabel(displayTitle + " " + (item.title || ""), new Array(), fmt);

    return {
      id: item.mal_id, title: displayTitle, seasonLabel, format: fmt, status, cover: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url || "",
      releaseDate: dateStr, airingInfo: "", sortTimestamp, description: item.synopsis || "No synopsis available yet.",
      genres: (item.genres || new Array()).map((g) => g.name), episodes: fmt === "MOVIE" ? "Feature Film" : (item.episodes ? `${item.episodes} eps` : "TBA"),
      studio: studios.length > 0 ? studios.at(0).name : "Studio TBA", trailerUrl: item.trailer?.url || null,
      platforms: streaming.length > 0 ? Array.from(new Set(streaming)) : ["Platform TBA"]
    };
  });
}

async function loadAnime(status) {
  const loadingEl = document.getElementById("loading");
  if (animeCache[status].length > 0) { loadingEl.classList.add("hidden"); renderAnime(); return; }
  loadingEl.classList.remove("hidden");
  loadingEl.textContent = t("loading_msg");
  document.getElementById("anime-grid").innerHTML = "";
  try {
    animeCache[status] = await fetchAniList(status);
    loadingEl.classList.add("hidden");
    renderAnime();
  } catch (e1) {
    try {
      animeCache[status] = await fetchJikan(status);
      loadingEl.classList.add("hidden");
      renderAnime();
    } catch (e2) {
      loadingEl.textContent = `Feed error (${e1.message} / ${e2.message}). Please refresh.`;
    }
  }
}

function getBadgeClass(platform) {
  const p = platform.toLowerCase();
  if (p.includes("crunchyroll")) return "badge badge-crunchyroll";
  if (p.includes("netflix")) return "badge badge-netflix";
  if (p.includes("disney")) return "badge badge-disney";
  if (p.includes("max")) return "badge badge-max";
  if (p.includes("hulu")) return "badge badge-hulu";
  if (p.includes("hidive")) return "badge badge-hidive";
  return "badge";
}

function findAnimeById(id) {
  return liveSearchResults.find((a) => a.id === id) || animeCache.NOT_YET_RELEASED.find((a) => a.id === id) || animeCache.RELEASING.find((a) => a.id === id) || savedItems[id];
}

function toggleWishlist(id) {
  if (savedItems[id]) { delete savedItems[id]; }
  else { const anime = findAnimeById(id); if (anime) savedItems[id] = anime; }
  localStorage.setItem("simulalert_saved_items", JSON.stringify(savedItems));
  document.getElementById("wishlist-count").textContent = Object.keys(savedItems).length;
  renderAnime();
}

function openModal(id) {
  const anime = findAnimeById(id);
  if (!anime) return;
  const isSaved = Boolean(savedItems[id]);
  const body = document.getElementById("modal-body");
  body.innerHTML = "";

  const grid = document.createElement("div"); grid.className = "modal-grid";
  const img = document.createElement("img"); img.className = "modal-poster"; img.src = anime.cover; img.alt = anime.title;
  const info = document.createElement("div"); info.className = "modal-info";
  const h2 = document.createElement("h2"); h2.textContent = anime.title;
  const meta = document.createElement("div"); meta.className = "modal-meta";
  meta.textContent = `${anime.seasonLabel || "Season 1"} • Studio: ${anime.studio} • ${anime.episodes} • ${anime.airingInfo || anime.releaseDate}`;

  const genres = document.createElement("div"); genres.className = "genre-list";
  anime.genres.forEach((g) => { const s = document.createElement("span"); s.className = "genre-pill"; s.textContent = g; genres.appendChild(s); });

  const badges = document.createElement("div"); badges.className = "badges"; badges.style.marginBottom = "0.9rem";
  anime.platforms.forEach((p) => { const b = document.createElement("span"); b.className = getBadgeClass(p); b.textContent = p === "Disney Plus" ? "Disney+" : p; badges.appendChild(b); });

  const desc = document.createElement("p"); desc.className = "modal-desc"; desc.textContent = anime.description;

  const extraBox = document.createElement("div");
  extraBox.id = "modal-extra-details";
  extraBox.className = "modal-extra-box";
  extraBox.textContent = "Loading franchise seasons & latest news...";

  const actions = document.createElement("div"); actions.className = "modal-actions";

  const wishBtn = document.createElement("button");
  wishBtn.className = isSaved ? "wish-btn saved" : "wish-btn";
  wishBtn.style.cssText = "margin-top:0; width:auto; padding:0.65rem 1.2rem;";
  wishBtn.textContent = isSaved ? t("in_wishlist") : t("alert_me");
  wishBtn.onclick = () => { toggleWishlist(anime.id); openModal(anime.id); };
  actions.appendChild(wishBtn);

  if (anime.trailerUrl) {
    const a = document.createElement("a"); a.className = "trailer-btn"; a.href = anime.trailerUrl; a.target = "_blank"; a.rel = "noopener"; a.textContent = t("watch_trailer");
    actions.appendChild(a);
  }

  info.append(h2, meta, genres, badges, desc, extraBox, actions);
  grid.append(img, info);
  body.appendChild(grid);
  document.getElementById("anime-modal").classList.remove("hidden");

  fetchFranchiseDetails(anime.id, anime.title, anime.format);
}
function closeModal() { document.getElementById("anime-modal").classList.add("hidden"); }

function renderAnime() {
  const grid = document.getElementById("anime-grid");
  grid.innerHTML = "";

  let source = animeCache[currentStatus];
  if (currentTab === "wishlist") source = Object.values(savedItems);
  else if (isLiveSearching) source = liveSearchResults;

  let filtered = source.filter((a) => {
    const matchesPlatform = selectedPlatform === "ALL" || a.platforms.includes(selectedPlatform);
    const matchesLocalSearch = isLiveSearching || a.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesPlatform && matchesLocalSearch;
  });

  if (sortBy === "DATE_ASC") filtered = filtered.slice().sort((a, b) => a.sortTimestamp - b.sortTimestamp);

  if (filtered.length === 0) {
    const msg = document.createElement("p"); msg.className = "status-msg";
    msg.textContent = currentTab === "wishlist" ? t("empty_wish") : t("no_match");
    grid.appendChild(msg); return;
  }

  filtered.forEach((anime) => {
    const isSaved = Boolean(savedItems[anime.id]);
    const card = document.createElement("div"); card.className = "card";
    const wrap = document.createElement("div"); wrap.className = "poster-wrap"; wrap.onclick = () => openModal(anime.id);
    const img = document.createElement("img"); img.src = anime.cover; img.alt = anime.title; img.loading = "lazy";
    const hint = document.createElement("span"); hint.className = "poster-hint"; hint.textContent = anime.seasonLabel || "Season 1";
    wrap.append(img, hint);

    const body = document.createElement("div"); body.className = "card-body";
    const title = document.createElement("div"); title.className = "card-title"; title.textContent = anime.title; title.onclick = () => openModal(anime.id);
    const meta = document.createElement("div"); meta.className = "meta";
    meta.textContent = anime.airingInfo ? (anime.status === "FINISHED" ? anime.airingInfo : `${t("next_ep")}: ${anime.airingInfo}`) : `${t("premiere")}: ${anime.releaseDate}`;
    const badges = document.createElement("div"); badges.className = "badges";
    anime.platforms.forEach((p) => { const b = document.createElement("span"); b.className = getBadgeClass(p); b.textContent = p === "Disney Plus" ? "Disney+" : p; badges.appendChild(b); });

    const btn = document.createElement("button"); btn.className = isSaved ? "wish-btn saved" : "wish-btn";
    btn.textContent = isSaved ? t("in_wishlist") : t("alert_me"); btn.onclick = () => toggleWishlist(anime.id);

    body.append(title, meta, badges, btn);
    card.append(wrap, body);
    grid.appendChild(card);
  });
}

function renderNews() {
  const list = document.getElementById("news-list"); list.innerHTML = "";
  sampleNews.forEach((n) => {
    const card = document.createElement("article"); card.className = "news-card";
    const tag = document.createElement("span"); tag.className = "news-tag"; tag.textContent = n.tag;
    const h3 = document.createElement("h3"); h3.textContent = n.title;
    const p = document.createElement("p"); p.textContent = n.summary;
    card.append(tag, h3, p); list.appendChild(card);
  });
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active"); currentTab = btn.dataset.tab;
    const isNews = currentTab === "news";
    document.getElementById("anime-view").classList.toggle("hidden", isNews);
    document.getElementById("filter-bar").classList.toggle("hidden", isNews);
    document.getElementById("news-view").classList.toggle("hidden", !isNews);
    document.getElementById("season-toggle").classList.toggle("hidden", isNews || currentTab === "wishlist");
    isNews ? renderNews() : renderAnime();
  });
});

document.querySelectorAll(".season-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".season-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active"); currentStatus = btn.dataset.status;
    isLiveSearching = false; searchQuery = ""; document.getElementById("search-input").value = "";
    loadAnime(currentStatus);
  });
});

document.querySelectorAll(".filter-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".filter-chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active"); selectedPlatform = chip.dataset.platform; renderAnime();
  });
});

document.getElementById("search-input").addEventListener("input", (e) => {
  searchQuery = e.target.value.trim();
  clearTimeout(searchDebounce);
  if (currentTab === "wishlist") { isLiveSearching = false; renderAnime(); return; }
  if (searchQuery.length >= 2) {
    isLiveSearching = true;
    searchDebounce = setTimeout(() => searchAniListGlobal(searchQuery), 350);
  } else {
    isLiveSearching = false;
    document.getElementById("loading").classList.add("hidden");
    renderAnime();
  }
});

document.getElementById("sort-select").addEventListener("change", (e) => { sortBy = e.target.value; renderAnime(); });
document.getElementById("modal-close").addEventListener("click", closeModal);
document.getElementById("modal-backdrop").addEventListener("click", closeModal);

document.getElementById("theme-toggle").addEventListener("click", () => {
  applyTheme(currentTheme === "dark" ? "light" : "dark");
});

const langSelectEl = document.getElementById("lang-select");
langSelectEl.value = currentLang;
langSelectEl.addEventListener("change", (e) => applyLanguage(e.target.value));

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) { navigator.serviceWorker.register("sw.js"); }
document.getElementById("wishlist-count").textContent = Object.keys(savedItems).length;
applyTheme(currentTheme);
applyLanguage(currentLang);
loadAnime("NOT_YET_RELEASED");
