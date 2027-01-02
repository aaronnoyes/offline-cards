const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const S = require('../app/search.js'), T = require('../app/tags.js'), H = require('../app/themes.js');
const data = S.prepare(JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, '../dist/site/cards.bin')))));
data.tagger = T.create(data); data.themer = H.create(data, S);
const names = q => S.search(data, q).cards.map(c => c.n);

test('themes are well formed', () => {
  const slugs = data.themes.map(t => t.slug), every = data.themes.flatMap(t => [t.slug, ...t.aliases]);
  assert.equal(new Set(every).size, every.length, 'a slug or alias is used twice');
  for (const t of data.themes) {
    assert.match(t.slug, /^[a-z0-9-]+$/);
    assert.ok(t.name && t.about && t.groups.length, t.slug);
    for (const r of t.related) assert.ok(slugs.includes(r) && r !== t.slug, `${t.slug} -> ${r}`);
  }
});
test('every theme has cards', () => { // a vanished tag only empties its own group, so allow for that
  for (const t of data.themes) assert.ok(names(`theme:${t.slug}`).length >= 15, t.slug);
});
test('theme: searches, aliases and ranking', () => {
  const blue = S.search(data, 'theme:tokens id<=u t:artifact');
  assert.ok(blue.cards.some(c => c.n === 'Simulacrum Synthesizer') && blue.cards.every(c => /artifact/.test(c.typeKey)));
  assert.equal(S.search(data, 'theme:nonsense').warnings.length, 1);
  const top = names('theme:aristocrats t:creature').slice(0, 15);
  assert.ok(top.includes('Blood Artist') && top.includes('Zulaport Cutthroat'), top.join('; '));
});
