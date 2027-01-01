// Saved card lists. Kept in this browser's localStorage; no page code in here.
// An entry is {n: name, k: "set/number", q: quantity}. Rebuilding the card data can change
// which printing represents a card, so the name is what identifies it and k only breaks ties.
const CardLists = (() => {
  const KEY = 'offline-card-lists';
  const HEADINGS = /^(deck|main ?deck|main|sideboard|commander|companion|maybeboard|tokens|about)\s*:?$/i;

  function create(data, fold, storage) {
    const foldName = s => fold(s) || s.trim(); // there is a card named "_____"
    const byKey = new Map(), byName = new Map();
    for (const c of data.cards) byKey.set(c.s + '/' + c.N, c);
    const offer = (name, c) => {
      const k = foldName(name), old = byName.get(k);
      if (!old || (old.x && !c.x)) byName.set(k, c);
    };
    for (const c of data.cards) offer(c.n, c);
    for (const c of data.cards) if (c.f) { // front-face names, without shadowing a real card
      const k = foldName(c.f[0].n);
      if (!byName.has(k)) byName.set(k, c);
    }

    let lists = [];
    const api = { saved: true };
    const find = name => byName.get(foldName(name));
    const cardOf = e => { const c = byKey.get(e.k); return c && c.n === e.n ? c : find(e.n); };
    const entryOf = (list, c) => list.cards.find(e => cardOf(e) === c);

    api.load = () => {
      let saved = null;
      try { saved = JSON.parse(storage().getItem(KEY)); } catch { /* unreadable or blocked: start empty */ }
      lists = Array.isArray(saved) ? saved.filter(l => l && l.id && Array.isArray(l.cards)) : [];
    };
    function save() {
      try { storage().setItem(KEY, JSON.stringify(lists)); api.saved = true; } catch { api.saved = false; }
    }

    api.all = () => lists;
    api.get = id => lists.find(l => l.id === id) || null;
    api.add = name => {
      const list = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name.trim() || 'Untitled list', cards: [] };
      lists.push(list); save();
      return list;
    };
    api.remove = id => { lists = lists.filter(l => l.id !== id); save(); };
    api.replace = (list, name, cards) => { list.name = name.trim() || list.name; list.cards = cards; save(); };
    api.quantity = (list, c) => entryOf(list, c)?.q || 0;
    api.change = (list, c, by) => {
      const e = entryOf(list, c), q = Math.max(0, (e?.q || 0) + by);
      if (!e) { if (q) list.cards.push({ n: c.n, k: c.s + '/' + c.N, q }); }
      else if (q) e.q = q;
      else list.cards.splice(list.cards.indexOf(e), 1);
      save();
    };
    api.cards = list => [...new Set(list.cards.map(cardOf).filter(Boolean))];
    api.total = list => list.cards.reduce((n, e) => n + e.q, 0);
    api.containing = c => lists.filter(l => entryOf(l, c));

    api.toText = list => list.cards.map(e => `${e.q} ${e.n}`).join('\n');
    // Accepts "Name", "4 Name", "4x Name", and deck exports like "4 Name (SET) 123 *F*".
    api.fromText = (text, list) => {
      const cards = [], unknown = [], seen = new Map();
      const current = new Map((list?.cards || []).map(e => [foldName(e.n), e]));
      for (const raw of text.split('\n')) {
        const line = raw.trim();
        if (!line || /^(#|\/\/)/.test(line) || HEADINGS.test(line)) continue;
        const match = name => {
          const k = foldName(name);
          if (!k) return null;
          const e = current.get(k); // tokens share names: keep the one already in the list
          const c = e ? cardOf(e) : byName.get(k);
          return c ? { n: c.n, k: c.s + '/' + c.N } : e ? { n: e.n, k: e.k } : null;
        };
        let q = 1, hit = match(line); // whole line first: some names start with a number
        if (!hit) {
          const m = line.match(/^(?:(\d{1,4})\s*x?\s+)?(.+)$/i);
          if (m[1]) q = +m[1];
          hit = match(m[2]) || match(m[2].replace(/\s+[([][a-z0-9]{2,6}[)\]].*$/i, '')) || match(m[2].replace(/\s+\*.*$/, ''));
        }
        if (!hit) { unknown.push(line); continue; }
        if (!q) continue;
        const id = hit.n + '|' + hit.k;
        if (seen.has(id)) seen.get(id).q += q;
        else { const e = { ...hit, q }; seen.set(id, e); cards.push(e); }
      }
      return { cards, unknown };
    };
    api.load();
    return api;
  }
  return { create, KEY };
})();
if (typeof module !== 'undefined') module.exports = CardLists;
