const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const S = require('../app/search.js'), T = require('../app/tags.js');
const data = S.prepare(JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, '../dist/site/cards.bin')))));
data.tagger = T.create(data);
const names = q => S.search(data, q).cards.map(c => c.n);

test('otag: includes child tags and aliases', () => {
  assert.ok(names('otag:mana-dork').includes('Llanowar Elves'));
  assert.ok(names('otag:removal').includes('Swords to Plowshares')); // tagged only through children
  assert.deepEqual(names('otag:tutor-giant'), names('otag:tutor-creature-giant'));
  assert.match(S.search(data, 'otag:manadork').warnings[0] + S.search(data, 'otag:dork').warnings[0], /mana-dork/);
});
test('similar: finds cards that do the same job', () => {
  const near = (q, want) => { const top = names(`similar:"${q}"`).slice(0, 15); assert.ok(top.includes(want), `${q}: ${top.join('; ')}`); };
  near('Blood Artist', 'Zulaport Cutthroat'); near('Wrath of God', 'Damnation'); near('Cultivate', "Kodama's Reach");
  near('Rhystic Study', 'Mystic Remora'); near('Llanowar Elves', 'Elvish Mystic');
});
test('similar: combines with filters and never lists the card itself', () => {
  assert.deepEqual(names('similar:Forest'), []);
  assert.ok(!names('similar:"Blood Artist"').includes('Blood Artist'));
  const white = S.search(data, 'similar:"Wrath of God" c=w').cards;
  assert.ok(white.length && white.every(c => c.colorMasks.includes(1)));
  assert.equal(S.search(data, 'similar:"no such card"').warnings.length, 1);
});

test('useful tags under a label are not trivia', () => {
  assert.equal(data.tagger.find('counterspell').trivia, false); assert.equal(data.tagger.find('extra-turn').trivia, false);
  assert.equal(data.tagger.find('blue-effect').trivia, true); assert.equal(data.tagger.find('alliteration').trivia, true);
});
