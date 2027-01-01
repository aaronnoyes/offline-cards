// Scryfall Tagger's oracle tags: what each card does, and which cards do similar things.
// data.tags rows are [slug, trivia, description, parent indexes, card index deltas, aliases].
const CardTags = (() => {
  function create(data) {
    const { cards } = data;
    const tags = data.tags.map(([slug, trivia, about, parents, deltas, aliases], id) => {
      let at = 0;
      return { id, slug, trivia: !!trivia, about, parents, aliases, children: [], direct: deltas.map(d => at += d) };
    });
    const bySlug = new Map();
    for (const t of tags) {
      for (const p of t.parents) tags[p].children.push(t.id);
      for (const i of t.direct) (cards[i].tagIds ||= []).push(t.id);
    }
    for (const t of tags) for (const a of t.aliases) bySlug.set(a, t);
    for (const t of tags) bySlug.set(t.slug, t);

    // A tag covers its own cards and those of every tag beneath it. Worked out on demand.
    function members(t, seen = new Set()) {
      if (t.members) return t.members;
      if (seen.has(t.id)) return new Set();
      seen.add(t.id);
      const all = new Set(t.direct);
      for (const c of t.children) for (const i of members(tags[c], seen)) all.add(i);
      return t.members = all;
    }
    // How telling a tag is: rare ones say more. Trivia (names, cycles, memes) says nothing.
    const weight = t => t.weight ??= t.trivia ? 0 : Math.log(cards.length / (members(t).size || cards.length));
    const on = c => (c.tagIds || []).map(i => tags[i]).sort((a, b) => a.trivia - b.trivia || weight(b) - weight(a));

    function profile(c) { // tag id -> weight, as a unit vector; inherited tags count half
      if (c.profile) return c.profile;
      const v = new Map();
      const climb = id => { for (const p of tags[id].parents) if (!v.has(p)) { v.set(p, weight(tags[p]) / 2); climb(p); } };
      for (const id of c.tagIds || []) v.set(id, weight(tags[id]));
      for (const id of c.tagIds || []) climb(id);
      let sum = 0;
      for (const [id, w] of v) if (w > 0) sum += w * w; else v.delete(id);
      // With nothing but a very broad tag or two (a basic land, say), any match would be noise.
      if (sum < 4) v.clear();
      for (const [id, w] of v) v.set(id, w / Math.sqrt(sum));
      return c.profile = v;
    }

    const KINDS = ['creature', 'instant', 'sorcery', 'artifact', 'enchantment', 'planeswalker', 'land', 'battle'];
    const kinds = c => c.kinds ||= KINDS.filter(k => (c.faces[0].t || '').toLowerCase().includes(k));
    const bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };
    // Tags decide what is similar; type, color, cost and popularity only order close calls.
    function nudge(a, b) {
      const either = bits(a.idMask | b.idMask);
      return (kinds(a).some(k => kinds(b).includes(k)) ? 0.06 : 0)
        + 0.05 * (either ? bits(a.idMask & b.idMask) / either : 1)
        + 0.05 * Math.max(0, 1 - Math.abs(a.v - b.v) / 3)
        + 0.03 * Math.max(0, 1 - (b.e || 30000) / 30000);
    }

    const cache = new Map();
    function similar(card) { // Map of card -> score, for every card alike enough to mention
      if (cache.has(card)) return cache.get(card);
      const mine = profile(card), candidates = new Set();
      for (const id of mine.keys()) for (const i of members(tags[id])) candidates.add(i);
      const scores = new Map();
      for (const i of candidates) {
        const c = cards[i];
        if (c === card) continue;
        const theirs = profile(c);
        let score = 0;
        for (const [id, w] of mine) score += w * (theirs.get(id) || 0);
        if (score >= 0.3) scores.set(c, score + nudge(card, c));
      }
      if (cache.size > 30) cache.clear();
      cache.set(card, scores);
      return scores;
    }
    // The most telling tags two cards have in common, leaving out parents of ones already named.
    function shared(a, b, limit = 3) {
      const theirs = profile(b), out = [], covered = new Set();
      const cover = id => { for (const p of tags[id].parents) if (!covered.has(p)) { covered.add(p); cover(p); } };
      const common = [...profile(a)].filter(([id]) => theirs.has(id)).map(([id]) => id);
      common.forEach(cover);
      for (const id of common.sort((x, y) => weight(tags[y]) - weight(tags[x]))) if (!covered.has(id)) out.push(tags[id]);
      return out.slice(0, limit);
    }
    const find = name => bySlug.get(name.toLowerCase().trim().replace(/[\s_]+/g, '-'));
    function suggest(name, limit = 4) {
      const words = name.toLowerCase().split(/[\s_-]+/).filter(Boolean);
      return tags.filter(t => words.every(w => t.slug.includes(w))).sort((a, b) => members(b).size - members(a).size).slice(0, limit);
    }
    return { on, members, similar, shared, find, suggest };
  }
  return { create };
})();
if (typeof module !== 'undefined') module.exports = CardTags;
