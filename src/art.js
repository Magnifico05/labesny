import { toLab } from './colors.js';
import { TYPES } from './garments.js';

// Each drawing: b = body shapes, l = seam lines, d = darker details. Upper pieces 200x200, bottoms 200x240, shoes 200x110.
const TEE = 'M70 22 Q100 42 130 22 L160 34 L190 78 L160 96 L150 82 L152 182 Q100 188 48 182 L50 82 L40 96 L10 78 L40 34Z';
const LONG = 'M70 22 Q100 40 130 22 L156 32 Q168 42 173 70 L192 168 L168 174 L150 92 L152 182 Q100 188 48 182 L50 92 L32 174 L8 168 L27 70 Q32 42 44 32Z';
const TROUSER = 'M58 12 H142 L158 230 L112 232 L101 84 H99 L88 232 L42 230Z';
const cuffs = 'M10 159 L34 165 M190 159 L166 165';
const legs = 'M57 28 H143 M100 28 V84 M62 28 Q64 50 54 56 M138 28 Q136 50 146 56';

const ART = {
  tee: { b: [TEE], l: ['M66 24 Q100 52 134 24', 'M50 82 L48 62 M150 82 L152 62'] },
  long: { b: [LONG], l: ['M66 24 Q100 50 134 24', cuffs] },
  sweater: { b: [LONG], l: ['M66 24 Q100 52 134 24', cuffs, 'M48 170 Q100 176 152 170'] },
  polo: { b: [TEE, 'M70 22 L60 34 L88 58 L100 40 L112 58 L140 34 L130 22 Q100 40 70 22Z'], l: ['M100 42 V84 M92 54 V84 H108 V54', 'M16 72 L44 89 M184 72 L156 89'] },
  shirt: { b: [LONG, 'M70 20 L60 34 L86 60 L100 40 L114 60 L140 34 L130 20 Q100 38 70 20Z'], l: ['M100 42 V184', cuffs, 'M116 84 H138 V108 L127 114 L116 108Z'], dots: [[100, 70], [100, 98], [100, 126], [100, 154]] },
  turtle: { b: [LONG, 'M74 8 H126 L130 32 Q100 46 70 32Z'], l: [cuffs, 'M48 170 Q100 176 152 170'] },
  hoodie: { b: [LONG, 'M64 32 Q66 4 100 4 Q134 4 136 32 Q118 60 100 62 Q82 60 64 32Z'], d: ['M80 26 Q100 12 120 26 Q114 46 100 50 Q86 46 80 26Z'], l: [cuffs, 'M66 160 L78 122 H122 L134 160Z', 'M92 58 V88 M108 58 V84', 'M48 171 Q100 177 152 171'] },
  tank: { b: ['M66 16 H80 Q82 56 100 56 Q118 56 120 16 H134 Q132 66 152 80 V182 Q100 188 48 182 V80 Q68 66 66 16Z'], l: ['M74 16 Q76 64 100 64 Q124 64 126 16'] },
  jacket: { b: [LONG, 'M70 20 L58 36 L84 58 L100 42 L116 58 L142 36 L130 20 Q100 36 70 20Z'], l: ['M100 42 V184', cuffs, 'M62 84 H88 V106 H62Z M112 84 H138 V106 H112Z', 'M48 168 Q100 174 152 168'], dots: [[106, 74], [106, 100], [106, 126], [106, 152]] },
  ziphoodie: { b: [LONG, 'M64 32 Q66 4 100 4 Q134 4 136 32 Q118 60 100 62 Q82 60 64 32Z'], d: ['M80 26 Q100 12 120 26 Q114 46 100 50 Q86 46 80 26Z'], l: ['M98 62 V184 M102 62 V184', cuffs, 'M60 160 L74 126 H92 M140 160 L126 126 H108', 'M48 171 Q100 177 152 171'] },
  blazer: { b: [LONG], d: ['M80 24 L100 108 L120 24 Q100 36 80 24Z'], l: ['M100 108 V184', 'M80 24 L62 50 L74 56 L66 64 L100 108 L134 64 L126 56 L138 50 L120 24', 'M62 134 H86 M114 134 H138 M116 86 H134', cuffs], dots: [[108, 120], [108, 142]] },
  gilet: { b: ['M72 14 H128 L146 32 Q140 66 154 84 V180 Q100 188 46 180 V84 Q60 66 54 32Z'], l: ['M100 14 V184', 'M50 62 Q100 70 150 62 M46 92 Q100 100 154 92 M46 122 Q100 130 154 122 M46 152 Q100 160 154 152'] },
  puffer: { b: ['M72 10 H128 L156 30 Q172 42 178 72 L194 164 L166 172 L152 100 L154 180 Q100 190 46 180 L48 100 L34 172 L6 164 L22 72 Q28 42 44 30Z'], l: ['M100 10 V184', 'M72 10 L74 32 H126 L128 10', 'M42 62 Q100 72 158 62 M48 92 Q100 102 152 92 M48 122 Q100 132 152 122 M47 152 Q100 162 153 152', 'M18 100 L44 106 M12 132 L40 140 M182 100 L156 106 M188 132 L160 140'] },
  coat: { b: ['M74 8 Q100 18 126 8 L154 20 Q166 28 170 52 L186 138 L164 144 L150 78 L160 196 H40 L50 78 L36 144 L14 138 L30 52 Q34 28 46 20Z'], d: ['M80 10 L98 74 L120 10 Q100 18 80 10Z'], l: ['M80 10 L60 36 L98 82 L140 36 L120 10', 'M98 74 V196', 'M56 126 H82 M116 126 H142'], dots: [[110, 92], [110, 118], [110, 144]] },
  trousers: { b: [TROUSER], l: [legs] },
  wide: { b: ['M60 12 H140 L170 230 L114 232 L101 88 H99 L86 232 L30 230Z'], l: [legs] },
  cargo: { b: ['M56 12 H144 L166 230 L112 232 L101 88 H99 L88 232 L34 230Z'], l: [legs, 'M46 112 L74 114 L72 150 L43 148Z M154 112 L126 114 L128 150 L157 148Z M46 122 L73 124 M154 122 L127 124'] },
  sweatpants: { b: ['M56 12 H144 Q160 90 152 206 L148 232 H118 L114 206 L101 90 H99 L86 206 L82 232 H52 L48 206 Q40 90 56 12Z'], l: ['M54 30 H146 M48 208 H86 M114 208 H152', 'M95 30 V56 M105 30 V52', 'M58 32 Q60 56 50 66 M142 32 Q140 56 150 66'] },
  shorts: { b: ['M52 12 H148 L168 134 L108 142 L101 82 H99 L92 142 L32 134Z'], l: ['M50 28 H150 M100 28 V82', 'M58 28 Q60 50 46 58 M142 28 Q140 50 154 58', 'M34 125 L91 133 M166 125 L109 133'] },
  sneaker: { b: ['M22 78 V38 Q24 22 42 26 Q56 38 74 28 L88 22 L132 52 Q174 58 182 78Z'], sole: 'M18 76 H184 Q188 94 176 94 H28 Q16 94 18 76Z', l: ['M88 40 L100 30 M102 48 L113 39 M116 56 L126 47', 'M22 54 Q44 58 48 76', 'M140 54 Q136 66 142 76'] },
  loafer: { b: ['M20 80 V48 Q24 38 38 42 Q60 58 88 44 Q128 48 160 60 Q182 68 184 82Z'], sole: 'M18 80 H186 V88 H60 V94 H18Z', l: ['M88 44 Q108 60 96 80', 'M110 47 Q128 60 118 80'] },
  boot: { b: ['M34 80 V6 H92 Q90 40 104 48 Q160 50 178 80Z'], sole: 'M30 78 H182 V92 H76 V98 H30Z', l: ['M60 6 V46 Q72 54 84 46 V6', 'M34 16 H92'] },
  sandal: { b: ['M52 74 Q70 26 116 32 Q144 40 150 74 L122 74 Q112 52 92 54 Q80 58 78 74Z'], sole: 'M16 72 Q100 80 186 72 Q190 92 172 92 H30 Q14 92 16 72Z', l: ['M66 50 L82 62 M134 46 L118 60'] },
};

export function garment(item) {
  const a = ART[TYPES[item.type].art];
  const l = toLab(item.hex)[0];
  const line = l < 40 ? '#ffffff' : '#10191a';
  const op = l < 40 ? 0.42 : 0.45;
  const path = (d, extra) => `<path d="${d}" ${extra}/>`;
  return `<g stroke="${line}" stroke-opacity="${op}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    ${a.b.map((d) => path(d, `fill="${item.hex}"`)).join('')}
    ${(a.d ?? []).map((d) => path(d, 'fill="#000" fill-opacity=".28"')).join('')}
    ${a.sole ? path(a.sole, `fill="${l > 75 ? '#fdfdfb' : l < 40 ? '#2b2e30' : '#e9e4d8'}"`) : ''}
    ${a.l.map((d) => path(d, 'fill="none"')).join('')}
    ${(a.dots ?? []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${line}" fill-opacity=".5" stroke="none"/>`).join('')}
  </g>`;
}

const BOX = { top: '0 0 200 200', layer: '0 0 200 200', bottom: '0 0 200 240', shoes: '0 0 200 110' };
export const thumb = (item) => `<svg viewBox="${BOX[TYPES[item.type].category]}" aria-hidden="true">${garment(item)}</svg>`;

/** The whole outfit laid out flat. */
export function flatLay(o) {
  const at = (item, x, y, s, r = 0) => (item ? `<g transform="translate(${x} ${y}) scale(${s}) rotate(${r} 100 100)">${garment(item)}</g>` : '');
  const pair = (item, x, y, s) => at(item, x + 14, y - 26, s) + at(item, x, y, s);
  const shoes = o.shoes ?? o.shoeIdea;
  const shoeArt = shoes ? `<g ${o.shoes ? '' : 'opacity=".45"'}>${pair(shoes, 14, 336, 0.62)}</g>` : '';
  return `<svg class="lay" viewBox="0 0 360 420" aria-hidden="true">${o.layer
    ? at(o.bottom, 160, 172, 0.98) + at(o.layer, 2, 30, 0.98, -5) + at(o.top, 166, 4, 0.9, 3)
    : at(o.bottom, 146, 172, 0.98) + at(o.top, 62, 6, 1.0, -3)}${shoeArt}</svg>`;
}
