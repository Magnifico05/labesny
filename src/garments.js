import { COLORS } from './colors.js';

export const CATEGORIES = { top: 'Tops', bottom: 'Bottoms', layer: 'Layers', shoes: 'Shoes' };

// warmth: 0 lightest, 7 warmest. ok: occasions it suits. soft: acceptable, but ranked lower.
// bare: leaves you cold in low temperatures. art: which drawing to use.
const t = (category, label, warmth, ok, art, words = [], extra = {}) =>
  ({ category, label, warmth, ok: ok.split(' '), art, words: [label.toLowerCase(), ...words], soft: [], ...extra });

export const TYPES = {
  tshirt: t('top', 'T-shirt', 1, 'casual gym out', 'tee', ['tshirt', 't shirt', 'tee']),
  'long-sleeve': t('top', 'Long-sleeve tee', 2, 'casual out', 'long', ['long sleeved t shirt', 'long sleeve t shirt', 'long sleeved tshirt', 'long sleeve tshirt', 'long sleeve tee', 'long sleeved tee', 'long sleeved top', 'long sleeve top', 'long sleeve', 'long sleeved', 'longsleeve'], { soft: ['gym'] }),
  polo: t('top', 'Polo', 1, 'casual smart out', 'polo', ['polo shirt']),
  shirt: t('top', 'Shirt', 2, 'smart out casual', 'shirt', ['button up', 'button down', 'dress shirt', 'oxford shirt', 'flannel']),
  'linen-shirt': t('top', 'Linen shirt', 1, 'casual smart out', 'shirt', ['short sleeve shirt', 'camp collar shirt']),
  sweater: t('top', 'Sweater', 4, 'casual smart out', 'sweater', ['jumper', 'pullover', 'knit', 'crewneck sweater']),
  turtleneck: t('top', 'Turtleneck', 4, 'casual smart out', 'turtle', ['roll neck', 'high neck']),
  sweatshirt: t('top', 'Sweatshirt', 3, 'casual', 'sweater', ['crewneck'], { soft: ['gym', 'out'] }),
  hoodie: t('top', 'Hoodie', 4, 'casual', 'hoodie', ['hooded sweatshirt'], { soft: ['gym', 'out'] }),
  tank: t('top', 'Tank top', 0, 'gym', 'tank', ['tank', 'vest top', 'sleeveless top'], { soft: ['casual'], bare: true }),
  'sport-top': t('top', 'Sports top', 1, 'gym', 'tee', ['sports shirt', 'gym shirt', 'gym top', 'football shirt', 'jersey'], { soft: ['casual'] }),

  jeans: t('bottom', 'Jeans', 2, 'casual out', 'trousers', ['jean', 'denim pants'], { soft: ['smart'], denim: true }),
  chinos: t('bottom', 'Chinos', 2, 'casual smart out', 'trousers', ['chino', 'khakis']),
  trousers: t('bottom', 'Dress trousers', 2, 'smart out', 'trousers', ['trousers', 'dress pants', 'suit pants', 'pants', 'slacks'], { soft: ['casual'] }),
  'linen-trousers': t('bottom', 'Linen trousers', 1, 'casual smart out', 'wide', ['linen pants']),
  cargos: t('bottom', 'Cargo trousers', 2, 'casual out', 'cargo', ['cargos', 'cargo', 'cargo pants']),
  sweatpants: t('bottom', 'Sweatpants', 3, 'casual gym', 'sweatpants', ['sweatpant', 'joggers', 'track pants', 'trackpants']),
  shorts: t('bottom', 'Shorts', 0, 'casual', 'shorts', ['short', 'chino shorts', 'denim shorts', 'jorts', 'cargo shorts'], { soft: ['out', 'gym'], bare: true }),
  'sport-shorts': t('bottom', 'Sports shorts', 0, 'gym', 'shorts', ['gym shorts', 'running shorts', 'football shorts', 'swim shorts'], { soft: ['casual'], bare: true }),

  overshirt: t('layer', 'Overshirt', 2, 'casual out', 'jacket', ['shacket', 'shirt jacket'], { soft: ['smart'] }),
  'zip-hoodie': t('layer', 'Zip hoodie', 3, 'casual gym', 'ziphoodie', ['zip up hoodie', 'zip up', 'zipper hoodie', 'zipped hoodie']),
  cardigan: t('layer', 'Cardigan', 3, 'casual smart out', 'jacket', []),
  'denim-jacket': t('layer', 'Denim jacket', 3, 'casual out', 'jacket', ['jean jacket', 'jeans jacket'], { denim: true }),
  bomber: t('layer', 'Bomber jacket', 4, 'casual out', 'jacket', ['bomber', 'varsity jacket', 'jacket']),
  'leather-jacket': t('layer', 'Leather jacket', 4, 'casual out', 'jacket', ['biker jacket']),
  blazer: t('layer', 'Blazer', 3, 'smart out', 'blazer', ['suit jacket', 'sport coat']),
  'track-jacket': t('layer', 'Track jacket', 2, 'gym casual', 'jacket', ['windbreaker', 'sports jacket', 'rain jacket', 'raincoat']),
  gilet: t('layer', 'Gilet', 3, 'casual', 'gilet', ['puffer vest', 'body warmer', 'vest'], { soft: ['out', 'smart'] }),
  coat: t('layer', 'Coat', 6, 'casual smart out', 'coat', ['overcoat', 'wool coat', 'trench coat', 'trench', 'peacoat']),
  puffer: t('layer', 'Puffer jacket', 6, 'casual', 'puffer', ['puffer', 'puffer coat', 'parka', 'down jacket'], { soft: ['out', 'gym'] }),

  sneakers: t('shoes', 'Sneakers', 1, 'casual out', 'sneaker', ['sneaker', 'trainers', 'shoes'], { soft: ['smart', 'gym'] }),
  'running-shoes': t('shoes', 'Running shoes', 1, 'gym', 'sneaker', ['runners', 'gym shoes', 'sports shoes', 'football shoes'], { soft: ['casual'] }),
  loafers: t('shoes', 'Loafers', 1, 'smart out casual', 'loafer', ['loafer', 'boat shoes', 'moccasins']),
  'dress-shoes': t('shoes', 'Dress shoes', 1, 'smart', 'loafer', ['oxfords', 'derbies', 'formal shoes'], { soft: ['out'] }),
  boots: t('shoes', 'Boots', 2, 'casual out smart', 'boot', ['boot', 'chelsea boots', 'timberlands']),
  sandals: t('shoes', 'Sandals', 0, 'casual', 'sandal', ['sandal', 'slides', 'flip flops', 'slippers', 'birkenstocks'], { bare: true }),
};

const normal = (s) => ` ${s.toLowerCase().replace(/[^a-z]+/g, ' ').trim()} `;
const index = (table) => Object.entries(table)
  .flatMap(([id, v]) => v.words.map((w) => [normal(w), id]))
  .sort((a, b) => b[0].length - a[0].length);
const TYPE_WORDS = index(TYPES);
const COLOR_WORDS = index(COLORS);
const AS_DENIM = { 'light-blue': 'light-denim', blue: 'mid-denim', navy: 'dark-denim' };

export function parseItem(text) {
  let s = normal(text);
  const typeHit = TYPE_WORDS.find(([w]) => s.includes(w));
  const type = typeHit?.[1] ?? null;
  if (typeHit) s = s.replace(typeHit[0], ' ');
  let color = COLOR_WORDS.find(([w]) => s.includes(w))?.[1] ?? null;
  if (type && TYPES[type].denim) color = AS_DENIM[color] ?? color;
  return { type, color, hex: color && COLORS[color].hex };
}

export const parseList = (text) => text.split(/[,;\n]+|\band\b(?=\s+an?\b)/i)
  .map((s) => s.trim()).filter(Boolean).map((s) => ({ text: s, ...parseItem(s) }));

export const itemName = ({ type, color }) => `${COLORS[color].label} ${TYPES[type].label.toLowerCase()}`;
