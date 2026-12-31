import test from 'node:test';
import assert from 'node:assert/strict';
import { nearestColor } from '../src/colors.js';
import { parseItem, parseList, itemName } from '../src/garments.js';
import { suggest, pinterestUrl } from '../src/outfits.js';
import { dominantColors } from '../src/photo.js';
import { cleanBackup } from '../src/store.js';

let n = 0;
const it = (text) => ({ id: `i${n++}`, ...parseItem(text) });
const wardrobe = (...names) => names.map(it);
const seeded = (s = 1) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const summer = { season: 'summer', temp: 31, occasion: 'casual' };
const winter = { season: 'winter', temp: 7, occasion: 'casual' };

test('understands the pieces from the original request', () => {
  const got = parseList('light washed jeans, black jeans, black sweatpants, a white polo, a white long sleeved t-shirt');
  assert.deepEqual(got.map((x) => [x.type, x.color]), [
    ['jeans', 'light-denim'], ['jeans', 'black'], ['sweatpants', 'black'],
    ['polo', 'white'], ['long-sleeve', 'white'],
  ]);
  assert.equal(itemName(got[0]), 'Light wash jeans');
});

test('handles spelling variants and denim colours', () => {
  const pairs = {
    'Grey Tshirt': ['tshirt', 'grey'], 'off-white hoodie': ['hoodie', 'cream'],
    'navy blue chinos': ['chinos', 'navy'], 'blue jeans': ['jeans', 'mid-denim'],
    'light blue shirt': ['shirt', 'light-blue'], 'dark green zip-up hoodie': ['zip-hoodie', 'forest'],
    'white sneakers': ['sneakers', 'white'], 'light blue denim jacket': ['denim-jacket', 'light-denim'],
    'black leather jacket': ['leather-jacket', 'black'], 'brown boots': ['boots', 'brown'],
  };
  for (const [text, want] of Object.entries(pairs)) {
    const p = parseItem(text);
    assert.deepEqual([p.type, p.color], want, text);
  }
});

test('leaves unknown parts empty instead of guessing', () => {
  assert.equal(parseItem('jeans').color, null);
  assert.equal(parseItem('red thingy').type, null);
  assert.equal(parseItem('shirt').type, 'shirt');
});

test('nearest colour respects denim', () => {
  assert.equal(nearestColor('#fafafa'), 'white');
  assert.equal(nearestColor('#5c7fa5', { denim: true }), 'mid-denim');
  assert.ok(!nearestColor('#5c7fa5').includes('denim'));
});

test('every outfit has a top, bottom and shoes', () => {
  const { outfits, missing } = suggest(wardrobe('white polo', 'black t-shirt', 'light wash jeans', 'black jeans', 'white sneakers'), summer, { rng: seeded() });
  assert.equal(outfits.length, 3);
  assert.deepEqual(missing, []);
  for (const o of outfits) assert.ok(o.top && o.bottom && o.shoes && o.why);
});

test('no heavy layers in the heat, a layer in the cold', () => {
  const w = wardrobe('white t-shirt', 'grey sweater', 'blue jeans', 'beige shorts', 'black puffer jacket', 'white sneakers');
  for (let s = 1; s < 20; s++) {
    for (const o of suggest(w, summer, { rng: seeded(s) }).outfits) {
      assert.equal(o.layer, null);
      assert.equal(o.top.type, 'tshirt');
    }
    for (const o of suggest(w, winter, { rng: seeded(s) }).outfits) {
      assert.equal(o.layer.type, 'puffer');
      assert.equal(o.bottom.type, 'jeans');
    }
  }
});

test('occasion rules out the wrong pieces', () => {
  const w = wardrobe('white shirt', 'black hoodie', 'black sweatpants', 'navy chinos', 'brown loafers', 'white running shoes');
  const smart = suggest(w, { season: 'winter', temp: 19, occasion: 'smart' }).outfits;
  assert.ok(smart.length);
  for (const o of smart) assert.deepEqual([o.top.type, o.bottom.type, o.shoes.type], ['shirt', 'chinos', 'loafers']);
});

test('clashing brights rank below a neutral base', () => {
  const { outfits } = suggest(wardrobe('red t-shirt', 'green shorts', 'beige shorts', 'white sneakers'), summer, { ranked: true });
  assert.equal(outfits[0].bottom.color, 'beige');
  assert.ok(outfits[0].score - outfits[1].score >= 15);
});

test('locked piece stays in every look', () => {
  const w = wardrobe('white polo', 'black t-shirt', 'grey t-shirt', 'black jeans', 'blue jeans', 'white sneakers');
  const { outfits } = suggest(w, summer, { locked: { bottom: w[3].id }, rng: seeded(4) });
  assert.ok(outfits.length === 3 && outfits.every((o) => o.bottom.id === w[3].id));
});

test('missing shoes gives a labelled idea, not an owned piece', () => {
  const { outfits, missing } = suggest(wardrobe('white polo', 'black jeans'), summer);
  assert.equal(outfits[0].shoes, null);
  assert.ok(outfits[0].shoeIdea);
  assert.ok(missing.some((m) => m.includes('shoes')));
});

test('says what to add when nothing fits', () => {
  assert.match(suggest([], summer).missing.join(' '), /top/);
  const r = suggest(wardrobe('white polo', 'black sweatpants', 'white sneakers'), summer);
  assert.equal(r.outfits.length, 0);
  assert.match(r.missing.join(' '), /shorts|linen/);
  assert.match(suggest(wardrobe('grey sweater', 'black jeans', 'black boots'), winter).missing.join(' '), /jacket|coat/);
});

test('quick mix keeps every chosen piece in play and ranks', () => {
  const { outfits } = suggest(wardrobe('white polo', 'black sweatpants', 'black jeans'), summer, { ranked: true, strict: false, count: 12 });
  assert.equal(outfits.length, 2);
  assert.ok(outfits[0].score >= outfits[1].score);
});

test('shuffle avoids looks already seen until it runs out', () => {
  const w = wardrobe('white polo', 'black t-shirt', 'grey t-shirt', 'navy t-shirt', 'black jeans', 'blue jeans', 'beige shorts', 'white sneakers');
  const seen = new Set();
  const a = suggest(w, summer, { seen, rng: seeded(2) }).outfits;
  a.forEach((o) => seen.add(o.key));
  const b = suggest(w, summer, { seen, rng: seeded(2) }).outfits;
  assert.ok(b.every((o) => !seen.has(o.key)));
});

test('large wardrobe stays fast', () => {
  const cs = ['white', 'black', 'grey', 'navy', 'olive', 'beige', 'red', 'blue', 'brown', 'cream'];
  const w = cs.flatMap((c) => ['t-shirt', 'polo', 'shirt', 'sweater', 'jeans', 'chinos', 'coat', 'bomber jacket', 'sneakers', 'boots'].map((t) => it(`${c} ${t}`)));
  const t0 = performance.now();
  suggest(w, { season: 'winter', temp: 16, occasion: 'casual' });
  assert.ok(performance.now() - t0 < 700);
});

test('pinterest link searches the actual pieces', () => {
  const o = suggest(wardrobe('white polo', 'light wash jeans', 'white sneakers'), summer).outfits[0];
  const u = new URL(pinterestUrl(o, summer));
  assert.equal(u.hostname, 'www.pinterest.com');
  assert.match(u.searchParams.get('q'), /white polo.*light wash jeans.*outfit/);
});

function image(bg, fg, size = 60) {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const inside = x > 15 && x < 45 && y > 10 && y < 50;
    data.set([...(inside ? fg : bg), 255], (y * size + x) * 4);
  }
  return { data, width: size, height: size };
}
test('photo colour ignores the background', () => {
  assert.equal(nearestColor(dominantColors(image([245, 245, 245], [31, 43, 70]))[0]), 'navy');
  assert.equal(nearestColor(dominantColors(image([120, 80, 50], [250, 250, 248]))[0]), 'white');
  assert.equal(nearestColor(dominantColors(image([252, 252, 252], [246, 246, 244]))[0]), 'white');
});
test('fully transparent image gives no colours', () => {
  assert.deepEqual(dominantColors({ data: new Uint8ClampedArray(400), width: 10, height: 10 }), []);
});

test('backup import drops anything malformed', () => {
  const good = { id: 'a', type: 'polo', color: 'white', hex: '#ffffff' };
  const r = cleanBackup({ items: [good, { ...good, id: '"><img src=x>' }, { ...good, hex: 'red;x' }, { ...good, type: 'constructor' }, null, { ...good, id: 'b', photo: 'javascript:1' }], looks: 'no' });
  assert.deepEqual(r.items, [good, { ...good, id: 'b' }]);
  assert.deepEqual(r.looks, []);
  assert.throws(() => cleanBackup({ hello: 1 }));
  assert.throws(() => cleanBackup(null));
});

test('no boots with shorts or in the heat', () => {
  const w = wardrobe('white polo', 'beige shorts', 'black jeans', 'black boots', 'white sneakers');
  for (let s = 1; s < 30; s++) for (const o of suggest(w, { ...summer, temp: 38 }, { rng: seeded(s) }).outfits) assert.equal(o.shoes.type, 'sneakers');
});
test('locking a bottom still varies the tops', () => {
  const w = wardrobe('white polo', 'burgundy polo', 'black t-shirt', 'beige shorts', 'white sneakers', 'brown loafers', 'black sandals');
  for (let s = 1; s < 30; s++) {
    const { outfits } = suggest(w, summer, { locked: { bottom: w[3].id }, rng: seeded(s) });
    assert.equal(new Set(outfits.map((o) => o.top.id)).size, 3);
  }
});
test('white over beige beats red over green', () => {
  const s = (...n) => suggest(wardrobe(...n, 'white sneakers'), summer).outfits[0].score;
  assert.ok(s('white polo', 'beige shorts') > s('red polo', 'green shorts') + 20);
});
