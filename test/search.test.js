// node --test test/     (needs a build first: it reads dist/site/cards.bin)
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const S = require('../app/search.js');
const data = S.prepare(JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, '../dist/site/cards.bin')))));
const names = (q, o) => S.search(data, q, o).cards.map(c => c.n);
const has = (q, n) => assert.ok(names(q).includes(n), `${q} should find ${n}`);
const hasNot = (q, n) => assert.ok(!names(q).includes(n), `${q} should not find ${n}`);

test('names ignore accents, punctuation and word order', () => {
  has('lim duls vault', "Lim-Dûl's Vault"); has('bolt lightning', 'Lightning Bolt');
  has('!"lightning bolt"', 'Lightning Bolt'); hasNot('!"lightning bolt"', 'Lightning Bolt Strike'); has('!fire', 'Fire // Ice');
  assert.equal(names('!forest or !island').length, 2);
});
test('colors', () => {
  has('c:ur', 'Niv-Mizzet, Parun'); hasNot('c:ur', 'Lightning Bolt'); has('id:ur', 'Lightning Bolt');
  has('c:c', 'Sol Ring'); has('c=izzet', 'Niv-Mizzet, Parun'); has('c:g', 'Llanowar Elves');
});
test('rules text', () => {
  has('o:"~ deals 3 damage"', 'Lightning Bolt'); has('o:/^\\{T\\}: Add \\{G\\}/', 'Llanowar Elves');
  hasNot('o:"can\'t be blocked except"', 'Goblin Piker'); has('kw:flying t:dragon', 'Shivan Dragon');
});
test('numbers and stats', () => {
  has('mv=1 t:instant', 'Lightning Bolt'); hasNot('mv>1', 'Lightning Bolt');
  has('pow=0', 'Tarmogoyf'); has('pow=3 kw:flying', 'Delver of Secrets // Insectile Aberration'); has('tou>pow', 'Tarmogoyf'); has('m:GG', 'Kalonian Tusker'); hasNot('m:GG', 'Llanowar Elves');
});
test('logic', () => {
  const a = names('t:goblin').length, b = names('t:elf').length, both = names('t:goblin t:elf').length;
  assert.equal(names('t:goblin or t:elf').length, a + b - both);
  assert.equal(names('-t:goblin').length, names('').length - a);
  assert.equal(names('(t:goblin or t:elf) -t:elf').length, a - both);
});
test('bad or half-typed input never throws', () => {
  for (const q of ['(', ')', 'a) b', '-', '"', '!', 'o:/[/', 'o:"abc', 'mv>', 'mv:x', 'zzz:1', 'is:constructor', 'order:toString', 'set:__proto__', 'o:/\\', 'or', 'or or', '-(', 'c:zz'])
    assert.ok(S.search(data, q).cards, q);
  assert.equal(S.search(data, 'zzz:1 bolt').warnings.length, 1);
});
test('sorting puts missing values last', () => {
  const r = S.search(data, 't:dragon or !"Lightning Bolt"', { order: 'power' }).cards;
  assert.ok(+r[0].faces[0].p >= +r[5].faces[0].p); assert.equal(r.at(-1).n, 'Lightning Bolt');
});
test('extras are opt-in', () => { hasNot('treasure', 'Treasure'); has('treasure include:extras', 'Treasure'); hasNot('gobland', 'Gobland'); });
test('is:', () => {
  has('is:vanilla', 'Icehide Golem'); hasNot('is:vanilla', 'Llanowar Elves');
  has('is:commander', 'Master Chef'); hasNot('is:commander', 'Rofellos, Llanowar Emissary');
});
