(() => {
  const $ = id => document.getElementById(id);
  const PAGE = 60;
  const FIELDS = ['q', 'type', 'rarity', 'mv', 'format', 'order', 'direction', 'cmode', 'view'];
  const DEFAULTS = { order: 'name', cmode: 'c>=', view: 'cards' };
  const FORMAT_NAMES = { standardbrawl: 'Standard Brawl', competitivebrawl: 'Competitive Brawl', paupercommander: 'Pauper Commander', predh: 'PreDH', duel: 'Duel Commander', oldschool: 'Old School', tlr: 'TLR', penny: 'Penny Dreadful' };
  const RARITY = { c: 'Common', u: 'Uncommon', r: 'Rare', m: 'Mythic', s: 'Special' };
  const COLORS = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green', C: 'Colorless' };
  const LEGAL = { l: 'Legal', n: 'Not legal', b: 'Banned', r: 'Restricted' };
  const SYNTAX = [
    ['lightning bolt', 'Words in the name'], ['!"Fire // Ice"', 'Exact name'],
    ['c:ur', 'Blue and red, maybe more'], ['c=ur', 'Exactly blue and red'], ['id:esper', 'Fits an Esper commander deck'],
    ['t:elf t:legendary', 'Types and subtypes'], ['o:"draw a card"', 'Rules text, without reminder text'],
    ['o:"when ~ dies"', '~ stands for the card itself'], ['o:/^{T}: Add/', 'Regular expression'],
    ['kw:flying', 'Keyword ability'], ['mv<=2', 'Mana value'], ['m:{G}{G}', 'Mana cost contains'],
    ['pow>=5 tou<pow', 'Power, toughness (also loy, def, pt)'], ['f:modern', 'Legal in a format (also banned:, restricted:)'],
    ['r>=rare', 'Rarity of the listed printing'], ['s:neo', 'Set of the listed printing'],
    ['year>=2024', 'Year of the listed printing'], ['produces:g', 'Makes green mana'],
    ['is:commander', 'Also permanent, spell, vanilla, historic, dfc, mdfc, split, reserved, gamechanger, funny, digital'],
    ['theme:tokens c:u t:artifact', 'Cards that fit a theme, best fits first'], ['otag:removal', 'Tagger tag: what a card does'], ['similar:"Rhystic Study" f:commander', 'Cards that do similar things, closest first'],
    ['t:dragon order:mv', 'Sort from the search box'], ['t:treasure include:extras', 'Include tokens, emblems, planes'],
  ];

  let data, results = [], items = [], shown = 0, // items: what the list shows: {c, s} for a card, {group} for a section heading
    current = null, pushed = false, closing = false, timer;
  let page = null; // null: search results, 'all': every theme, or one theme's slug
  let lists, active = null, browsing = false, waiting = null; // waiting: card to add once a list is picked
  const byKey = new Map();
  const keyOf = c => c.s + '/' + c.N;
  const formatName = f => FORMAT_NAMES[f] || f[0].toUpperCase() + f.slice(1);

  function el(tag, props = {}, ...kids) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...kids.filter(k => k !== null && k !== undefined));
    return node;
  }

  // Mana as plain letters, the way printed spoilers write it: 2UR, (W/U), T: Add G.
  const letters = text => (text || '').replace(/\{([^}]+)\}/g, (_, s) => s.includes('/') ? `(${s})` : s);
  const cost = text => el('span', { className: 'cost', textContent: letters(text) });
  const symbols = text => text.split(/((?:\{[^}]+\})+)/).filter(Boolean)
    .map(t => t[0] === '{' ? el('span', { className: 'sym', textContent: letters(t) }) : t);
  const statOf = f => f.p !== undefined ? `${f.p}/${f.q}` : f.y !== undefined ? `Loyalty ${f.y}` : f.d !== undefined ? `Defense ${f.d}` : '';

  function row(c, s) {
    const a = el('a', { href: '#' + stateParams(keyOf(c)) },
      el('span', { className: 'title' }, el('b', { textContent: c.n }), cost(c.faces.map(f => f.m).filter(Boolean).join(' // '))),
      el('span', { className: 'dim', textContent: c.t || c.faces.map(f => f.t).filter(Boolean).join(' // ') }),
      el('span', { className: 'dim pt', textContent: statOf(c.faces[0]).replace(/^(Loyalty|Defense) /, '') }));
    return item(c, a, s);
  }
  function tile(c, s) {
    const [first, ...others] = sides(c);
    return item(c, el('a', { href: '#' + stateParams(keyOf(c)) }, frame(c, first),
      others.length ? el('span', { className: 'dim back', textContent: 'Back: ' + others[0][0].n }) : null), s);
  }
  function item(c, a, s) {
    a.dataset.key = keyOf(c);
    if (c === current) a.setAttribute('aria-current', 'true');
    return el('li', {}, a, stepper(c, s), s === undefined ? null : sectionPicker(c, s));
  }
  function more() {
    if (shown >= items.length) return;
    const draw = $('view').value === 'cards' ? tile : row;
    $('list').append(...items.slice(shown, shown += PAGE).map(i => i.group ? heading(i.group) : draw(i.c, i.s)));
  }

  function rules(text) {
    const box = el('div', { className: 'rules' });
    for (const line of text.split('\n')) {
      box.append(el('p', {}, ...line.split(/(\([^)]*\))/).filter(Boolean)
        .flatMap(t => t[0] === '(' ? [el('i', {}, ...symbols(t))] : symbols(t))));
    }
    return box;
  }

  // Real two-sided cards get a frame per side; split, adventure, flip and so on share one.
  const TWO_SIDED = ['transform', 'modal_dfc', 'double_faced_token'];
  const sides = c => TWO_SIDED.includes(c.L) ? c.faces.map(f => [f]) : [c.faces];

  function tint(c, f) {
    const colors = f.c ?? c.c ?? '';
    const type = f.t || '';
    if (colors.length > 1) return 'gold';
    if (colors) return colors;
    return /Land/.test(type) ? 'land' : /Artifact/.test(type) ? 'artifact' : 'colorless';
  }
  const half = f => [
    el('div', { className: 'bar name' }, el('b', { textContent: f.n }), cost(f.m)),
    el('div', { className: 'bar type', textContent: f.t || '' }),
    rules(f.o || ''),
  ];
  function frame(c, [main, ...rest]) {
    const [name, type, text] = half(main);
    type.append(el('span', { className: 'rarity', textContent: RARITY[c.r][0], title: RARITY[c.r] }));
    for (const f of rest) text.append(el('div', { className: 'inset' }, ...half(f), statOf(f) ? el('div', { className: 'inset-stat', textContent: statOf(f) }) : null));
    const stat = main.p !== undefined ? `${main.p}/${main.q}` : main.y ?? main.d;
    return el('div', { className: 'frame ' + tint(c, main) }, name, el('div', { className: 'art' }), type, text,
      el('div', { className: 'foot' }, el('span', { textContent: `${c.s.toUpperCase()} ${c.N}` }),
        stat !== undefined ? el('span', { className: 'box', textContent: stat, title: statOf(main) }) : null));
  }

  // ---- lists ----
  // "− 2 +" for a card in the active list; empty when no list is active.
  // With s, it changes only the copies in that section.
  function stepper(c, s) {
    const box = el('div', { className: 'qty' });
    box.dataset.card = keyOf(c);
    if (s !== undefined) box.dataset.section = s;
    fillStepper(box);
    return box;
  }
  function fillStepper(box) {
    const c = byKey.get(box.dataset.card), q = active ? lists.quantity(active, c, box.dataset.section) : 0;
    const button = (by, text, label) => {
      const b = el('button', { type: 'button', textContent: text, onclick: () => step(c, by, box) });
      b.setAttribute('aria-label', label); b.dataset.by = by;
      return b;
    };
    box.classList.toggle('in', q > 0);
    box.replaceChildren(...!active ? [] : !q ? [button(1, '+ Add', `Add ${c.n} to ${active.name}`)]
      : [button(-1, '−', `Remove one ${c.n}`), el('span', { textContent: q }), button(1, '+', `Add another ${c.n}`)]);
  }
  function step(c, by, box) {
    lists.change(active, c, by, box.dataset.section);
    renderLists();
    (box.querySelector(`[data-by="${by}"]`) || box.querySelector('button')).focus();
  }
  // Redraw everything list-related in place. Cards just removed stay visible so a slip can be undone.
  function renderLists() {
    $('listbar').hidden = !active;
    if (active) {
      const { total, aside } = lists.stats(active), unique = lists.cards(active).length;
      $('list-name').textContent = active.name;
      $('list-count').textContent = `${total} card${total === 1 ? '' : 's'}${aside ? ` + ${aside} aside` : ''}${total + aside !== unique ? `, ${unique} different` : ''}${lists.saved ? '' : ' (this browser won’t save it: copy it out before closing)'}`;
      $('scope-all').setAttribute('aria-pressed', !browsing);
      $('scope-list').setAttribute('aria-pressed', browsing);
    }
    for (const box of document.querySelectorAll('.qty')) fillStepper(box);
    renderDeck();
    const where = $('in-lists');
    if (where && current) {
      const names = lists.containing(current).map(l => l.name);
      where.textContent = names.length ? 'In: ' + names.join(', ') : '';
    }
  }
  // ---- sections ----
  const tally = g => g.section?.target ? `${g.count} of ${g.section.target}` : String(g.count);
  function heading(group) {
    const li = el('li', { className: 'head' }, el('h3', { textContent: group.name }), el('span', { className: 'dim', textContent: tally(group) }));
    li.dataset.group = group.name;
    return li;
  }
  // Numbers for the whole deck, above its cards. Filters change what's listed, not these.
  function renderDeck() {
    const box = $('deck');
    box.hidden = !browsing || !active.cards.length;
    if (box.hidden) return;
    const groups = lists.grouped(active), s = lists.stats(active), most = Math.max(1, ...s.curve);
    for (const li of $('list').querySelectorAll('.head')) {
      const g = groups.find(g => g.name === li.dataset.group);
      li.lastChild.textContent = g ? tally(g) : '0';
    }
    const figure = (value, label) => el('div', {}, el('b', { textContent: value }), el('span', { className: 'dim', textContent: label }));
    const bars = s.curve.map((n, i) => {
      const label = i === 7 ? '7+' : String(i);
      const bar = el('i'); bar.style.height = `${n / most * 100}%`;
      const col = el('div', { className: 'col', title: `Mana value ${label}: ${n} card${n === 1 ? '' : 's'}` }, el('span', { className: 'plot' }, n ? el('span', { textContent: n }) : null, bar), el('span', { className: 'dim', textContent: label }));
      return col;
    });
    const curve = el('div', { className: 'curve' }, ...bars);
    curve.setAttribute('role', 'img');
    curve.setAttribute('aria-label', 'Mana curve: ' + s.curve.map((n, i) => `${n} at ${i === 7 ? '7 or more' : i}`).join(', '));
    const pips = Object.entries(s.pips).filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join('  ');
    box.replaceChildren(
      el('div', { className: 'figures' }, figure(s.total, 'cards'), figure(s.lands, 'lands'), figure(s.spells ? (s.value / s.spells).toFixed(2) : '–', 'average mana value'),
        s.aside ? figure(s.aside, 'not counted') : null, pips ? figure(pips, 'mana symbols in costs') : null),
      el('figure', {}, el('figcaption', { className: 'dim', textContent: 'Cards by mana value, without lands' }), curve),
      el('div', { className: 'tags' }, ...groups.map(g => el('button', { type: 'button', textContent: `${g.name} ${tally(g)}`, className: g.section?.target && g.count < g.section.target ? 'short' : '', onclick: () => jumpTo(g.name) }))));
  }
  function jumpTo(name) {
    if (!items.some(i => i.group?.name === name)) return;
    const find = () => $('list').querySelector(`.head[data-group="${CSS.escape(name)}"]`);
    while (!find() && shown < items.length) more();
    find()?.scrollIntoView({ block: 'start' });
  }
  function sectionPicker(c, s) {
    const pick = el('select', { className: 'pick' }, el('option', { value: '', textContent: `By type: ${lists.typeSection(c)}` }),
      ...(active.sections || []).map(o => el('option', { value: 'in:' + o.name, textContent: o.name })), el('option', { value: 'new', textContent: 'New section…' }));
    pick.value = s ? 'in:' + s : '';
    pick.setAttribute('aria-label', `Section for ${c.n}`);
    pick.onchange = () => {
      if (pick.value === 'new') { pick.value = s ? 'in:' + s : ''; openSections({ c, s }); return; }
      lists.move(active, c, s, pick.value.replace(/^in:/, ''));
      redraw();
    };
    return pick;
  }
  function redraw() { // after cards changed section: same place, new arrangement
    const top = $('results').scrollTop, had = shown;
    run();
    while (shown < had && shown < items.length) more();
    $('results').scrollTop = top;
    renderCard(true);
  }
  let moving = null; // the card to put in the section about to be made
  function openSections(card = null) {
    moving = card;
    fillSections();
    $('section-new-name').value = '';
    $('sections').showModal();
    if (card) $('section-new-name').focus();
  }
  function fillSections() {
    $('sections-hint').textContent = moving ? `Name a section for ${moving.c.n}.`
      : 'Cards are sorted by type unless you put them in a section of your own. Name one after a type, like Lands, to give that type a target.';
    const own = active.sections || [];
    $('sections-own').replaceChildren(...own.map((s, i) => {
      const act = change => () => { change(); fillSections(); redraw(); };
      const button = (text, label, change, disabled) => { const b = el('button', { type: 'button', textContent: text, disabled, onclick: act(change) }); b.setAttribute('aria-label', `${label} ${s.name}`); return b; };
      const name = el('input', { value: s.name, maxLength: 40, autocomplete: 'off' }); name.setAttribute('aria-label', 'Section name');
      name.onchange = act(() => lists.editSection(active, s, { name: name.value }));
      const target = el('input', { type: 'number', min: 0, max: 999, value: s.target || '', placeholder: '–', inputMode: 'numeric' });
      target.onchange = act(() => lists.editSection(active, s, { target: +target.value }));
      const counts = el('input', { type: 'checkbox', checked: !s.out });
      counts.onchange = act(() => lists.editSection(active, s, { out: !counts.checked }));
      return el('li', {}, name, button('↑', 'Move up', () => lists.shiftSection(active, s, -1), i === 0), button('↓', 'Move down', () => lists.shiftSection(active, s, 1), i === own.length - 1),
        button('Remove', 'Remove', () => lists.removeSection(active, s)),
        el('label', { className: 'check' }, 'Target', target), el('label', { className: 'check' }, counts, 'Counts toward the deck'));
    }));
  }
  function useList(list, browse) {
    active = list;
    browsing = !!list && browse;
    if (list && waiting) lists.change(list, waiting, 1);
    waiting = null;
    try { localStorage.setItem('offline-card-active-list', list ? list.id : ''); } catch { /* not essential */ }
    run(); saveState(); renderCard();
  }
  function openLists(card = null) {
    waiting = card;
    $('lists-message').replaceChildren();
    $('list-new-name').value = '';
    fillLists();
    $('lists').showModal();
  }
  function fillLists() {
    const all = lists.all(), card = waiting;
    $('lists-export').hidden = !all.length;
    $('lists-hint').textContent = card ? `Choose a list to add ${card.n} to, or make a new one.`
      : all.length ? 'Open a list to browse it or add cards.' : 'Make a list, then add cards to it from any search.';
    $('lists-all').replaceChildren(...all.map(l => el('li', {}, el('button', {
      type: 'button', onclick: () => { const adding = !!waiting; useList(l, !adding && l.cards.length > 0); $('lists').close(); },
    }, el('b', { textContent: l.name }), el('span', { className: 'dim', textContent: `${lists.total(l)} card${lists.total(l) === 1 ? '' : 's'}` })))));
  }
  function openEditor() {
    $('edit-name').value = active.name;
    $('edit-text').value = lists.toText(active);
    resetEditor();
    $('editor').showModal();
  }
  function resetEditor() {
    $('edit-message').replaceChildren();
    $('edit-save').textContent = 'Save';
    $('edit-delete').textContent = 'Delete list';
  }
  // Phones get the share sheet, which is how an installed app saves to Files; elsewhere, a download.
  async function exportFile(name, text, say) {
    const file = new File([text], name.replace(/[\\/:*?"<>|\n]+/g, ' ').trim() + '.txt', { type: 'text/plain' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = el('a', { href: URL.createObjectURL(file), download: file.name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    say(`Exported ${file.name}.`);
  }
  async function importFiles(files) {
    const notes = [], unknown = [];
    for (const file of files) {
      let r;
      try { r = lists.importText(await file.text(), file.name.replace(/\.[^.]+$/, '')); } catch { notes.push(`Couldn’t read ${file.name}.`); continue; }
      if (r.added.length) notes.push(`Imported ${r.added.join(', ')}.`);
      if (r.same.length) notes.push(`Already here, so left alone: ${r.same.join(', ')}.`);
      if (r.empty) notes.push(`No cards found in ${file.name}.`);
      else unknown.push(...r.unknown);
    }
    if (!lists.saved) notes.push('This browser won’t save lists, so they’ll be gone when you close it.');
    fillLists();
    renderLists();
    $('lists-message').replaceChildren(el('div', { textContent: notes.join(' ') }), unknown.length ? el('div', {},
      `${unknown.length} line${unknown.length === 1 ? ' didn’t' : 's didn’t'} match a card and ${unknown.length === 1 ? 'was' : 'were'} left out:`,
      el('ul', {}, ...unknown.slice(0, 20).map(u => el('li', { textContent: u })), unknown.length > 20 ? el('li', { textContent: `and ${unknown.length - 20} more` }) : null)) : '');
  }
  function saveEditor() {
    const { cards, unknown, sections } = lists.fromText($('edit-text').value, active);
    if (unknown.length && $('edit-save').textContent === 'Save') {
      $('edit-message').replaceChildren(`${unknown.length} line${unknown.length === 1 ? ' doesn’t' : 's don’t'} match a card. Fix the spelling, or save without:`,
        el('ul', {}, ...unknown.slice(0, 20).map(u => el('li', { textContent: u })), unknown.length > 20 ? el('li', { textContent: `and ${unknown.length - 20} more` }) : null));
      $('edit-save').textContent = 'Save without these';
      return;
    }
    lists.replace(active, $('edit-name').value, { cards, sections });
    $('editor').close();
    run(); renderCard();
  }
  function wireLists() {
    $('lists-open').onclick = () => openLists();
    $('lists').addEventListener('close', () => { waiting = null; });
    $('list-new').onsubmit = e => { e.preventDefault(); useList(lists.add($('list-new-name').value), false); $('lists').close(); };
    $('scope-all').onclick = () => { browsing = false; changed(); };
    $('scope-list').onclick = () => { browsing = true; changed(); };
    $('list-done').onclick = () => useList(null, false);
    $('list-edit').onclick = openEditor;
    $('list-sections').onclick = () => openSections();
    $('section-new').onsubmit = e => {
      e.preventDefault();
      const s = lists.addSection(active, $('section-new-name').value);
      $('section-new-name').value = '';
      if (!s) return;
      if (moving) { lists.move(active, moving.c, moving.s, s.name); moving = null; $('sections').close(); }
      fillSections(); redraw();
    };
    $('edit-save').onclick = saveEditor;
    $('edit-text').oninput = resetEditor;
    $('edit-copy').onclick = async () => {
      try { await navigator.clipboard.writeText($('edit-text').value); } catch { $('edit-text').select(); document.execCommand('copy'); }
      $('edit-message').textContent = 'Copied.';
    };
    $('edit-export').onclick = () => {
      const name = $('edit-name').value.trim() || active.name;
      exportFile(name, lists.exportOne(name, $('edit-text').value), t => { $('edit-message').textContent = t; });
    };
    $('lists-export').onclick = () => exportFile(`Card lists ${new Date().toLocaleDateString('sv')}`, lists.exportAll(), t => { $('lists-message').textContent = t; });
    $('lists-import').onclick = () => $('import-file').click();
    $('import-file').onchange = async e => { const files = [...e.target.files]; e.target.value = ''; await importFiles(files); };
    $('edit-delete').onclick = () => {
      if ($('edit-delete').textContent === 'Delete list') { $('edit-delete').textContent = 'Really delete?'; return; }
      lists.remove(active.id);
      $('editor').close();
      useList(null, false);
    };
    addEventListener('storage', e => { // changed in another tab
      if (e.key !== CardLists.KEY) return;
      lists.load();
      active = active && lists.get(active.id);
      if (!active) browsing = false;
      renderLists();
    });
  }

  // ---- themes ----
  function openPage(to) {
    page = to;
    $('q').value = ''; // filters carry over, but an old search would empty the page
    run();
    saveState(true);
    pushed = false;
    if (phone() && $('filters').classList.contains('open')) $('filters-toggle').click();
  }
  // Filters, search text and "This list" all narrow the themes pages too.
  function renderThemes() {
    const box = $('themes'), cards = results, theme = data.themer.find(page);
    const button = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });
    const plural = n => `${n.toLocaleString()} card${n === 1 ? '' : 's'}`;
    const narrowed = filterQuery() || $('q').value.trim() || browsing;
    if (!theme) {
      box.replaceChildren(el('h2', { textContent: 'Themes' }),
        el('p', { className: 'dim', textContent: 'What a deck is built around, and the cards that do it. Filters apply here too, so you can pick your colors first.' }),
        el('ul', { className: 'theme-grid' }, ...[...data.themer.all].sort((a, b) => a.name.localeCompare(b.name)).map(t => {
          const b = el('button', { type: 'button', onclick: () => openPage(t.slug) }, el('b', { textContent: t.name }),
            el('span', { textContent: t.about }), el('span', { className: 'dim', textContent: plural(cards.filter(c => data.themer.fits(t, c)).length) }));
          return el('li', {}, b);
        })));
      return;
    }
    const narrow = q => [q, $('q').value.trim() && `(${$('q').value.trim()})`].filter(Boolean).join(' ');
    const show = q => { page = null; $('q').value = narrow(q); run(); saveState(true); pushed = false; };
    const fit = cards.filter(c => data.themer.fits(theme, c));
    const popular = list => list.map(c => [data.themer.popularity(c), c]).sort((a, b) => b[0] - a[0] || a[1].index - b[1].index).map(p => p[1]);
    box.replaceChildren(button('← All themes', () => { const there = places.get('all'); openPage('all'); returnTo(there); }), el('h2', { textContent: theme.name }), el('p', { textContent: theme.about }),
      fit.length ? button(`Show all ${plural(fit.length)}, best fits first`, () => show('theme:' + theme.slug), 'primary')
        : el('p', { className: 'dim', textContent: 'No cards match with these filters.' }),
      narrowed ? el('p', { className: 'dim', textContent: 'Narrowed by your search and filters.' }) : '',
      ...theme.groups.map(g => {
        const list = popular(fit.filter(c => data.themer.inGroup(g, c)));
        return el('section', { className: 'role' }, el('h3', { textContent: g.name }), el('p', { className: 'dim', textContent: g.why }),
          el('div', { className: 'tags from' }, ...tagsIn(g.query).map(t => { const b = button(t.slug, () => show('otag:' + t.slug)); b.title = t.about; return b; })),
          list.length ? el('ul', { className: 'similar' }, ...list.slice(0, 8).map(c => el('li', {}, el('button', { type: 'button', onclick: () => openCard(c) },
            el('span', { className: 'title' }, el('b', { textContent: c.n }), cost(c.faces[0].m)),
            el('span', { className: 'dim', textContent: c.faces[0].t })), stepper(c)))) : el('p', { className: 'dim', textContent: 'None with these filters.' }),
          list.length > 8 ? button(`Show all ${list.length.toLocaleString()}`, () => show(/ or /.test(g.query) ? `(${g.query}) order:edhrec` : `${g.query} order:edhrec`)) : '');
      }),
      el('h3', { textContent: 'Related themes' }),
      el('div', { className: 'tags' }, ...(theme.related || []).map(s => data.themer.find(s)).filter(Boolean).map(t => button(t.name, () => openPage(t.slug)))));
  }
  const tagsIn = query => [...new Set([...query.matchAll(/(?<!-)otag:([\w-]+)/g)].map(m => data.tagger.find(m[1])).filter(Boolean))];
  function themeSection(c) {
    const fits = data.themer.of(c);
    return fits.length ? el('section', {}, el('h3', { textContent: 'Themes' }), el('div', { className: 'tags' }, ...fits.map(t =>
      el('button', { type: 'button', textContent: t.name, title: t.about, onclick: () => { if (phone()) closeThen(() => openPage(t.slug)); else openPage(t.slug); } })))) : null;
  }

  // ---- tags and similar cards ----
  function searchFor(q) {
    $('q').value = q;
    browsing = false;
    page = null;
    if (current && phone()) closeCard();
    changed();
  }
  function tagSection(c) {
    const tags = data.tagger.on(c), useful = tags.filter(t => !t.trivia), trivia = tags.filter(t => t.trivia);
    const chips = list => el('div', { className: 'tags' }, ...list.map(t =>
      el('button', { type: 'button', textContent: t.slug, title: t.about, onclick: () => searchFor('otag:' + t.slug) })));
    if (!tags.length) return null;
    return el('section', {}, el('h3', { textContent: 'Tags' }), useful.length ? chips(useful) : null,
      trivia.length ? el('details', {}, el('summary', { textContent: `Trivia tags (${trivia.length})` }), chips(trivia)) : null);
  }
  function similarSection(c) {
    const top = [...data.tagger.similar(c)].filter(([o]) => !o.x).sort((a, b) => b[1] - a[1] || a[0].index - b[0].index);
    if (!top.length) return null;
    return el('section', {}, el('h3', { textContent: 'Similar cards' }),
      el('ul', { className: 'similar' }, ...top.slice(0, 6).map(([o]) => el('li', {}, el('button', { type: 'button', onclick: () => openCard(o, true) },
        el('span', { className: 'title' }, el('b', { textContent: o.n }), cost(o.faces[0].m)),
        el('span', { className: 'dim', textContent: data.tagger.shared(c, o).map(t => t.slug).join(', ') }))))),
      top.length > 6 ? el('button', { type: 'button', textContent: `Show all ${top.length.toLocaleString()}`, onclick: () => searchFor(`similar:"${c.n.replace(/"/g, '\\"')}"`) }) : null);
  }

  function renderCard(keepPlace = false) {
    const box = $('card'), c = current, top = box.scrollTop;
    document.body.classList.toggle('viewing', !!c);
    document.title = c ? c.n + ' · Offline card browser' : 'Offline card browser';
    for (const a of $('list').querySelectorAll('[aria-current]')) a.removeAttribute('aria-current');
    if (!c) return box.replaceChildren(el('p', { className: 'empty', textContent: 'Choose a card to read it here.' }));
    $('list').querySelector(`[data-key="${CSS.escape(keyOf(c))}"]`)?.setAttribute('aria-current', 'true');

    const close = el('button', { className: 'close', type: 'button', textContent: '← Results', onclick: closeCard });
    const faces = el('div', { className: 'faces' }, ...sides(c).map(side => frame(c, side)));
    const facts = el('dl', { className: 'facts' });
    const fact = (k, ...v) => facts.append(el('dt', { textContent: k }), el('dd', {}, ...v));
    fact('Mana value', String(c.v));
    fact('Color identity', [...'WUBRG'].filter(x => c.i.includes(x)).join('') || 'Colorless');
    fact('Listed printing', `${data.sets[c.s]} (${c.s.toUpperCase()}) #${c.N}, ${RARITY[c.r].toLowerCase()}, ${c.a}`);
    if (c.e) fact('EDHREC rank', '#' + c.e.toLocaleString());
    const notes = [c.R && 'Reserved List', c.g && 'Commander Game Changer', c.D && 'Digital only'].filter(Boolean);
    if (notes.length) fact('Notes', notes.join(', '));
    const legal = el('ul', { className: 'legal' }, ...data.formats.map((f, i) =>
      el('li', { className: c.l[i] }, el('span', { textContent: formatName(f) }), el('span', { textContent: LEGAL[c.l[i]] }))));
    const adder = el('div', { className: 'adder' }, active ? stepper(c) : el('button', { type: 'button', textContent: 'Add to a list', onclick: () => openLists(c) }),
      active ? el('span', { textContent: active.name }) : null, active && lists.quantity(active, c) ? sectionPicker(c, lists.sectionOf(active, c)) : null, el('span', { className: 'dim', id: 'in-lists' }));
    box.replaceChildren(...[close, faces, adder, similarSection(c), themeSection(c), tagSection(c), facts, el('h3', { textContent: 'Legality' }), legal,
      el('a', { className: 'out', href: `https://scryfall.com/card/${c.s}/${encodeURIComponent(c.N)}`, target: '_blank', rel: 'noopener', textContent: 'Open on Scryfall (needs internet)' })].filter(Boolean));
    box.scrollTop = keepPlace ? top : 0;
    renderLists();
  }

  // ---- state <-> URL hash ----
  const pressed = () => [...$('colors').querySelectorAll('[aria-pressed=true]')].map(b => b.value).join('');
  function stateParams(card) {
    const p = new URLSearchParams();
    for (const id of FIELDS) if ($(id).value && $(id).value !== DEFAULTS[id]) p.set(id, $(id).value);
    if (pressed()) p.set('colors', pressed());
    if ($('extras').checked) p.set('extras', '1');
    if (page) p.set('themes', page);
    if (browsing) p.set('list', active.id);
    if (card) p.set('card', card);
    return p;
  }
  function saveState(push) {
    const id = push ? freshId() : entry;
    try { history[push ? 'pushState' : 'replaceState']({ id }, '', '#' + stateParams(current && keyOf(current))); entry = id; return true; }
    catch { return false; } // some embedded viewers forbid history changes; the app works without it
  }
  function loadState() {
    const p = new URLSearchParams(location.hash.slice(1));
    for (const id of FIELDS) $(id).value = p.get(id) ?? DEFAULTS[id] ?? '';
    for (const b of $('colors').children) b.setAttribute('aria-pressed', (p.get('colors') || '').includes(b.value));
    $('extras').checked = p.has('extras');
    page = p.get('themes');
    const list = lists.get(p.get('list'));
    if (list) active = list;
    browsing = !!list;
    current = byKey.get(p.get('card')) || null;
    run();
    renderCard();
  }

  function filterQuery() {
    const out = [];
    if (pressed()) out.push($('cmode').value + pressed());
    if ($('type').value) out.push('t:' + $('type').value);
    if ($('rarity').value) out.push('r:' + $('rarity').value);
    if ($('mv').value) out.push($('mv').value);
    if ($('format').value) out.push('f:' + $('format').value);
    return out.join(' ');
  }
  // ---- keeping your place ----
  // How far down each visited page was, by history entry, so going back returns there.
  const places = new Map();
  const freshId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let entry = freshId(), drawn = null; // drawn: the page on screen, which is still the old one when run() starts
  const scroller = () => $('results').hidden ? $('themes') : $('results');
  function remember() {
    const at = { top: scroller().scrollTop, shown };
    places.set(entry, at);
    if (drawn === 'all') places.set('all', at); // for the All themes button
    return at;
  }
  function returnTo(at) {
    if (!at) return;
    while (!page && shown < at.shown && shown < items.length) more();
    scroller().scrollTop = at.top;
    remember();
    scrollFrom = scroller().scrollTop; // not the user scrolling, so leave the search area as it is
  }
  function markEntry() {
    entry = history.state?.id || freshId();
    try { history.replaceState({ id: entry }, ''); } catch { /* see saveState */ }
  }

  function run() {
    remember();
    const r = CardSearch.search(data, $('q').value, {
      filters: filterQuery(), order: $('order').value, direction: $('direction').value, extras: $('extras').checked,
      within: browsing ? lists.cards(active) : null,
    });
    results = r.cards; shown = 0;
    if (browsing) { // in sections, each in the chosen sort order
      const rank = new Map(results.map((c, i) => [c, i])), narrowed = $('q').value.trim() || filterQuery();
      items = lists.grouped(active).flatMap(group => {
        const cards = group.entries.filter(e => rank.has(e.card)).sort((a, b) => rank.get(a.card) - rank.get(b.card));
        return cards.length || !narrowed ? [{ group }, ...cards.map(e => ({ c: e.card, s: e.s }))] : [];
      });
    } else items = results.map(c => ({ c }));
    $('results').hidden = !!page;
    $('themes').hidden = !page;
    if (page) { renderThemes(); $('themes').scrollTop = 0; }
    $('list').className = $('view').value;
    $('list').replaceChildren();
    $('results').scrollTop = 0;
    if (!page) more();
    drawn = page;
    $('status').textContent = results.length ? `${results.length.toLocaleString()} card${results.length === 1 ? '' : 's'}${r.similarTo ? ` similar to ${r.similarTo.n}, closest first` : r.theme ? ` for ${r.theme.name}, best fits first` : ''}`
      : browsing && !active.cards.length ? 'This list is empty. Switch to All cards to add some, or paste them in with Edit list.'
      : 'No cards match. Try removing a filter or checking the spelling.';
    $('warnings').replaceChildren(...r.warnings.map(w => el('li', { textContent: `Ignored: ${w}.` })));
    renderLists();
    const count = filterQuery().split(' ').filter(Boolean).length;
    $('slim-text').textContent = [page && (data.themer.find(page)?.name || 'Themes'), browsing && active.name, $('q').value.trim(), count && `${count} filter${count === 1 ? '' : 's'}`,
      !page && `${results.length.toLocaleString()} card${results.length === 1 ? '' : 's'}`].filter(Boolean).join(' · ');
    $('filters-toggle').textContent = count ? `Filters (${count})` : 'Filters';
  }
  const phone = () => matchMedia('(max-width: 820px)').matches;
  let scrollFrom = 0; // where scrolling down started, since the search area was last shown
  function showSearch(show, focus = true) {
    scrollFrom = $(page ? 'themes' : 'results').scrollTop;
    $('top').classList.toggle('collapsed', !show);
    if (!show) { // reopen with the filters folded away again
      $('filters').classList.remove('open');
      $('filters-toggle').setAttribute('aria-expanded', 'false');
      if (focus) $('slim').focus({ preventScroll: true });
    }
    else if (!phone()) $('q').focus(); // on a phone this would pop up the keyboard
    else $('search-hide').focus({ preventScroll: true });
  }
  function changed() { clearTimeout(timer); run(); saveState(); }

  function openCard(c, step = false) { // step: from one card to another, so Back returns to the first
    const push = !current || step;
    remember();
    current = c;
    if (saveState(push) && push) pushed = !step;
    renderCard();
  }
  let afterClose = null;
  function closeThen(then) { // closing may go back in history, which finishes later
    if (pushed) { afterClose = then; closeCard(); } else { closeCard(); then(); }
  }
  function closeCard() {
    const key = current && keyOf(current);
    current = null;
    renderCard();
    if (pushed) { pushed = false; closing = true; history.back(); } else saveState();
    $('list').querySelector(`[data-key="${CSS.escape(key || '')}"]`)?.focus({ preventScroll: true });
  }

  function wire() {
    const options = (id, list) => $(id).append(...list.map(([value, textContent]) => el('option', { value, textContent })));
    options('type', ['Creature', 'Instant', 'Sorcery', 'Artifact', 'Enchantment', 'Planeswalker', 'Land', 'Battle', 'Legendary'].map(t => [t.toLowerCase(), t]));
    options('rarity', [['common', 'Common'], ['uncommon', 'Uncommon'], ['rare', 'Rare'], ['mythic', 'Mythic']]);
    options('mv', [...[0, 1, 2, 3, 4, 5, 6].map(n => ['mv=' + n, 'Mana value ' + n]), ['mv>=7', 'Mana value 7+']]);
    options('format', data.formats.map(f => [f, formatName(f)]));
    for (const c of 'WUBRGC') {
      const b = el('button', { type: 'button', value: c, className: c, title: COLORS[c], textContent: c });
      b.setAttribute('aria-label', COLORS[c]); b.setAttribute('aria-pressed', 'false');
      b.onclick = () => {
        const on = b.getAttribute('aria-pressed') !== 'true';
        // Colorless can't be combined with a color.
        if (on) for (const o of $('colors').children) if ((o.value === 'C') !== (c === 'C')) o.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-pressed', on);
        changed();
      };
      $('colors').append(b);
    }
    $('controls').onsubmit = e => { e.preventDefault(); changed(); $('q').blur(); if (phone()) showSearch(false); };
    for (const id of ['results', 'themes']) $(id).addEventListener('scroll', () => {
      const top = $(id).scrollTop;
      if (!$(id).hidden) remember();
      scrollFrom = Math.min(scrollFrom, top);
      if (phone() && top - scrollFrom > 40 && !$('top').classList.contains('collapsed')) showSearch(false, false);
    }, { passive: true });
    $('search-hide').onclick = () => showSearch(false);
    $('slim').onclick = () => showSearch(true);
    $('q').oninput = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { if (page === 'all') page = null; changed(); }, 120); // typing on the theme list means searching for cards
    };
    $('themes-open').onclick = () => openPage('all');
    $('filters').onchange = changed;
    $('clear').onclick = () => {
      for (const id of FIELDS) if (id !== 'view') $(id).value = DEFAULTS[id] || '';
      for (const b of $('colors').children) b.setAttribute('aria-pressed', 'false');
      $('extras').checked = false;
      changed();
    };
    $('filters-toggle').onclick = () => $('filters-toggle').setAttribute('aria-expanded', $('filters').classList.toggle('open'));
    $('list').onclick = e => {
      const a = e.target.closest('a');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      openCard(byKey.get(a.dataset.key));
      if (getComputedStyle($('card')).position === 'fixed') $('card').focus();
    };
    $('syntax').append(...SYNTAX.map(([q, what]) => el('tr', {},
      el('td', {}, el('button', { type: 'button', textContent: q, onclick: () => { $('q').value = q; $('help').close(); changed(); } })),
      el('td', { textContent: what }))));
    $('about-open').onclick = () => $('about').showModal();
    $('help-open').onclick = () => $('help').showModal();
    addEventListener('popstate', () => {
      pushed = false;
      const here = remember(), listing = String(stateParams()); // what's on screen, before it changes
      markEntry();
      // Our own close: keep the search as it is now, not as it was when the card was opened.
      if (closing) { closing = false; saveState(); const then = afterClose; afterClose = null; then?.(); }
      else {
        const there = places.get(entry); // read first: loading records the old page's place again
        loadState();
        returnTo(String(stateParams()) === listing ? here : there || { top: 0, shown: 0 }); // same listing: only a card closed
      }
    });
    addEventListener('keydown', e => {
      if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return;
      const [back, ahead] = $('view').value === 'cards' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
      const typing = /^(INPUT|SELECT)$/.test(document.activeElement.tagName);
      if (e.key === '/' && !typing) { e.preventDefault(); showSearch(true); $('q').focus(); $('q').select(); }
      else if (e.key === 'Escape' && current && !typing) closeCard();
      else if ((e.key === ahead || e.key === back) && document.activeElement.closest('#list')) {
        const li = document.activeElement.closest('li');
        const beside = n => e.key === ahead ? n.nextElementSibling : n.previousElementSibling;
        let to = beside(li);
        while (to?.classList.contains('head')) to = beside(to);
        const next = to?.firstChild;
        if (next) { e.preventDefault(); next.focus(); if (current) openCard(byKey.get(next.dataset.key)); }
      }
    });
    new IntersectionObserver(es => { if (es[0].isIntersecting) more(); }, { root: $('results'), rootMargin: '800px' }).observe($('sentinel'));
    $('data-note').textContent = `Card data built ${data.updated}. Each card is listed once, with one representative printing.`;
  }

  async function load() {
    const inline = $('card-data');
    let bytes;
    if (inline) { bytes = Uint8Array.from(atob(inline.textContent), c => c.charCodeAt(0)); inline.remove(); }
    else {
      const res = await fetch('cards.bin');
      if (!res.ok) throw new Error(`cards.bin: ${res.status}`);
      bytes = new Uint8Array(await res.arrayBuffer());
    }
    // Some hosts decompress on the way, so check rather than assume.
    const zipped = bytes[0] === 0x1f && bytes[1] === 0x8b;
    const body = zipped ? new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')) : bytes;
    return CardSearch.prepare(await new Response(body).json());
  }

  load().then(d => {
    data = d;
    for (const c of data.cards) byKey.set(keyOf(c), c);
    data.tagger = CardTags.create(data);
    data.themer = CardThemes.create(data, CardSearch);
    lists = CardLists.create(data, CardSearch.foldName, () => localStorage);
    try { active = lists.get(localStorage.getItem('offline-card-active-list')); } catch { /* storage blocked */ }
    wire();
    wireLists();
    markEntry();
    loadState();
    if (!$('card-data') && 'serviceWorker' in navigator && document.querySelector('link[rel=manifest]')) {
      navigator.serviceWorker.register('sw.js').catch(console.error);
      navigator.storage?.persist?.();
    }
  }).catch(e => {
    console.error(e);
    $('status').textContent = 'The card data didn’t load. Reload the page; if it keeps failing, rebuild with build.py.';
  });
})();
