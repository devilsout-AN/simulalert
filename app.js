let allAnime = [];
let wishlist = JSON.parse(localStorage.getItem("simulalert_wishlist")) || [];
let currentTab = "upcoming";
let selectedPlatform = "ALL";
let searchQuery = "";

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

async function tryAniList() {
  const url = ["https://", "graphql", ".anilist.co"].join("");
  const query = `
    query {
      Page(page: 1, perPage: 24) {
        media(type: ANIME, status: NOT_YET_RELEASED, sort: POPULARITY_DESC) {
          id
          title { english romaji }
          coverImage { extraLarge large }
          startDate { year month day }
          externalLinks { site }
        }
      }
    }
  `;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({ query })
  });
  if (!res.ok) throw new Error("AniList HTTP " + res.status);
  const json = await res.json();
  return json.data.Page.media.map((item) => {
    const platforms = (item.externalLinks || [])
      .map((l) => (l.site === "HBO Max" ? "Max" : l.site))
      .filter((s) => ["Crunchyroll", "Netflix", "Disney Plus", "Max", "Hulu", "HIDIVE", "Amazon"].includes(s));

    const dateStr = item.startDate?.year
      ? `${item.startDate.year}-${String(item.startDate.month || "TBA").padStart(2, "0")}-${String(item.startDate.day || "TBA").padStart(2, "0")}`
      : "Release Date TBA";

    return {
      id: item.id,
      title: item.title.english || item.title.romaji,
      cover: item.coverImage.extraLarge || item.coverImage.large,
      releaseDate: dateStr,
      platforms: platforms.length > 0 ? [...new Set(platforms)] : ["Platform TBA"]
    };
  });
}

async function tryJikan() {
  const url = ["https://", "api.jikan.moe", "/v4/seasons/upcoming"].join("");
  const res = await fetch(url);
  if (!res.ok) throw new Error("Jikan HTTP " + res.status);
  const json = await res.json();
  const uniqueMap = new Map();
  (json.data || []).forEach((item) => {
    if (!uniqueMap.has(item.mal_id)) uniqueMap.set(item.mal_id, item);
  });

  return Array.from(uniqueMap.values()).map((item) => {
    const streamingList = (item.streaming || [])
      .map((s) => (s.name === "HBO Max" ? "Max" : s.name))
      .filter((name) => ["Crunchyroll", "Netflix", "Disney Plus", "Max", "Hulu", "HIDIVE", "Amazon Prime Video"].includes(name));

    const dateStr = item.aired?.string && item.aired.string !== "Not available"
      ? item.aired.string.split(" to ")[0]
      : (item.season && item.year ? `${item.season.toUpperCase()} ${item.year}` : "Release Date TBA");

    return {
      id: item.mal_id,
      title: item.title_english || item.title,
      cover: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url || "",
      releaseDate: dateStr,
      platforms: streamingList.length > 0 ? [...new Set(streamingList)] : ["Platform TBA"]
    };
  });
}

async function fetchUpcomingAnime() {
  const loadingEl = document.getElementById("loading");
  try {
    allAnime = await tryAniList();
    loadingEl.classList.add("hidden");
    renderAnime();
  } catch (err1) {
    try {
      allAnime = await tryJikan();
      loadingEl.classList.add("hidden");
      renderAnime();
    } catch (err2) {
      loadingEl.textContent = `Feed error (${err1.message} / ${err2.message}). Try disabling ad-blockers or refreshing.`;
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

function toggleWishlist(id) {
  if (wishlist.includes(id)) {
    wishlist = wishlist.filter((item) => item !== id);
  } else {
    wishlist.push(id);
  }
  localStorage.setItem("simulalert_wishlist", JSON.stringify(wishlist));
  updateWishlistCount();
  renderAnime();
}

function updateWishlistCount() {
  document.getElementById("wishlist-count").textContent = wishlist.length;
}

function renderAnime() {
  const grid = document.getElementById("anime-grid");
  grid.innerHTML = "";

  let filtered = allAnime.filter((anime) => {
    const matchesTab = currentTab === "upcoming" || wishlist.includes(anime.id);
    const matchesPlatform = selectedPlatform === "ALL" || anime.platforms.includes(selectedPlatform);
    const matchesSearch = anime.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesPlatform && matchesSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<p class="status-msg">${
      currentTab === "wishlist"
        ? "Your wishlist is empty. Tap '+ Alert Me' on any upcoming anime!"
        : "No upcoming anime match those filters right now."
    }</p>`;
    return;
  }

  filtered.forEach((anime) => {
    const isSaved = wishlist.includes(anime.id);
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="poster-wrap">
        <img src="${anime.cover}" alt="${anime.title}" loading="lazy" />
      </div>
      <div class="card-body">
        <div class="card-title">${anime.title}</div>
        <div class="meta">Premiere: ${anime.releaseDate}</div>
        <div class="badges">
          ${anime.platforms
            .map((p) => `<span class="${getBadgeClass(p)}">${p === "Disney Plus" ? "Disney+" : p}</span>`)
            .join("")}
        </div>
        <button class="wish-btn ${isSaved ? "saved" : ""}" onclick="toggleWishlist(${anime.id})">
          ${isSaved ? "🔔 In Wishlist" : "+ Alert Me"}
        </button>
      </div>
    `;
    grid.appendChild(card);
  });
}

function renderNews() {
  const list = document.getElementById("news-list");
  list.innerHTML = sampleNews
    .map(
      (n) => `
      <article class="news-card">
        <span class="news-tag">${n.tag}</span>
        <h3>${n.title}</h3>
        <p>${n.summary}</p>
      </article>
    `
    )
    .join("");
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentTab = btn.dataset.tab;

    if (currentTab === "news") {
      document.getElementById("anime-view").classList.add("hidden");
      document.getElementById("filter-bar").classList.add("hidden");
      document.getElementById("news-view").classList.remove("hidden");
      renderNews();
    } else {
      document.getElementById("news-view").classList.add("hidden");
      document.getElementById("anime-view").classList.remove("hidden");
      document.getElementById("filter-bar").classList.remove("hidden");
      renderAnime();
    }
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

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js");
}

updateWishlistCount();
fetchUpcomingAnime();

