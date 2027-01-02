// Deck themes. Each theme (themes.json) is a few roles a deck needs, and each role is a search.
const CardThemes = (() => {
  function create(data, search) {
    const themes = data.themes.map(t => ({ ...t, groups: t.groups.map(g => ({ ...g })) }));
    const names = new Map();
    const key = s => s.toLowerCase().replace(/[^a-z0-9+]+/g, '-').replace(/^-|-$/g, '');
    for (const t of themes) for (const n of t.aliases || []) names.set(key(n), t);
    for (const t of themes) { names.set(key(t.name), t); names.set(t.slug, t); }
    const test = g => g.test ||= search.matcher(data, g.query);

    const popularity = c => c.e ? Math.max(0, 1 - Math.log(c.e) / Math.log(40000)) : 0;
    // Popularity is for Commander as a whole, so how well a card fits the theme has to count too:
    // cards filling several roles, and the defining roles, rise above cards that are just played everywhere.
    function score(t, c) {
      let fit = 0;
      t.groups.forEach((g, i) => { if (test(g)(c)) fit += 1 / (1 + i * 0.5); });
      return fit ? popularity(c) + 0.3 * fit : 0;
    }
    return {
      all: themes,
      find: name => names.get(key(name)),
      fits: (t, c) => t.groups.some(g => test(g)(c)),
      inGroup: (g, c) => test(g)(c),
      score, popularity,
      of: c => themes.filter(t => test(t.groups[0])(c)),
    };
  }
  return { create };
})();
if (typeof module !== 'undefined') module.exports = CardThemes;
