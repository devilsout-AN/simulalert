async function fetchFranchiseDetails(id, title, currentFormat) {
  const box = document.getElementById("modal-extra-details");
  if (!box) return;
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
              startDate { year }
              episodes
              title { english romaji }
              externalLinks { site url type }
            }
          }
        }
      }
    }`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ query, variables: { id } })
    });
    const json = await res.json();
    const edges = json.data?.Media?.relations?.edges || [];

    const trackedPlatforms = ["Crunchyroll", "Netflix", "Disney Plus", "HBO Max", "Max", "Hulu", "HIDIVE", "Amazon Prime Video", "Amazon"];

    const relatedEntries = edges
      .filter((e) => ["PREQUEL", "SEQUEL", "SIDE_STORY", "PARENT"].includes(e.relationType) && ["TV", "MOVIE"].includes(e.node?.format))
      .map((e) => {
        const n = e.node;
        const name = n.title.english || n.title.romaji;
        const typeTag = n.format === "MOVIE" ? "Movie" : "TV";
        const yr = n.startDate?.year ? ` (${n.startDate.year})` : "";
        const eps = n.format === "TV" && n.episodes ? ` • ${n.episodes} eps` : "";
        const st = n.status === "FINISHED" ? "Released" : (n.status === "RELEASING" ? "Airing Now" : "Upcoming");

        const streamLinks = (n.externalLinks || [])
          .filter((l) => {
            const matchesSite = trackedPlatforms.includes(l.site);
            const matchesStreamingType = !l.type || l.type === "STREAMING";
            return matchesSite && matchesStreamingType && Boolean(l.url);
          })
          .map((l) => {
            const label = l.site === "HBO Max" ? "Max" : (l.site === "Disney Plus" ? "Disney+" : (l.site === "Amazon Prime Video" || l.site === "Amazon" ? "Prime Video" : l.site));
            return { label, url: l.url };
          });

        const uniqueLinks = [];
        const seenUrls = new Set();
        streamLinks.forEach((sl) => {
          if (!seenUrls.has(sl.url)) {
            seenUrls.add(sl.url);
            uniqueLinks.push(sl);
          }
        });

        return {
          isTV: n.format === "TV",
          text: `• [${typeTag}] ${name}${yr}${eps} — ${st}`,
          watchLinks: uniqueLinks
        };
      });

    const tvCount = relatedEntries.filter((r) => r.isTV).length + (currentFormat === "TV" ? 1 : 0);
    box.innerHTML = "";

    const seasonHeader = document.createElement("div");
    seasonHeader.style.cssText = "font-weight:700; font-size:0.88rem; color:var(--primary); margin-bottom:0.35rem;";
    seasonHeader.textContent = `📺 Franchise History (${tvCount} TV ${tvCount === 1 ? "Season" : "Seasons"} Tracked)`;
    box.appendChild(seasonHeader);

    if (relatedEntries.length > 0) {
      relatedEntries.forEach((entry) => {
        const itemWrap = document.createElement("div");
        itemWrap.style.cssText = "margin-bottom:0.45rem;";

        const p = document.createElement("div");
        p.style.cssText = "font-size:0.83rem; color:var(--desc-text);";
        p.textContent = entry.text;
        itemWrap.appendChild(p);

        const watchRow = document.createElement("div");
        watchRow.style.cssText = "display:flex; flex-wrap:wrap; align-items:center; gap:0.4rem; margin-top:0.2rem; padding-left:0.75rem;";

        const watchLabel = document.createElement("span");
        watchLabel.style.cssText = "font-size:0.76rem; color:var(--text-muted); font-weight:600;";
        watchLabel.textContent = "Watch on:";
        watchRow.appendChild(watchLabel);

        if (entry.watchLinks.length > 0) {
          entry.watchLinks.forEach((wl) => {
            const a = document.createElement("a");
            a.href = wl.url;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            a.textContent = `${wl.label} ↗`;
            a.style.cssText = "font-size:0.76rem; font-weight:700; color:#818cf8; background:rgba(99,102,241,0.14); border:1px solid rgba(99,102,241,0.35); padding:0.12rem 0.5rem; border-radius:6px; text-decoration:none;";
            watchRow.appendChild(a);
          });
        } else {
          const fallbackA = document.createElement("a");
          const searchUrl = new URL("https://www.justwatch.com/us/search");
          searchUrl.searchParams.set("q", entry.text.replace(/^•\s*\[[^\]]+\]\s*/, "").split(" — ")[0]);
          fallbackA.href = searchUrl.toString();
          fallbackA.target = "_blank";
          fallbackA.rel = "noopener noreferrer";
          fallbackA.textContent = "Check Streaming Availability ↗";
          fallbackA.style.cssText = "font-size:0.76rem; font-weight:600; color:var(--text-muted); text-decoration:underline;";
          watchRow.appendChild(fallbackA);
        }

        itemWrap.appendChild(watchRow);
        box.appendChild(itemWrap);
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
    const annSearch = new URL("https://www.animenewsnetwork.com/search");
    annSearch.searchParams.set("q", title);
    newsLink.href = annSearch.toString();
    newsLink.target = "_blank";
    newsLink.rel = "noopener noreferrer";
    newsLink.style.cssText = "font-size:0.84rem; color:var(--text); text-decoration:underline;";
    newsLink.textContent = `View latest announcements & news for ${title} →`;
    box.appendChild(newsLink);
  } catch (e) {
    box.textContent = "Could not load additional season history.";
  }
}
