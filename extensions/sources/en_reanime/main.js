/// <reference path="../../hoshi.d.ts" />

// ReAnime: an anime catalogue with a clean JSON API.
//
// Browsing, search, details and episode lists work. Streaming is not possible
// because the actual video is behind FlixCloud's WebAssembly + AES encryption
// that Hoshi's sandbox cannot decode.  The `streams()` function explains this.

const base = 'https://reanime.cz';

function titleOf(t) {
  return t.english || t.romaji || t.user_preferred || '';
}

function coverOf(ci) {
  return ci.extra_large || ci.large || ci.medium || '';
}

// ---------------------------------------------------------------------------
// The source
// ---------------------------------------------------------------------------

registerSource({
  browse: async function ({ listing, page }) {
    if (listing === 'popular') {
      var limit = 30;
      var offset = (page - 1) * limit;
      var url = base + '/api/v1/search?q=*&sort=popularity_desc&limit=' + limit + '&offset=' + offset;
      var response = await http.get(url);
      var body = response.json();
      var results = body.results || [];
      var entries = [];
      for (var i = 0; i < results.length; i++) {
        var r = results[i];
        entries.push({
          id: r.anime_id,
          type: 'anime',
          title: titleOf(r.title),
          cover: coverOf(r.cover_image),
        });
      }
      var total = body.total || 0;
      return { entries: entries, hasNextPage: offset + limit < total };
    }
    // Latest — newest anime, sorted by release date.
    var limit = 30;
    var offset = (page - 1) * limit;
    var url = base + '/api/v1/search?q=*&sort=newest&limit=' + limit + '&offset=' + offset;
    var response = await http.get(url);
    var body = response.json();
    var results = body.results || [];
    var entries = [];
    for (var j = 0; j < results.length; j++) {
      var item = results[j];
      entries.push({
        id: item.anime_id,
        type: 'anime',
        title: titleOf(item.title),
        cover: coverOf(item.cover_image),
      });
    }
    var total = body.total || 0;
    return { entries: entries, hasNextPage: offset + limit < total };
  },

  search: async function ({ query, page }) {
    var limit = 30;
    var offset = (page - 1) * limit;
    var response = await http.get(base + '/api/v1/search', {
      query: { q: query, limit: String(limit), offset: String(offset) },
    });
    var body = response.json();
    var results = body.results || [];
    var entries = [];
    for (var i = 0; i < results.length; i++) {
      var r = results[i];
      entries.push({
        id: r.anime_id,
        type: 'anime',
        title: titleOf(r.title),
        cover: coverOf(r.cover_image),
      });
    }
    var total = body.total || 0;
    return { entries: entries, hasNextPage: offset + limit < total };
  },

  details: async function ({ id }) {
    var response = await http.get(base + '/api/v1/anime/' + encodeURIComponent(id));
    var a = response.json();
    var epResponse = await http.get(base + '/api/v1/anime/' + encodeURIComponent(id) + '/episodes');
    var epData = epResponse.json();
    var episodes = epData.data || [];

    // Status.
    var statusText = (a.status || '').toUpperCase();
    var status = statusText === 'FINISHED' || statusText === 'FINISHED'
      ? 'completed'
      : statusText === 'RELEASING'
      ? 'ongoing'
      : statusText === 'NOT_YET_RELEASED' || statusText === 'NOT YET RELEASED'
      ? 'unknown'
      : statusText === 'CANCELLED' || statusText === 'HIATUS'
      ? 'hiatus'
      : 'unknown';

    // Studo names as author.
    var studios = a.studios || [];
    var author = '';
    for (var i = 0; i < studios.length; i++) {
      if (author) author += ', ';
      author += studios[i].name;
    }

    var anilistId = a.anilist_id;
    var units = [];
    for (var j = 0; j < episodes.length; j++) {
      var ep = episodes[j];
      if (!ep.playable && ep.playable !== undefined) continue;
      units.push({
        // Encode the anilist_id so that servers() can find it.
        id: anilistId + '/' + ep.episode_number,
        title: ep.title || 'Episode ' + ep.episode_number,
        number: ep.episode_number,
        publishedAt: (ep.aired || '').slice(0, 10) || undefined,
      });
    }

    return {
      id: id,
      type: 'anime',
      title: titleOf(a.title) || id,
      cover: coverOf(a.cover_image || a.banner_image || {}),
      description: a.description || undefined,
      author: author || undefined,
      genres: a.genres || undefined,
      status: status,
      webUrl: base + '/anime/' + id,
      units: units,
    };
  },

  servers: async function ({ id }) {
    // id is "anilistId/episodeNumber".
    var parts = id.split('/');
    if (parts.length < 2) return [];
    var anilistId = parts[0];
    var epNumber = parts[1];
    try {
      var response = await http.get(base + '/api/flix/' + anilistId + '/' + epNumber);
      var body = response.json();
      if (!body.success) return [];
      var raw = body.servers || [];
      var servers = [];
      for (var i = 0; i < raw.length; i++) {
        var s = raw[i];
        servers.push({
          id: s.dataLink,
          name: s.serverName,
          audio: s.dataType === 'dub' ? 'dub' : 'sub',
        });
      }
      return servers;
    } catch (e) {
      return [];
    }
  },

  streams: async function () {
    throw new Error(
      "ReAnime streams are behind FlixCloud's WebAssembly + AES encryption and " +
      'cannot be played in Hoshi. Use the catalogue to browse, search and find ' +
      'episodes, then watch them in your browser.',
    );
  },

  locate: function ({ url }) {
    // Match /anime/psyren-9qpamm and /watch/psyren-9qpamm
    var m = /\/(?:anime|watch)\/([a-z0-9-]+)/.exec(url);
    if (m && url.indexOf('reanime.cz') >= 0) return { id: m[1], type: 'anime' };
    return null;
  },
});