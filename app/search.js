// Scryfall-style query language, compiled to a predicate over the slim card records.
// Classic script (not a module) so the single-file build works from file://.
const CardSearch = (() => {
  const BITS = { w: 1, u: 2, b: 4, r: 8, g: 16 };
  const COLOR_NAMES = {
    white: 'w', blue: 'u', black: 'b', red: 'r', green: 'g', colorless: 'c', multicolor: 'm',
    azorius: 'wu', dimir: 'ub', rakdos: 'br', gruul: 'rg', selesnya: 'gw',
    orzhov: 'wb', izzet: 'ur', golgari: 'bg', boros: 'rw', simic: 'gu',
    bant: 'gwu', esper: 'wub', grixis: 'ubr', jund: 'brg', naya: 'rgw',
    abzan: 'wbg', jeskai: 'urw', sultai: 'bgu', mardu: 'rwb', temur: 'gur',
    silverquill: 'wb', prismari: 'ur', witherbloom: 'bg', lorehold: 'rw', quandrix: 'gu',
    chaos: 'ubrg', aggression: 'wbrg', altruism: 'wurg', growth: 'wubg', artifice: 'wubr',
    fivecolor: 'wubrg',
  };
  const RARITY = { c: 0, u: 1, r: 2, s: 3, m: 4 };
  const RARITY_NAMES = { common: 0, uncommon: 1, rare: 2, special: 3, mythic: 4, c: 0, u: 1, r: 2, s: 3, m: 4 };
  const ALIAS = {
    c: 'color', color: 'color', colors: 'color',
    id: 'identity', ci: 'identity', identity: 'identity', commander: 'identity',
    t: 'type', type: 'type', o: 'oracle', oracle: 'oracle', fo: 'full', fulloracle: 'full',
    name: 'name', kw: 'keyword', keyword: 'keyword', m: 'mana', mana: 'mana',
    mv: 'mv', cmc: 'mv', manavalue: 'mv', pow: 'pow', power: 'pow', tou: 'tou', toughness: 'tou',
    pt: 'pt', powtou: 'pt', loy: 'loy', loyalty: 'loy', def: 'def', defense: 'def',
    r: 'rarity', rarity: 'rarity', s: 'set', e: 'set', set: 'set', edition: 'set',
    cn: 'number', number: 'number', f: 'format', format: 'format', legal: 'format',
    banned: 'banned', restricted: 'restricted', is: 'is', not: 'not', produces: 'produces',
    year: 'year', date: 'date', layout: 'layout', order: 'order', sort: 'order',
    dir: 'direction', direction: 'direction', include: 'include',
    otag: 'tag', oracletag: 'tag', function: 'tag', similar: 'similar', like: 'similar', theme: 'theme',
  };

  const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/[\u2018\u2019]/g, "'");
  const foldName = s => fold(s).replace(/['",.!?:]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const mask = s => { let m = 0; for (const ch of s.toLowerCase()) m |= BITS[ch] || 0; return m; };
  const count = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };
  const stat = s => { // "*" counts as 0 and "1+*" as 1, as on Scryfall
    if (s === undefined) return undefined;
    const n = parseFloat(s.replace('½', '.5').replace(/^[^\d.+-]+/, ''));
    return Number.isNaN(n) ? 0 : n;
  };

  // Mana costs become {generic, symbol: count}.
  function parseMana(text) {
    const out = { generic: 0 };
    const rest = text.toUpperCase().replace(/\{([^}]+)\}/g, (_, s) => { add(s); return ' '; });
    for (const s of rest.match(/\d+|[A-Z]/g) || []) add(s);
    function add(s) {
      if (/^\d+$/.test(s)) out.generic += +s;
      else { const key = s.split('/').sort().join('/'); out[key] = (out[key] || 0) + 1; }
    }
    return out;
  }
  const covers = (a, b) => Object.keys(b).every(k => (a[k] || 0) >= b[k]);

  let commanderFormat = -1;

  // Add the derived fields searching needs. Called once per card at load.
  function prepare(data) {
    commanderFormat = data.formats.indexOf('commander');
    data.cards.forEach((c, index) => {
      const faces = c.f || [c];
      c.index = index;
      c.faces = faces;
      c.nameKey = foldName(c.n);
      c.typeKey = fold(c.t || faces.map(f => f.t || '').join(' // '));
      c.fullKey = fold(faces.map(f => f.o || '').join('\n'));
      c.textKey = c.fullKey.replace(/ ?\([^)]*\)/g, '');
      c.colorMasks = c.c !== undefined ? [mask(c.c)] : faces.map(f => mask(f.c || ''));
      c.idMask = mask(c.i);
    });
    return data;
  }

  const THIS = /\bthis (creature|land|artifact|enchantment|aura|equipment|vehicle|saga|card|spell|permanent|token|planeswalker|class|case|siege|spacecraft|battle|fortification)\b/g;
  const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function selfText(c, key) { // rules text with the card's own name as "~"
    const cache = key + 'Self';
    if (c[cache] === undefined) {
      const names = c.faces.flatMap(f => { const n = fold(f.n); return [n, n.split(',')[0]]; })
        .filter(n => c[key].includes(n)).sort((a, b) => b.length - a.length).map(escape);
      const text = names.length ? c[key].replace(new RegExp('(?<!\\w)(' + names.join('|') + ')(?!\\w)', 'g'), '~') : c[key];
      c[cache] = text.replace(THIS, '~');
    }
    return c[cache];
  }

  const compare = {
    ':': (a, b) => a === b, '=': (a, b) => a === b, '!=': (a, b) => a !== b,
    '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b,
  };
  const colorCompare = {
    '=': (a, b) => a === b, '!=': (a, b) => a !== b,
    '>=': (a, b) => (a & b) === b, '<=': (a, b) => (a & ~b) === 0,
    '>': (a, b) => (a & b) === b && a !== b, '<': (a, b) => (a & ~b) === 0 && a !== b,
  };

  const front = c => fold(c.faces[0].t || '');
  const has = word => c => c.typeKey.includes(word);
  const layout = (...names) => c => names.includes(c.L);
  const IS = {
    commander: c => {
      const t = front(c), f = c.faces[0];
      if (c.l[commanderFormat] === 'b') return false;
      return t.includes('background') || (t.includes('legendary') && (t.includes('creature') || (/vehicle|spacecraft/.test(t) && f.p !== undefined)))
        || c.fullKey.includes('can be your commander');
    },
    permanent: c => /artifact|battle|creature|enchantment|land|planeswalker/.test(c.typeKey),
    spell: c => !/^(basic |legendary |snow )*land/.test(front(c)) && !c.x,
    historic: c => /legendary|artifact|saga/.test(c.typeKey),
    party: c => /cleric|rogue|warrior|wizard/.test(c.typeKey),
    vanilla: c => c.faces.some(f => /creature/i.test(f.t) && !(f.o || '').replace(/\([^)]*\)/g, '').trim()),
    dfc: layout('transform', 'modal_dfc', 'meld', 'double_faced_token'),
    transform: layout('transform'), mdfc: layout('modal_dfc'), meld: layout('meld'),
    split: layout('split'), flip: layout('flip'), adventure: layout('adventure'),
    saga: has('saga'), leveler: layout('leveler'), token: layout('token', 'double_faced_token'),
    hybrid: c => c.faces.some(f => /\{[^}]+\/[^P}]/.test(f.m || '')),
    phyrexian: c => c.faces.some(f => /\/P\}/.test((f.m || '') + (f.o || ''))),
    reserved: c => !!c.R, gamechanger: c => !!c.g, digital: c => !!c.D, funny: c => !!c.u, extra: c => !!c.x,
  };

  class Ignored extends Error {}

  function textMatcher(value, regex, get) {
    if (regex) {
      let re;
      try { re = new RegExp(value, 'imu'); } catch {
        try { re = new RegExp(value, 'im'); } catch { throw new Ignored(`/${value}/ isn’t a valid regular expression`); }
      }
      return c => re.test(get(c));
    }
    const needle = fold(value);
    return c => get(c).includes(needle);
  }

  function colorMatcher(op, value, identity) {
    const masks = c => identity ? [c.idMask] : c.colorMasks;
    const v = value.toLowerCase();
    if (/^\d$/.test(v)) { const f = compare[op]; return c => masks(c).some(m => f(count(m), +v)); }
    const letters = COLOR_NAMES[v.replace(/[-_ ]/g, '')] || v;
    if (!/^[wubrgcm]+$/.test(letters)) throw new Ignored(`“${value}” isn’t a color`);
    if (letters === 'm') return c => masks(c).some(m => count(m) > 1);
    const want = mask(letters);
    if (letters === 'c' && (op === ':' || op === '>=')) return c => masks(c).some(m => m === 0);
    const f = colorCompare[op === ':' ? (identity ? '<=' : '>=') : op];
    return c => masks(c).some(m => f(m, want));
  }

  function term(key, op, value, regex, ctx) {
    const field = ALIAS[key];
    if (!field) throw new Ignored(`“${key}${op}” isn’t a supported filter`);
    const v = value.toLowerCase();
    const cmp = compare[op];
    const need = (ok, what) => { if (!ok) throw new Ignored(`“${value}” isn’t ${what}`); };
    switch (field) {
      case 'name': return regex ? textMatcher(value, true, c => c.n) : nameTerm(value);
      case 'color': return colorMatcher(op, value, false);
      case 'identity': return colorMatcher(op, value, true);
      case 'type': return textMatcher(value, regex, c => c.typeKey);
      case 'oracle': case 'full': {
        const k = field === 'oracle' ? 'textKey' : 'fullKey';
        return textMatcher(value, regex, value.includes('~') ? c => selfText(c, k) : c => c[k]);
      }
      case 'keyword': return c => !!c.k && c.k.some(k => k.toLowerCase() === v);
      case 'mana': {
        const want = parseMana(value);
        const test = {
          ':': a => covers(a, want), '>=': a => covers(a, want), '<=': a => covers(want, a),
          '=': a => covers(a, want) && covers(want, a), '!=': a => !(covers(a, want) && covers(want, a)),
          '>': a => covers(a, want) && !covers(want, a), '<': a => covers(want, a) && !covers(a, want),
        }[op];
        return c => c.faces.some(f => f.m && test(f.mana || (f.mana = parseMana(f.m))));
      }
      case 'mv':
        if (v === 'even' || v === 'odd') return c => c.v % 2 === (v === 'odd' ? 1 : 0);
        need(v !== '' && !isNaN(v), 'a number');
        return c => cmp(c.v, +v);
      case 'pow': case 'tou': case 'loy': case 'def': {
        const P = { pow: 'p', tou: 'q', loy: 'y', def: 'd' };
        const k = P[field], other = P[ALIAS[v]];
        need(other || !isNaN(v), 'a number');
        return c => c.faces.some(f =>
          f[k] !== undefined && (!other || f[other] !== undefined) && cmp(stat(f[k]), other ? stat(f[other]) : +v));
      }
      case 'pt':
        need(!isNaN(v), 'a number');
        return c => c.faces.some(f => f.p !== undefined && cmp(stat(f.p) + stat(f.q), +v));
      case 'rarity':
        need(v in RARITY_NAMES, 'a rarity');
        return c => cmp(RARITY[c.r], RARITY_NAMES[v]);
      case 'set': {
        const sets = ctx.data.sets;
        const code = v in sets ? v : Object.keys(sets).find(s => fold(sets[s]) === fold(value));
        need(code, 'a set in this data');
        return c => c.s === code;
      }
      case 'number': return isNaN(v) ? c => c.N.toLowerCase() === v : c => cmp(parseInt(c.N, 10), +v);
      case 'format': case 'banned': case 'restricted': {
        const name = { edh: 'commander', cedh: 'commander', pdh: 'paupercommander' }[v] || v;
        const i = ctx.data.formats.indexOf(name);
        need(i >= 0, 'a format');
        if (field === 'format') return c => c.l[i] === 'l' || c.l[i] === 'r';
        return c => c.l[i] === field[0];
      }
      case 'is': case 'not':
        need(Object.hasOwn(IS, v), 'a supported “is:” filter');
        return field === 'is' ? IS[v] : c => !IS[v](c);
      case 'produces': {
        const want = [...(COLOR_NAMES[v] || v)].map(s => s.toUpperCase());
        return c => !!c.P && want.every(s => c.P.includes(s));
      }
      case 'layout': return c => c.L === v;
      case 'year': need(/^\d{4}$/.test(v), 'a year'); return c => cmp(+c.a.slice(0, 4), +v);
      case 'date': need(/^\d{4}-\d\d-\d\d$/.test(v), 'a YYYY-MM-DD date'); return c => cmp(c.a, v);
      case 'tag': {
        const t = ctx.data.tagger?.find(value);
        if (!t) {
          const near = (ctx.data.tagger?.suggest(value) || []).map(s => s.slug).join(', ');
          throw new Ignored(`“${value}” isn’t a Tagger tag${near ? ` (try ${near})` : ''}`);
        }
        const members = ctx.data.tagger.members(t);
        return c => members.has(c.index);
      }
      case 'theme': {
        const themes = ctx.data.themer, t = themes?.find(value);
        need(t, 'a theme (the Themes page lists them)');
        ctx.theme = t;
        return c => themes.fits(t, c);
      }
      case 'similar': {
        const want = foldName(value);
        const card = ctx.data.cards.find(c => c.nameKey === want && !c.x) || ctx.data.cards.find(c => c.faces.some(f => foldName(f.n) === want));
        need(card && ctx.data.tagger, 'a card name');
        const scores = ctx.data.tagger.similar(card);
        ctx.similarTo = card; ctx.scores = scores;
        return c => scores.has(c);
      }
      case 'order': need(Object.hasOwn(SORTS, v), 'a sort order'); ctx.order = v; ctx.ordered = true; return null;
      case 'direction': need(/^(asc|desc)$/.test(v), '“asc” or “desc”'); ctx.direction = v; return null;
      case 'include': need(v === 'extras', '“extras”'); ctx.extras = true; return null;
    }
  }

  function nameTerm(text) {
    const needle = foldName(text);
    return needle ? c => c.nameKey.includes(needle) : null;
  }

  // Recursive descent: or-list of and-lists. A null predicate means "no constraint".
  function parse(query, ctx) {
    let pos = 0;
    const ws = () => { while (/\s/.test(query[pos] || '')) pos++; };
    const word = w => {
      const m = query.slice(pos).match(/^[a-z]+(?=[\s()]|$)/i);
      return !!m && m[0].toLowerCase() === w;
    };
    function delimited(end) { // pos is on the opening delimiter
      let out = ''; pos++;
      while (pos < query.length && query[pos] !== end) {
        if (query[pos] === '\\' && query[pos + 1] === end) pos++;
        else if (query[pos] === '\\' && end === '/') out += query[pos++];
        out += query[pos++] ?? '';
      }
      pos++;
      return out;
    }
    const bare = () => { const m = query.slice(pos).match(/^[^\s()]*/)[0]; pos += m.length; return m; };

    function any() {
      const parts = [all()];
      for (ws(); word('or'); ws()) { pos += 2; parts.push(all()); }
      const fs = parts.filter(Boolean);
      return fs.length < 2 ? fs[0] || null : c => fs.some(f => f(c));
    }
    function all() {
      const fs = [];
      for (ws(); pos < query.length && query[pos] !== ')' && !word('or'); ws()) {
        if (word('and')) { pos += 3; continue; }
        const f = unary();
        if (f) fs.push(f);
      }
      return fs.length < 2 ? fs[0] || null : c => fs.every(f => f(c));
    }
    function unary() {
      if (query[pos] === '-' && /[^\s]/.test(query[pos + 1] || '')) {
        pos++;
        const f = unary();
        return f && (c => !f(c));
      }
      if (query[pos] === '(') {
        pos++;
        const f = any();
        if (query[pos] === ')') pos++;
        return f;
      }
      if (query[pos] === ')') return null;
      if (query[pos] === '"') return nameTerm(delimited('"'));
      if (query[pos] === '!' && query.length > pos + 1) {
        pos++;
        const want = foldName(query[pos] === '"' ? delimited('"') : bare());
        return c => c.nameKey === want || c.faces.some(f => foldName(f.n) === want);
      }
      const m = query.slice(pos).match(/^([a-z]+)(>=|<=|!=|[:=<>])/i);
      if (!m) return nameTerm(bare());
      pos += m[0].length;
      const q = query[pos];
      const regex = q === '/';
      const value = q === '"' || regex ? delimited(q) : bare();
      if (!value) return null; // still being typed
      try { return term(m[1].toLowerCase(), m[2], value, regex, ctx); } catch (e) {
        if (!(e instanceof Ignored)) throw e;
        ctx.warnings.push(e.message);
        return null;
      }
    }

    const fs = [];
    while (pos < query.length) { // a stray ")" ends any() early; carry on after it
      const f = any();
      if (f) fs.push(f);
      if (query[pos] === ')') pos++;
    }
    return c => fs.every(f => f(c));
  }

  const colorRank = c => { const m = c.colorMasks[0]; return m ? count(m) * 32 + m : 999; };
  const topStat = k => c => { const f = c[k] !== undefined ? c : c.faces.find(f => f[k] !== undefined); return f && stat(f[k]); };
  // [value, default direction]; cards without a value always go last.
  const SORTS = {
    name: [c => c.index, 1], mv: [c => c.v, 1], cmc: [c => c.v, 1], released: [c => c.a, -1],
    color: [colorRank, 1], rarity: [c => RARITY[c.r], -1], power: [topStat('p'), -1],
    toughness: [topStat('q'), -1], edhrec: [c => c.e, 1],
  };

  // `within` limits the search to an array of cards, whose order is the "list" sort.
  // `filters` is a second query, ANDed on: it comes from the on-screen controls.
  function search(data, query, { filters = '', order = 'name', direction = '', extras = false, within = null } = {}) {
    const ctx = { data, warnings: [], order, direction, extras };
    const f = parse(filters, ctx), q = parse(query, ctx);
    const cards = (within || data.cards).filter(c => (within || ctx.extras || !c.x) && f(c) && q(c));
    if (ctx.scores && ctx.order === 'name' && !ctx.ordered) { // closest first, unless asked otherwise
      const score = c => ctx.scores.get(c) || 0;
      cards.sort((a, b) => score(b) - score(a) || a.index - b.index);
      return { cards, warnings: ctx.warnings, similarTo: ctx.similarTo };
    }
    if (ctx.theme && ctx.order === 'name' && !ctx.ordered) { // best fits first
      const score = new Map(cards.map(c => [c, data.themer.score(ctx.theme, c)]));
      cards.sort((a, b) => score.get(b) - score.get(a) || a.index - b.index);
      return { cards, warnings: ctx.warnings, theme: ctx.theme };
    }
    if (ctx.order === 'list') {
      if (within) return { cards: ctx.direction === 'desc' ? cards.reverse() : cards, warnings: ctx.warnings };
      ctx.order = 'name';
    }
    const [get, natural] = SORTS[ctx.order];
    const sign = ctx.direction ? (ctx.direction === 'asc' ? 1 : -1) : natural;
    cards.sort((a, b) => {
      const x = get(a), y = get(b);
      if (x === y) return a.index - b.index;
      if (x === undefined) return 1;
      if (y === undefined) return -1;
      return x < y ? -sign : sign;
    });
    return { cards, warnings: ctx.warnings };
  }

  const matcher = (data, query) => parse(query, { data, warnings: [] });

  return { prepare, search, matcher, foldName };
})();
if (typeof module !== 'undefined') module.exports = CardSearch;
