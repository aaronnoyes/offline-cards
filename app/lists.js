// Saved card lists. Kept in this browser's localStorage; no page code in here.
// An entry is {n: name, k: "set/number", q: quantity, s: section}. Without s, it's sorted by card type.
// A list's own sections are {name, target, out}; out means left out of the deck's numbers. Rebuilding the card data can change
// which printing represents a card, so the name is what identifies it and k only breaks ties.
const CardLists = (() => {
  const KEY = 'offline-card-lists';
  const HEADINGS = /^(deck|main ?deck|main|sideboard|commander|companion|maybeboard|tokens|about)\s*:?$/i;
  const MAIN = /^(deck|main ?deck|main|about)$/i;
  const ASIDE = /^(sideboard|maybeboard|considering|tokens)$/i; // not part of the deck proper, unless told otherwise
  const TYPES = [['Lands', /\bland\b/i], ['Creatures', /\bcreature\b/i], ['Planeswalkers', /\bplaneswalker\b/i], ['Battles', /\bbattle\b/i],
    ['Instants', /\binstant\b/i], ['Sorceries', /\bsorcery\b/i], ['Artifacts', /\bartifact\b/i], ['Enchantments', /\benchantment\b/i]];
  const TYPE_ORDER = ['Creatures', 'Planeswalkers', 'Battles', 'Instants', 'Sorceries', 'Artifacts', 'Enchantments', 'Lands', 'Other'];
  const typeSection = c => (TYPES.find(([, re]) => re.test(c.faces[0].t || '')) || ['Other'])[0];
  const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();
  const newSection = name => ASIDE.test(name) ? { name, out: true } : { name };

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
    // section: undefined for any, '' for sorted by type, or a name
    const entryOf = (list, c, section) => list.cards.find(e => cardOf(e) === c && (section === undefined || (e.s || '') === section));
    const entriesOf = (list, c) => list.cards.filter(e => cardOf(e) === c);
    const sectionNamed = (list, name) => (list.sections || []).find(s => sameName(s.name, name));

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
    api.replace = (list, name, { cards, sections }) => { list.name = name.trim() || list.name; list.cards = cards; list.sections = sections; save(); };
    api.quantity = (list, c, section) => entriesOf(list, c).reduce((n, e) => section === undefined || (e.s || '') === section ? n + e.q : n, 0);
    api.change = (list, c, by, section) => {
      const e = by < 0 && section === undefined ? entriesOf(list, c).at(-1) : entryOf(list, c, section), q = Math.max(0, (e?.q || 0) + by);
      if (!e) { if (q) list.cards.push({ n: c.n, k: c.s + '/' + c.N, q, ...(section && { s: section }) }); }
      else if (q) e.q = q;
      else list.cards.splice(list.cards.indexOf(e), 1);
      save();
    };
    // ---- sections ----
    api.sectionOf = (list, c) => entryOf(list, c)?.s || '';
    api.typeSection = typeSection;
    api.move = (list, c, from, to) => {
      const e = entryOf(list, c, from), there = entryOf(list, c, to);
      if (!e || e === there) return;
      if (there) { there.q += e.q; list.cards.splice(list.cards.indexOf(e), 1); }
      else if (to) e.s = to; else delete e.s;
      save();
    };
    api.addSection = (list, name) => {
      name = name.trim().replace(/[\[\]]/g, '');
      if (!name) return null;
      const old = sectionNamed(list, name);
      if (old) return old;
      const s = newSection(name);
      (list.sections ||= []).push(s); save();
      return s;
    };
    api.editSection = (list, section, { name, target, out }) => {
      name = name?.trim().replace(/[\[\]]/g, '');
      if (name && name !== section.name && (sectionNamed(list, name) || section) === section) {
        for (const e of list.cards) if (e.s === section.name) e.s = name;
        section.name = name;
      }
      if (target !== undefined) { if (target > 0) section.target = Math.floor(target); else delete section.target; }
      if (out !== undefined) { if (out) section.out = true; else delete section.out; }
      save();
    };
    api.removeSection = (list, section) => { // its cards go back to being sorted by type
      for (const e of [...list.cards]) if (e.s === section.name) api.move(list, cardOf(e), e.s, '');
      list.sections.splice(list.sections.indexOf(section), 1); save();
    };
    api.shiftSection = (list, section, by) => {
      const i = list.sections.indexOf(section), j = i + by;
      if (j < 0 || j >= list.sections.length) return;
      list.sections.splice(i, 1); list.sections.splice(j, 0, section); save();
    };
    // Own sections first, in order, then whatever is left by type, then set-aside sections. A section of your own that's
    // named after a type, like "Lands", takes in the cards of that type.
    api.grouped = list => {
      const own = (list.sections || []).map(section => ({ name: section.name, section, entries: [], count: 0 }));
      const types = new Map();
      for (const e of list.cards) {
        const card = cardOf(e);
        if (!card) continue;
        const name = e.s || typeSection(card);
        let g = own.find(o => sameName(o.name, name)) || types.get(name);
        if (!g) types.set(name, g = { name, section: null, entries: [], count: 0 });
        g.entries.push({ card, q: e.q, s: e.s || '' });
        g.count += e.q;
      }
      return [...own.filter(g => !g.section.out), ...TYPE_ORDER.filter(t => types.has(t)).map(t => types.get(t)), ...[...types.values()].filter(g => !TYPE_ORDER.includes(g.name)), ...own.filter(g => g.section.out)];
    };
    api.stats = list => {
      const out = { total: 0, aside: 0, lands: 0, value: 0, spells: 0, curve: Array(8).fill(0), pips: { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0 } };
      for (const g of api.grouped(list)) for (const { card, q } of g.entries) {
        if (g.section?.out) { out.aside += q; continue; }
        out.total += q;
        if (typeSection(card) === 'Lands') { out.lands += q; continue; }
        out.spells += q; out.value += card.v * q;
        out.curve[Math.min(7, Math.floor(card.v))] += q;
        for (const f of card.faces) for (const s of (f.m || '').match(/\{[^}]+\}/g) || []) for (const k of 'WUBRGC') if (s.slice(1, -1).split('/').includes(k)) out.pips[k] += q;
      }
      return out;
    };

    api.cards = list => [...new Set(list.cards.map(cardOf).filter(Boolean))];
    api.total = list => list.cards.reduce((n, e) => n + e.q, 0);
    api.containing = c => lists.filter(l => entryOf(l, c));

    // Cards that share a name (mostly tokens) also get "(SET) number", so the text says which.
    const lineOf = e => {
      const c = cardOf(e);
      return `${e.q} ${e.n}${c && find(e.n) !== c ? ` (${c.s.toUpperCase()}) ${c.N}` : ''}`;
    };
    // Sections are "## Name" lines, with "[37]" for a target and "[not counted]" when set aside.
    api.toText = list => [list.cards.filter(e => !e.s).map(lineOf).join('\n'), ...(list.sections || []).map(s => {
      const notes = [s.target, s.out ? 'not counted' : ASIDE.test(s.name) && 'counted'].filter(Boolean).join(', ');
      return [`## ${s.name}${notes ? ` [${notes}]` : ''}`, ...list.cards.filter(e => e.s === s.name).map(lineOf)].join('\n');
    })].filter(Boolean).join('\n\n');
    // Accepts "Name", "4 Name", "4x Name", and deck exports like "4 Name (SET) 123 *F*".
    api.fromText = (text, list) => {
      const cards = [], unknown = [], sections = [], seen = new Map();
      let s = ''; // the section being read
      const enter = name => {
        let found = sections.find(o => sameName(o.name, name));
        if (!found) sections.push(found = newSection(name));
        s = found.name;
        return found;
      };
      const current = new Map((list?.cards || []).map(e => [foldName(e.n), e]));
      for (const raw of text.split('\n')) {
        let line = raw.trim(), home = null;
        const head = line.match(/^##\s*([^\[\]]+?)\s*(?:\[([^\]]*)\])?$/);
        if (head) {
          const section = enter(head[1]), notes = head[2] || '';
          if (/\d/.test(notes)) section.target = parseInt(notes.match(/\d+/)[0], 10);
          if (/not counted/i.test(notes)) section.out = true; else if (/counted/i.test(notes)) delete section.out;
          continue;
        }
        if (!line || /^(#|\/\/)/.test(line)) continue;
        if (HEADINGS.test(line)) {
          const name = line.replace(/\s*:$/, '');
          if (MAIN.test(name)) s = ''; else enter(name[0].toUpperCase() + name.slice(1).toLowerCase());
          continue;
        }
        if (/^SB:\s*/i.test(line)) { const before = s; enter('Sideboard'); home = s; s = before; line = line.replace(/^SB:\s*/i, ''); }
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
          const exact = m[2].match(/^(.+?)\s+\(([a-z0-9]+)\)\s+(\S+)/i);
          const c = exact && byKey.get(exact[2].toLowerCase() + '/' + exact[3]);
          if (c && foldName(c.n) === foldName(exact[1])) hit = { n: c.n, k: c.s + '/' + c.N };
          hit ||= match(m[2]) || match(m[2].replace(/\s+[([][a-z0-9]{2,6}[)\]].*$/i, '')) || match(m[2].replace(/\s+\*.*$/, ''));
        }
        if (!hit) { unknown.push(line); continue; }
        if (!q) continue;
        const where = home ?? s, id = hit.n + '|' + hit.k + '|' + where;
        if (seen.has(id)) seen.get(id).q += q;
        else { const e = { ...hit, q, ...(where && { s: where }) }; seen.set(id, e); cards.push(e); }
      }
      return { cards, unknown, sections };
    };

    // A file holds any number of lists, each under a "# List: name" line. Without one of
    // those it's read as a single decklist, named after the file.
    const MARK = '# List: ';
    api.exportAll = () => lists.map(l => MARK + l.name + '\n' + api.toText(l)).join('\n\n') + '\n';
    api.exportOne = (name, text) => MARK + name + '\n' + text.trim() + '\n';
    api.importText = (text, fallback) => { // only ever adds lists; never changes existing ones
      const report = { added: [], same: [], empty: false, unknown: [] };
      const sections = [];
      let section = { name: fallback, body: [], marked: false };
      for (const line of text.replace(/^\uFEFF/, '').split(/\r\n?|\n/)) {
        if (line.startsWith(MARK.trim())) {
          sections.push(section);
          section = { name: line.slice(MARK.trim().length).trim(), body: [], marked: true };
        } else section.body.push(line);
      }
      sections.push(section);
      for (const { name, body, marked } of sections) {
        const { cards, unknown, sections: own } = api.fromText(body.join('\n'));
        report.unknown.push(...unknown);
        if (!cards.length && !marked) continue;
        const base = name.trim() || 'Untitled list';
        const same = l => JSON.stringify(l.sections || []) === JSON.stringify(own) && l.cards.length === cards.length && cards.every((e, i) => l.cards[i].q === e.q && (l.cards[i].s || '') === (e.s || '') && cardOf(l.cards[i]) === cardOf(e));
        const taken = new Set(lists.map(l => l.name));
        if (lists.some(l => l.name === base && same(l))) { report.same.push(base); continue; }
        let free = base;
        for (let n = 2; taken.has(free); n++) free = `${base} (${n})`;
        Object.assign(api.add(free), { cards, sections: own });
        report.added.push(free);
      }
      save();
      report.empty = !report.added.length && !report.same.length;
      return report;
    };
    api.load();
    return api;
  }
  return { create, KEY };
})();
if (typeof module !== 'undefined') module.exports = CardLists;
