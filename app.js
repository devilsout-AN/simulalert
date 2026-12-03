let animeCache = { NOT_YET_RELEASED: new Array(), RELEASING: new Array() };
let liveSearchResults = new Array();
let isLiveSearching = false;
let searchDebounce = null;
let savedItems = JSON.parse(localStorage.getItem("simulalert_saved_items")) || {};
let currentTab = "upcoming", currentStatus = "NOT_YET_RELEASED", selectedPlatform = "ALL", searchQuery = "", sortBy = "POPULARITY";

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

  const t = title || "";
  const seasonMatch = t.match(/Season\s*(\d+)/i) || t.match(/(\d+)(?:nd|rd|th)\s*Season/i) || t.match(/\bS(\d+)\b/i);
  if (seasonMatch) return `Season ${seasonMatch.at(1)}`;
  if (/Part\s*(\d+)/i.test(t)) return `Season 1 (${t.match(/Part\s*(\d+)/i).at(0)})`;
  if (/Final Season/i.test(t)) return "Final Season";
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
  loadingEl.textContent = `Searching anime for "${term}"...`;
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
      if (latestFinishedTV) {
        activeOrUpcoming.unshift(latestFinishedTV);
      }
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
    seasonHeader.style.cssText = "font-weight:700; font-size:0.88rem; color:#a5b4fc; margin-bottom:0.35rem;";
    seasonHeader.textContent = `📺 Franchise History (${tvCount} TV ${tvCount === 1 ? "Season" : "Seasons"} Tracked)`;
    box.appendChild(seasonHeader);

    if (relatedEntries.length > 0) {
      relatedEntries.forEach((entry) => {
        const p = document.createElement("div");
        p.style.cssText = "font-size:0.83rem; color:#cbd5e1; margin-bottom:0.2rem;";
        p.textContent = entry.text;
        box.appendChild(p);
      });
    } else {
      const p = document.createElement("div");
      p.style.cssText = "font-size:0.83rem; color:#94a3b8; margin-bottom:0.2rem;";
      p.textContent = currentFormat === "MOVIE" ? "• Standalone or upcoming theatrical release." : "• First TV season in this series.";
      box.appendChild(p);
    }

    const newsHeader = document.createElement("div");
    newsHeader.style.cssText = "font-weight:700; font-size:0.88rem; color:#38bdf8; margin-top:0.75rem; margin-bottom:0.3rem;";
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
    newsLink.style.cssText = "font-size:0.84rem; color:#f8fafc; text-decoration:underline;";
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
  loadingEl.textContent = "Fetching seasonal simulcasts & posters...";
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
  extraBox.style.cssText = "background:#090d16; border:1px solid #26334d; border-radius:10px; padding:0.85rem; margin-bottom:1rem; font-size:0.85rem; color:#94a3b8;";
  extraBox.textContent = "Loading franchise seasons & latest news...";

  const actions = document.createElement("div"); actions.className = "modal-actions";

  const wishBtn = document.createElement("button");
  wishBtn.className = isSaved ? "wish-btn saved" : "wish-btn";
  wishBtn.style.cssText = "margin-top:0; width:auto; padding:0.65rem 1.2rem;";
  wishBtn.textContent = isSaved ? "🔔 In Wishlist" : "+ Alert Me";
  wishBtn.onclick = () => { toggleWishlist(anime.id); openModal(anime.id); };
  actions.appendChild(wishBtn);

  if (anime.trailerUrl) {
    const a = document.createElement("a"); a.className = "trailer-btn"; a.href = anime.trailerUrl; a.target = "_blank"; a.rel = "noopener"; a.textContent = "▶ Watch Trailer";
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
  if (currentTab === "wishlist") {
    source = Object.values(savedItems);
  } else if (isLiveSearching) {
    source = liveSearchResults;
  }

  let filtered = source.filter((a) => {
    const matchesPlatform = selectedPlatform === "ALL" || a.platforms.includes(selectedPlatform);
    const matchesLocalSearch = isLiveSearching || a.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesPlatform && matchesLocalSearch;
  });

  if (sortBy === "DATE_ASC") filtered = filtered.slice().sort((a, b) => a.sortTimestamp - b.sortTimestamp);

  if (filtered.length === 0) {
    const msg = document.createElement("p"); msg.className = "status-msg";
    msg.textContent = currentTab === "wishlist" ? "Your wishlist is empty. Tap '+ Alert Me' on any anime!" : "No anime match those filters right now.";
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
    meta.textContent = anime.airingInfo ? (anime.status === "FINISHED" ? anime.airingInfo : `Next: ${anime.airingInfo}`) : `Premiere: ${anime.releaseDate}`;
    const badges = document.createElement("div"); badges.className = "badges";
    anime.platforms.forEach((p) => { const b = document.createElement("span"); b.className = getBadgeClass(p); b.textContent = p === "Disney Plus" ? "Disney+" : p; badges.appendChild(b); });

    const btn = document.createElement("button"); btn.className = isSaved ? "wish-btn saved" : "wish-btn";
    btn.textContent = isSaved ? "🔔 In Wishlist" : "+ Alert Me"; btn.onclick = () => toggleWishlist(anime.id);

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
    document.getElementById("loading").classList.add("hidden");
    renderAnime();
  }
});

document.getElementById("sort-select").addEventListener("change", (e) => { sortBy = e.target.value; renderAnime(); });
document.getElementById("modal-close").addEventListener("click", closeModal);
document.getElementById("modal-backdrop").addEventListener("click", closeModal);

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) { navigator.serviceWorker.register("sw.js"); }
document.getElementById("wishlist-count").textContent = Object.keys(savedItems).length;
loadAnime("NOT_YET_RELEASED");

