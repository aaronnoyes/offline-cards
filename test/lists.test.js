const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const S = require('../app/search.js'), L = require('../app/lists.js');
const data = S.prepare(JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, '../dist/site/cards.bin')))));
const memory = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };
const make = (store = memory()) => L.create(data, S.foldName, () => store);
const card = n => data.cards.find(c => c.n === n);

test('add, remove and reload', () => {
  const store = memory(), a = make(store), l = a.add('Burn'), bolt = card('Lightning Bolt');
  a.change(l, bolt, 1); a.change(l, bolt, 1); a.change(l, card('Sol Ring'), 1); a.change(l, card('Sol Ring'), -1);
  const b = make(store), again = b.get(l.id);
  assert.equal(b.toText(again), '2 Lightning Bolt'); assert.equal(b.quantity(again, bolt), 2);
});
test('reads common decklist formats', () => {
  const { cards, unknown } = make().fromText(`Deck
4 Lightning Bolt (CLB) 187
2x sol ring
Lim-Dul's Vault
1 Delver of Secrets
1 Fire // Ice
1 Counterspell *F*
1 +2 Mace

Sideboard
1 Lightning Bolt
3 Not A Real Card`);
  assert.deepEqual(unknown, ['3 Not A Real Card']);
  assert.deepEqual(cards.map(e => `${e.q} ${e.n}${e.s ? ' @' + e.s : ''}`), ['4 Lightning Bolt', '2 Sol Ring', "1 Lim-Dûl's Vault",
    '1 Delver of Secrets // Insectile Aberration', '1 Fire // Ice', '1 Counterspell', '1 +2 Mace', '1 Lightning Bolt @Sideboard']);
});
test('every normal card survives a round trip through text', () => {
  const a = make(), real = data.cards.filter(c => !c.x);
  const { cards, unknown } = a.fromText(real.map(c => '1 ' + c.n).join('\n'));
  assert.deepEqual(unknown, []);
  const got = new Set(cards.map(e => e.n));
  assert.deepEqual(real.filter(c => !got.has(c.n)).map(c => c.n), []);
});
test('a changed printing still resolves by name', () => {
  const store = memory();
  store.setItem(L.KEY, JSON.stringify([{ id: 'x', name: 'Old', cards: [{ n: 'Sol Ring', k: 'zzz/1', q: 1 }] }]));
  const a = make(store); assert.equal(a.cards(a.get('x'))[0].n, 'Sol Ring');
});
test('blocked or corrupt storage does not break anything', () => {
  const a = L.create(data, S.foldName, () => { throw new Error('blocked'); });
  a.add('x'); assert.equal(a.saved, false);
  const store = memory(); store.setItem(L.KEY, '{oops'); assert.deepEqual(make(store).all(), []);
});
test('searching inside a list', () => {
  const within = [card('Sol Ring'), card('Lightning Bolt')];
  const q = (s, o) => S.search(data, s, { within, ...o }).cards.map(c => c.n);
  assert.deepEqual(q('', { order: 'list' }), ['Sol Ring', 'Lightning Bolt']);
  assert.deepEqual(q('c:r'), ['Lightning Bolt']);
  assert.ok(S.search(data, 'bolt', { order: 'list' }).cards.length > 1);
});

test('export and import round trip, tokens included', () => {
  const a = make(), one = a.add('Burn'), two = a.add('Tokens, etc.');
  a.change(one, card('Lightning Bolt'), 4);
  const soldiers = data.cards.filter(c => c.x && c.n === 'Soldier').slice(0, 3);
  assert.ok(soldiers.length > 1);
  soldiers.forEach((c, i) => a.change(two, c, i + 1));
  const b = make(), r = b.importText('\uFEFF' + a.exportAll().replace(/\n/g, '\r\n'), 'file');
  assert.deepEqual(r, { added: ['Burn', 'Tokens, etc.'], same: [], empty: false, unknown: [] });
  assert.deepEqual(b.all().map(l => l.cards), a.all().map(l => l.cards));
});
test('importing never changes existing lists', () => {
  const a = make(), l = a.add('Burn'); a.change(l, card('Lightning Bolt'), 4);
  const text = a.exportAll();
  assert.deepEqual(a.importText(text, 'f').same, ['Burn']);
  a.change(l, card('Sol Ring'), 1);
  assert.deepEqual(a.importText(text, 'f').added, ['Burn (2)']);
  assert.equal(a.toText(l), '4 Lightning Bolt\n1 Sol Ring');
});
test('importing a plain decklist or the wrong file', () => {
  const a = make();
  assert.deepEqual(a.importText('Deck\n4 Lightning Bolt (CLB) 187\n2 Blorp', 'My deck'), { added: ['My deck'], same: [], empty: false, unknown: ['2 Blorp'] });
  assert.ok(a.importText('<html>nope</html>', 'x').empty); assert.equal(a.all().length, 1);
});

test('cards sort into sections by type, and into your own', () => {
  const a = make(), l = a.add('Deck');
  for (const n of ['Sol Ring', 'Forest', 'Llanowar Elves', 'Lightning Bolt', 'Dryad Arbor', 'Solemn Simulacrum', 'Blood Artist']) a.change(l, card(n), 1);
  assert.deepEqual(a.grouped(l).map(g => `${g.name} ${g.count}`), ['Creatures 3', 'Instants 1', 'Artifacts 1', 'Lands 2']);
  a.addSection(l, 'Commander'); a.move(l, card('Blood Artist'), '', 'Commander');
  const lands = a.addSection(l, 'lands'); a.editSection(l, lands, { target: 37 }); // takes in land cards by itself
  assert.deepEqual(a.grouped(l).map(g => `${g.name} ${g.count}`), ['Commander 1', 'lands 2', 'Creatures 2', 'Instants 1', 'Artifacts 1']);
  a.editSection(l, l.sections[0], { name: 'Leader' });
  assert.equal(a.sectionOf(l, card('Blood Artist')), 'Leader');
  a.removeSection(l, l.sections[0]);
  assert.equal(a.sectionOf(l, card('Blood Artist')), '');
});
test('deck numbers leave out set-aside sections and lands', () => {
  const a = make(), l = a.add('Deck'), bolt = card('Lightning Bolt');
  a.change(l, bolt, 4); a.change(l, card('Forest'), 10); a.change(l, card('Solemn Simulacrum'), 1);
  a.addSection(l, 'Sideboard'); a.change(l, bolt, 2, 'Sideboard');
  const s = a.stats(l);
  assert.deepEqual([s.total, s.aside, s.lands, s.spells, s.curve[1], s.curve[4], s.pips.R], [15, 2, 10, 5, 4, 1, 4]);
  assert.equal(a.quantity(l, bolt), 6); assert.equal(a.quantity(l, bolt, 'Sideboard'), 2);
  a.change(l, bolt, -1); assert.equal(a.quantity(l, bolt, ''), 4); // takes from the last place it was put
});
test('sections survive export and import', () => {
  const a = make(), l = a.add('Deck');
  a.change(l, card('Sol Ring'), 1); a.addSection(l, 'Commander'); a.change(l, card('Blood Artist'), 1, 'Commander');
  a.editSection(l, a.addSection(l, 'Lands'), { target: 37 }); a.addSection(l, 'Maybeboard'); a.editSection(l, a.addSection(l, 'Sideboard'), { out: false });
  const b = make(); b.importText(a.exportAll(), 'f');
  assert.deepEqual(b.all()[0].sections, l.sections); assert.deepEqual(b.all()[0].cards, l.cards);
  assert.deepEqual(b.importText(a.exportAll(), 'f').same, ['Deck']);
});
test('lists saved before sections existed still work', () => {
  const store = memory(); store.setItem(L.KEY, JSON.stringify([{ id: 'x', name: 'Old', cards: [{ n: 'Sol Ring', k: 'zzz/1', q: 1 }] }]));
  const a = make(store), l = a.get('x');
  assert.equal(a.grouped(l)[0].name, 'Artifacts'); assert.equal(a.toText(l), '1 Sol Ring'); assert.equal(a.stats(l).total, 1);
});
