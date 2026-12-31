import { COLORS } from './colors.js';
import { TYPES, itemName } from './garments.js';

const color = (i) => COLORS[i.color];
const light = (i) => color(i).lab[0];
const felt = (ctx) => ctx.temp + (ctx.season === 'winter' ? -2 : 2);
const pieces = (o) => [o.top, o.bottom, o.layer, o.shoes].filter(Boolean);
const lower = (i) => itemName(i).toLowerCase();

function hueGap(a, b) {
  const h = (i) => Math.atan2(color(i).lab[2], color(i).lab[1]) * 180 / Math.PI;
  const d = Math.abs(h(a) - h(b)) % 360;
  return d > 180 ? 360 - d : d;
}

function warmthRange(f) {
  if (f >= 26) return [0, 3];
  if (f >= 21) return [2, 5];
  if (f >= 17) return [3, 7];
  if (f >= 13) return [5, 9];
  if (f >= 8) return [7, 12];
  return [9, 15];
}

function wearable(item, ctx) {
  const type = TYPES[item.type];
  const f = felt(ctx);
  if (!type.ok.includes(ctx.occasion) && !type.soft.includes(ctx.occasion)) return false;
  if (f >= 26 && type.warmth >= (type.category === 'shoes' ? 2 : 3)) return false;
  if (type.category === 'layer' && (f >= 25 || (f >= 19 && type.warmth >= 6))) return false;
  if (f < 14 && type.bare && ctx.occasion !== 'gym') return false;
  return true;
}

function scoreOutfit(o, ctx) {
  let score = 60;
  const why = [];
  const add = (points, reason) => { score += points; if (reason) why.push([points, reason]); };
  const all = pieces(o);
  const { top, bottom, layer, shoes } = o;

  // Colour: neutral base, ideally one thing standing out.
  const loud = all.filter((i) => ['muted', 'bright'].includes(color(i).kind));
  const shades = [...new Map(loud.map((i) => [i.color, i])).values()];
  if (shades.length === 0) add(9);
  if (shades.length === 1) add(12, `the ${lower(shades[0])} ${/s$/.test(TYPES[shades[0].type].label) ? 'stand' : 'stands'} out against neutrals`);
  for (let i = 0; i < shades.length; i++) for (let j = i + 1; j < shades.length; j++) {
    const brights = [shades[i], shades[j]].filter((x) => color(x).kind === 'bright').length;
    if (hueGap(shades[i], shades[j]) < 35) add(brights ? 0 : 5, brights ? null : 'the colours are close relatives');
    else add([-6, -14, -24][brights]);
  }

  // Light against dark.
  const gap = Math.abs(light(top) - light(bottom));
  const bothDenim = color(top).kind === 'denim' && color(bottom).kind === 'denim';
  if (bothDenim && gap < 25) add(-12);
  else if (top.color === bottom.color) add(top.color === 'black' ? 6 : -3, top.color === 'black' ? 'all black looks clean and deliberate' : null);
  else if (gap >= 35) add(14, light(top) > light(bottom) ? 'a light top over a darker bottom gives clear contrast' : 'a dark top over a lighter bottom gives clear contrast');
  else if (gap >= 14) add(7, 'the shades are different enough to stay separate');
  else add(-8);

  // Awkward near-neutrals and reliable pairs.
  const has = (...ids) => ids.every((id) => all.some((i) => i.color === id));
  if (has('black', 'navy')) add(-6);
  if (has('black', 'brown')) add(-7);
  if (has('navy', 'brown') || has('navy', 'camel')) add(6, 'navy and brown are a classic pair');
  if (has('olive', 'white') || has('olive', 'cream')) add(5, 'olive looks fresh next to white');
  if (has('beige', 'white') || has('cream', 'brown') || has('beige', 'brown')) add(4, 'the warm neutrals sit well together');

  if (shoes) {
    // Dressy or heavy shoes fight with shorts and sweatpants.
    if (['shorts', 'sport-shorts', 'sweatpants'].includes(bottom.type) && ['boots', 'dress-shoes', 'loafers'].includes(shoes.type)) {
      add(bottom.type === 'shorts' && shoes.type === 'loafers' ? -4 : -25);
    }
    const echo = [top, layer].find((i) => i && i.color === shoes.color);
    if (echo) add(7, `the shoes pick up the ${lower(echo)}`);
    else if (shoes.color === bottom.color) add(4);
    else if (shoes.color === 'white' && ctx.occasion !== 'smart') add(6, 'white shoes keep it fresh');
  }
  if (layer) {
    const g = Math.abs(light(layer) - light(top));
    if (color(layer).kind === 'denim' && color(bottom).kind === 'denim') add(-10);
    if (g >= 25) add(6, `the ${lower(layer)} frames the top`);
    else if (g < 10) add(-4);
  }

  // Weather and occasion.
  const warmth = [top, bottom, layer].reduce((n, i) => n + (i ? TYPES[i.type].warmth : 0), 0);
  const [min, max] = warmthRange(felt(ctx));
  add(-6 * Math.max(0, min - warmth, warmth - max));
  for (const i of all) {
    const type = TYPES[i.type];
    if (type.ok.includes(ctx.occasion)) continue;
    add(type.soft.includes(ctx.occasion) ? -7 : -18);
  }
  const mood = (light(top) + light(bottom)) / 2;
  if (ctx.season === 'summer' ? mood > 60 : mood < 50) add(3);

  why.sort((a, b) => b[0] - a[0]);
  const text = why.slice(0, 2).map((w) => w[1]).join(', and ') || 'simple pieces that stay out of each other’s way';
  return { score, why: text[0].toUpperCase() + text.slice(1) + '.' };
}

const finish = (o, ctx) => ({ ...o, key: pieces(o).map((i) => i.id).join('|'), ...scoreOutfit(o, ctx) });

const SHOE_IDEAS = [['sneakers', 'white'], ['sneakers', 'black'], ['loafers', 'black'], ['loafers', 'brown'],
  ['boots', 'brown'], ['boots', 'black'], ['running-shoes', 'white'], ['running-shoes', 'black']]
  .map(([type, c]) => ({ id: 'idea', type, color: c, hex: COLORS[c].hex }));

const ADD = {
  top: (hot) => (hot ? 'a T-shirt, polo or linen shirt' : 'a long-sleeve tee, shirt or sweater'),
  bottom: (hot, occ) => (occ === 'gym' ? 'sports shorts' : occ === 'smart' ? 'chinos or linen trousers' : hot ? 'shorts or linen trousers' : 'jeans or chinos'),
};

/**
 * ranked: best first, one look per top and bottom pair. Otherwise a varied random pick of the good ones.
 * strict: leave out pieces that do not suit the weather or occasion (otherwise they only rank lower).
 */
export function suggest(items, ctx, { count = 3, locked = {}, seen = new Set(), ranked = false, strict = true, rng = Math.random } = {}) {
  const f = felt(ctx);
  const pool = {};
  const owned = {};
  for (const cat of ['top', 'bottom', 'layer', 'shoes']) {
    owned[cat] = items.filter((i) => TYPES[i.type].category === cat);
    const lock = owned[cat].find((i) => i.id === locked[cat]);
    pool[cat] = lock ? [lock] : strict ? owned[cat].filter((i) => wearable(i, ctx)) : owned[cat];
  }

  const missing = [];
  const place = { casual: 'a casual day', smart: 'something smart', gym: 'the gym', out: 'going out' }[ctx.occasion];
  for (const cat of ['top', 'bottom']) {
    if (pool[cat].length) continue;
    const what = ADD[cat](f >= 24, ctx.occasion);
    missing.push(owned[cat].length ? `None of your ${cat}s suit ${ctx.temp}° and ${place}. Try adding ${what}.` : `Add at least one ${cat}, such as ${what}.`);
  }
  if (!pool.shoes.length) missing.push(owned.shoes.length ? `None of your shoes suit ${ctx.temp}° and ${place}, so each look has an idea instead.` : 'Add your shoes to get them in each look. Until then you will see an idea.');
  const cold = f < 14 && ctx.occasion !== 'gym';
  if (cold && !pool.layer.length) missing.push(`It is ${ctx.temp}° and you have no layer that fits. Add a jacket or coat.`);
  if (!pool.top.length || !pool.bottom.length) return { outfits: [], missing };

  const layers = locked.layer && pool.layer.length ? pool.layer : cold && pool.layer.length ? pool.layer : [null, ...pool.layer];
  const shoes = pool.shoes.length ? pool.shoes : [null];
  // Score pairs first so a big wardrobe does not mean millions of combinations.
  const pairs = pool.top.flatMap((top) => pool.bottom.map((bottom) => ({ top, bottom, score: scoreOutfit({ top, bottom }, { ...ctx, temp: 20 }).score })))
    .sort((a, b) => b.score - a.score).slice(0, 60);
  const looks = pairs.map(({ top, bottom }) => layers.flatMap((layer) => shoes.map((s) => finish({ top, bottom, layer, shoes: s }, ctx)))
    .sort((a, b) => b.score - a.score));

  const withIdea = (o) => (o.shoes ? o : {
    ...o,
    shoeIdea: SHOE_IDEAS.filter((s) => wearable(s, ctx))
      .map((s) => [s, scoreOutfit({ ...o, shoes: s }, ctx).score]).sort((a, b) => b[1] - a[1])[0][0],
  });

  if (ranked) return { outfits: looks.map((l) => l[0]).sort((a, b) => b.score - a.score).slice(0, count).map(withIdea), missing };

  // Judge each top and bottom pair by its best version, so shoe swaps do not crowd out other pairs.
  const best = Math.max(...looks.map((l) => l[0].score));
  const good = looks.filter((l) => l[0].score >= best - 30).flatMap((l) => l.filter((o) => o.score >= l[0].score - 14));
  const fresh = good.filter((o) => !seen.has(o.key));
  const rest = fresh.length >= count ? [...fresh] : [...good];
  const picked = [];
  while (picked.length < count && rest.length) {
    const weights = rest.map((o) => {
      let w = Math.exp((o.score - best) / 7);
      for (const p of picked) {
        if (p.top.id === o.top.id && p.bottom.id === o.bottom.id) w *= 0.001;
        for (const c of ['top', 'bottom', 'layer']) if (!locked[c] && o[c] && p[c]?.id === o[c].id) w *= 0.3;
      }
      return w;
    });
    let r = rng() * weights.reduce((a, b) => a + b, 0);
    let k = weights.findIndex((w) => (r -= w) <= 0);
    if (k < 0) k = 0;
    picked.push(rest.splice(k, 1)[0]);
  }
  return { outfits: picked.sort((a, b) => b.score - a.score).map(withIdea), missing };
}

export function pinterestUrl(o, ctx) {
  const mood = { casual: 'casual', smart: 'smart casual', gym: 'gym', out: 'night out' }[ctx.occasion];
  const q = [...pieces(o).map(lower), mood, ctx.season, 'outfit men'].join(' ');
  return `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}`;
}
