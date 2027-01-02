// Deck themes. Each theme (themes.json) is a few roles a deck needs, and each role is a search.
const CardThemes = (() => {
  function create(data, search) {
    const themes = data.themes.map(t => ({ ...t, groups: t.groups.map(g => ({ ...g })) }));
    const names = new Map();
    const key = s => s.toLowerCase().replace(/[^a-z0-9+]+/g, '-').replace(/^-|-$/g, '');
    for (const t of themes) for (const n of t.aliases || []) names.set(key(n), t);
    for (const t of themes) { names.set(key(t.name), t); names.set(t.slug, t); }
    // The only cards a query could match: for each "or" part, those with a tag it requires.
    function candidates(query) {
      let depth = 0;
      const flat = query.replace(/"[^"]*"|[()]|[^"()]+/g, t => { // blank out anything in brackets or quotes
        if (t === '(') return depth++ ? '' : ' ';
        if (t === ')') return --depth ? '' : ' ';
        return depth || t[0] === '"' ? '' : t;
      });
      const found = new Set();
      for (const part of flat.split(/\sor\s/)) {
        const tag = data.tagger.find(part.match(/(?:^|\s)otag:([\w-]+)/)?.[1] || '');
        if (!tag) return data.cards;
        for (const i of data.tagger.members(tag)) found.add(i);
      }
      return [...found].map(i => data.cards[i]);
    }
    // Which cards fill a role, worked out once: the themes list asks about every card for every theme.
    const test = g => {
      if (!g.test) {
        const hits = new Set(candidates(g.query).filter(search.matcher(data, g.query)));
        g.test = c => hits.has(c);
      }
      return g.test;
    };

    const popularity = c => c.e ? Math.max(0, 1 - Math.log(c.e) / Math.log(40000)) : 0;
    // Popularity is for Commander as a whole, so how well a card fits the theme has to count too:
    // cards filling several roles, and the defining roles, rise above cards that are just played everywhere.
    function score(t, c) {
      let fit = 0;
      t.groups.forEach((g, i) => { if (test(g)(c)) fit += 1 / (1 + i * 0.5); });
      return fit ? popularity(c) + 0.2 * fit : 0;
    }
    return {
      all: themes,
      find: name => names.get(key(name)),
      fits: (t, c) => t.groups.some(g => test(g)(c)),
      inGroup: (g, c) => test(g)(c),
      score, popularity,
      // The first two roles are what make a deck that theme; the rest is support any deck might run.
      of: c => themes.filter(t => t.groups.slice(0, 2).some(g => test(g)(c))),
    };
  }
  return { create };
})();
if (typeof module !== 'undefined') module.exports = CardThemes;
