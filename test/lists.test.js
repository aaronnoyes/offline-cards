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
  assert.deepEqual(cards.map(e => `${e.q} ${e.n}`), ['5 Lightning Bolt', '2 Sol Ring', "1 Lim-Dûl's Vault",
    '1 Delver of Secrets // Insectile Aberration', '1 Fire // Ice', '1 Counterspell', '1 +2 Mace']);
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
