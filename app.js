let animeCache = {
  NOT_YET_RELEASED: new Array(),
  RELEASING: new Array()
};
let savedItems = JSON.parse(localStorage.getItem("simulalert_saved_items")) || {};
let currentTab = "upcoming";
let currentStatus = "NOT_YET_RELEASED";
let selectedPlatform = "ALL";
let searchQuery = "";
let sortBy = "POPULARITY";

const sampleNews = [
  {
    tag: "Streaming Drop",
    title: "Crunchyroll Confirms Global Simulcast Lineup for Upcoming Season",
    summary: "Over 30 new and returning series will stream same-day with English subtitles starting next month."
  },
  {
    tag: "Release Date",
    title: "New Sci-Fi Action Original Locks In Premiere Window",
    summary: "The studio released a 60-second teaser confirming Episode 1 drops globally on Netflix and Disney+."
  },
  {
    tag: "Dub Update",
    title: "Same-Day English Dub Announced for Top Fantasy Adaptation",
    summary: "Fans won't have to wait two weeks—Episode 1 sub and dub launch simultaneously on Max and Crunchyroll."
  }
];

function stripHtml(html) {
  if (!html) return "No synopsis available yet.";
  const doc = new DOMParser().parseFromString(html, "text/html");
  return doc.body.textContent || "No synopsis available yet.";
}

async function fetchAniListByStatus(status) {
  const url = ["https://", "graphql", ".anilist.co"].join("");
  const query = `
    query ($status: MediaStatus) {
      Page(page: 1, perPage: 30) {
        media(type: ANIME, status: $status, sort: POPULARITY_DESC) {
          id
          title { english romaji }
          description(asHtml: false)
          genres
          episodes
          studios(isMain: true) { nodes { name } }
          trailer { id site }
          coverImage { extraLarge large }
          startDate { year month day }
          nextAiringEpisode { episode airingAt }
          externalLinks { site }
        }
      }
    }
  `;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({ query, variables: { status } })
  });
  if (!res.ok) throw new Error("AniList HTTP " + res.status);
  const json = await res.json();

  return json.data.Page.media.map((item) => {
    const links = item.externalLinks || new Array();
    const platforms = links
      .map((l) => (l.site === "HBO Max" ? "Max" : l.site))
      .filter((s) => ["Crunchyroll", "Netflix", "Disney Plus", "Max", "Hulu", "HIDIVE", "Amazon"].includes(s));

    const y = item.startDate?.year;
    const m = item.startDate?.month;
    const d = item.startDate?.day;

    const dateStr = y
      ? `${y}-${String(m || "TBA").padStart(2, "0")}-${String(d || "TBA").padStart(2, "0")}`
      : "Release Date TBA";

    const sortTimestamp = y ? new Date(y, (m || 12) - 1, d || 28).getTime() : 9999999999999;

    let airingInfo = "";
    if (status === "RELEASING" && item.nextAiringEpisode) {
      const epDate = new Date(item.nextAiringEpisode.airingAt * 1000);
      airingInfo = `Ep ${item.nextAiringEpisode.episode} • ${epDate.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
    }

    const trailerUrl =
  const trailerUrl = item.trailer?.site === "youtube" && item.trailer?.id ? "https://youtube.com" + item.trailer.id : null;

        ? ["https://", "://youtube.com", item.trailer.id].join("")
        : null;

    const studioNodes = item.studios?.nodes || new Array();

    return {
      id: item.id,
      title: item.title.english || item.title.romaji,
      cover: item.coverImage.extraLarge || item.coverImage.large,
      releaseDate: dateStr,
      airingInfo,
      sortTimestamp,
      description: stripHtml(item.description),
      genres: item.genres || new Array(),
      episodes: item.episodes ? `${item.episodes} eps` : "Ongoing / TBA",
      studio: studioNodes.length > 0 ? studioNodes[0].name : "Studio TBA",
      trailerUrl,
      platforms: platforms.length > 0 ? Array.from(new Set(platforms)) : ["Platform TBA"]
    };
  });
}

async function fetchJikanFallback(status) {
  const endpoint = status === "RELEASING" ? "/v4/seasons/now" : "/v4/seasons/upcoming";
  const url = ["https://", "api.jikan.moe", endpoint].join("");
  const res = await fetch(url);
  if (!res.ok) throw new Error("Jikan HTTP " + res.status);
  const json = await res.json();

  const uniqueMap = new Map();
  (json.data || new Array()).forEach((item) => {
    if (!uniqueMap.has(item.mal_id)) uniqueMap.set(item.mal_id, item);
  });

  return Array.from(uniqueMap.values()).map((item) => {
    const streamingList = (item.streaming || new Array())
      .map((s) => (s.name === "HBO Max" ? "Max" : s.name))
      .filter((name) => ["Crunchyroll", "Netflix", "Disney Plus", "Max", "Hulu", "HIDIVE", "Amazon Prime Video"].includes(name));

    const dateStr = item.aired?.string && item.aired.string !== "Not available"
      ? item.aired.string.split(" to ")[0]
      : (item.season && item.year ? `${item.season.toUpperCase()} ${item.year}` : "Release Date TBA");

    const sortTimestamp = item.aired?.from ? new Date(item.aired.from).getTime() : 9999999999999;
    const studios = item.studios || new Array();

    return {
      id: item.mal_id,
      title: item.title_english || item.title,
      cover: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url || "",
      releaseDate: dateStr,
      airingInfo: "",
      sortTimestamp,
      description: item.synopsis || "No synopsis available yet.",
      genres: (item.genres || new Array()).map((g) => g.name),
      episodes: item.episodes ? `${item.episodes} eps` : "TBA",
      studio: studios.length > 0 ? studios[0].name : "Studio TBA",
      trailerUrl: item.trailer?.url || null,
      platforms: streamingList.length > 0 ? Array.from(new Set(streamingList)) : ["Platform TBA"]
    };
  });
}

async function loadAnime(status) {
  const loadingEl = document.getElementById("loading");
  if (animeCache[status].length > 0) {
    loadingEl.classList.add("hidden");
    renderAnime();
    return;
  }

  loadingEl.classList.remove("hidden");
  loadingEl.textContent = "Fetching seasonal simulcasts & posters...";
  document.getElementById("anime-grid").innerHTML = "";

  try {
    animeCache[status] = await fetchAniListByStatus(status);
    loadingEl.classList.add("hidden");
    renderAnime();
  } catch (err1) {
    try {
      animeCache[status] = await fetchJikanFallback(status);
      loadingEl.classList.add("hidden");
      renderAnime();
    } catch (err2) {
      loadingEl.textContent = `Feed error (${err1.message} / ${err2.message}). Please refresh.`;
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
  return (
    animeCache.NOT_YET_RELEASED.find((a) => a.id === id) ||
    animeCache.RELEASING.find((a) => a.id === id) ||
    savedItems[id]
  );
}

function toggleWishlist(id) {
  if (savedItems[id]) {
    delete savedItems[id];
  } else {
    const anime = findAnimeById(id);
    if (anime) savedItems[id] = anime;
  }
  localStorage.setItem("simulalert_saved_items", JSON.stringify(savedItems));
  updateWishlistCount();
  renderAnime();
}

function updateWishlistCount() {
  document.getElementById("wishlist-count").textContent = Object.keys(savedItems).length;
}

function openModal(id) {
  const anime = findAnimeById(id);
  if (!anime) return;

  const isSaved = Boolean(savedItems[id]);
  const modalBody = document.getElementById("modal-body");
  modalBody.innerHTML = "";

  const grid = document.createElement("div");
  grid.className = "modal-grid";

  const img = document.createElement("img");
  img.className = "modal-poster";
  img.src = anime.cover;
  img.alt = anime.title;

  const info = document.createElement("div");
  info.className = "modal-info";

  const h2 = document.createElement("h2");
  h2.textContent = anime.title;

  const meta = document.createElement("div");
  meta.className = "modal-meta";
  meta.textContent = `Studio: ${anime.studio} • Length: ${anime.episodes} • Schedule: ${anime.airingInfo || anime.releaseDate}`;

  const genreList = document.createElement("div");
  genreList.className = "genre-list";
  anime.genres.forEach((g) => {
    const pill = document.createElement("span");
    pill.className = "genre-pill";
    pill.textContent = g;
    genreList.appendChild(pill);
  });

  const badges = document.createElement("div");
  badges.className = "badges";
  badges.style.marginBottom = "0.9rem";
  anime.platforms.forEach((p) => {
    const b = document.createElement("span");
    b.className = getBadgeClass(p);
    b.textContent = p === "Disney Plus" ? "Disney+" : p;
    badges.appendChild(b);
  });

  const desc = document.createElement("p");
  desc.className = "modal-desc";
  desc.textContent = anime.description;

  const actions = document.createElement("div");
  actions.className = "modal-actions";

  const wishBtn = document.createElement("button");
  wishBtn.className = isSaved ? "wish-btn saved" : "wish-btn";
  wishBtn.style.marginTop = "0";
  wishBtn.style.width = "auto";
  wishBtn.style.padding = "0.65rem 1.2rem";
  wishBtn.textContent = isSaved ? "🔔 In Wishlist" : "+ Alert Me";
  wishBtn.onclick = () => {
    toggleWishlist(anime.id);
    openModal(anime.id);
  };
  actions.appendChild(wishBtn);

  if (anime.trailerUrl) {
    const trailerLink = document.createElement("a");
    trailerLink.className = "trailer-btn";
    trailerLink.href = anime.trailerUrl;
    trailerLink.target = "_blank";
    trailerLink.rel = "noopener";
    trailerLink.textContent = "▶ Watch Trailer";
    actions.appendChild(trailerLink);
  }

info.append(h2, meta, genreList, badges, desc, actions);
grid.append(img, info);
modalBody.appendChild(grid);
document.getElementById("anime-modal").classList.remove("hidden");
}
function closeModal() {
document.getElementById("anime-modal").classList.add("hidden");
}
function renderAnime() {
const grid = document.getElementById("anime-grid");
grid.innerHTML = "";
const sourceList =
currentTab === "wishlist" ? Object.values(savedItems) : animeCache[currentStatus];
let filtered = sourceList.filter((anime) => {
const matchesPlatform = selectedPlatform === "ALL" || anime.platforms.includes(selectedPlatform);
const matchesSearch = anime.title.toLowerCase().includes(searchQuery.toLowerCase());
return matchesPlatform && matchesSearch;
});
if (sortBy === "DATE_ASC") {
filtered = filtered.slice().sort((a, b) => a.sortTimestamp - b.sortTimestamp);
}
if (filtered.length === 0) {
const msg = document.createElement("p");
msg.className = "status-msg";
msg.textContent =
currentTab === "wishlist"
? "Your wishlist is empty. Tap '+ Alert Me' on any anime!"
: "No anime match those filters right now.";
grid.appendChild(msg);
return;
}
filtered.forEach((anime) => {
const isSaved = Boolean(savedItems[anime.id]);
const card = document.createElement("div");
card.className = "card";
const posterWrap = document.createElement("div");
posterWrap.className = "poster-wrap";
posterWrap.onclick = () => openModal(anime.id);
const img = document.createElement("img");
img.src = anime.cover;
img.alt = anime.title;
img.loading = "lazy";
const hint = document.createElement("span");
hint.className = "poster-hint";
hint.textContent = "Details";
posterWrap.append(img, hint);
const body = document.createElement("div");
body.className = "card-body";
const title = document.createElement("div");
title.className = "card-title";
title.textContent = anime.title;
title.onclick = () => openModal(anime.id);
const meta = document.createElement("div");
meta.className = "meta";
meta.textContent = anime.airingInfo
? Next: ${anime.airingInfo}
: Premiere: ${anime.releaseDate};
const badges = document.createElement("div");
badges.className = "badges";
anime.platforms.forEach((p) => {
const b = document.createElement("span");
b.className = getBadgeClass(p);
b.textContent = p === "Disney Plus" ? "Disney+" : p;
badges.appendChild(b);
});
const btn = document.createElement("button");
btn.className = isSaved ? "wish-btn saved" : "wish-btn";
btn.textContent = isSaved ? "🔔 In Wishlist" : "+ Alert Me";
btn.onclick = () => toggleWishlist(anime.id);
body.append(title, meta, badges, btn);
card.append(posterWrap, body);
grid.appendChild(card);
});
}
function renderNews() {
const list = document.getElementById("news-list");
list.innerHTML = "";
sampleNews.forEach((n) => {
const card = document.createElement("article");
card.className = "news-card";
const tag = document.createElement("span");
tag.className = "news-tag";
tag.textContent = n.tag;
const h3 = document.createElement("h3");
h3.textContent = n.title;
const p = document.createElement("p");
p.textContent = n.summary;
card.append(tag, h3, p);
list.appendChild(card);
});
}
document.querySelectorAll(".tab-btn").forEach((btn) => {
btn.addEventListener("click", () => {
document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
btn.classList.add("active");
currentTab = btn.dataset.tab;
if (currentTab === "news") {
document.getElementById("anime-view").classList.add("hidden");
document.getElementById("filter-bar").classList.add("hidden");
document.getElementById("season-toggle").classList.add("hidden");
document.getElementById("news-view").classList.remove("hidden");
renderNews();
} else {
document.getElementById("news-view").classList.add("hidden");
document.getElementById("anime-view").classList.remove("hidden");
document.getElementById("filter-bar").classList.remove("hidden");
document.getElementById("season-toggle").classList.toggle("hidden", currentTab === "wishlist");
renderAnime();
}
});
});
document.querySelectorAll(".season-btn").forEach((btn) => {
btn.addEventListener("click", () => {
document.querySelectorAll(".season-btn").forEach((b) => b.classList.remove("active"));
btn.classList.add("active");
currentStatus = btn.dataset.status;
loadAnime(currentStatus);
});
});
document.querySelectorAll(".filter-chip").forEach((chip) => {
chip.addEventListener("click", () => {
document.querySelectorAll(".filter-chip").forEach((c) => c.classList.remove("active"));
chip.classList.add("active");
selectedPlatform = chip.dataset.platform;
renderAnime();
});
});
document.getElementById("search-input").addEventListener("input", (e) => {
searchQuery = e.target.value;
renderAnime();
});
document.getElementById("sort-select").addEventListener("change", (e) => {
sortBy = e.target.value;
renderAnime();
});
document.getElementById("modal-close").addEventListener("click", closeModal);
document.getElementById("modal-backdrop").addEventListener("click", closeModal);
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
navigator.serviceWorker.register("sw.js");
}
updateWishlistCount();
loadAnime("NOT_YET_RELEASED");
