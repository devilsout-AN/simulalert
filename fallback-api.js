window.MyAnimeAlertFallback = {
  async fetchAnime({ limit = 20, offset = 0 } = {}) {
    const res = await fetch(`https://kitsu.io/api/edge/anime?page[limit]=${limit}&page[offset]=${offset}`);
    if (!res.ok) throw new Error(`Kitsu ${res.status}`);
    const json = await res.json();
    return (json.data || []).map((item) => {
      const attrs = item.attributes || {};
      return {
        id: `kitsu-${item.id}`,
        title: attrs.canonicalTitle || attrs.titles?.en || attrs.titles?.en_jp || "Untitled",
        status: attrs.status === "current" ? "RELEASING" : (attrs.status === "upcoming" ? "NOT_YET_RELEASED" : "FINISHED"),
        coverImage: attrs.posterImage?.large || attrs.posterImage?.medium || "",
        startDate: attrs.startDate || "Release Date TBA",
        synopsis: attrs.synopsis || "",
        genres: [],
        episodeCount: attrs.episodeCount || null,
        streamingLinks: []
      };
    });
  }
};
