// kind: neutral goes with everything, denim acts like a neutral, muted is an easy colour, bright is a statement.
const rows = [
  ['white', 'White', '#f7f7f4', 'neutral'],
  ['cream', 'Cream', '#efe6d0', 'neutral', 'off white', 'offwhite', 'ivory', 'ecru'],
  ['beige', 'Beige', '#d6c3a1', 'neutral', 'sand', 'stone', 'nude'],
  ['camel', 'Camel', '#b98d5a', 'neutral', 'tan', 'light brown'],
  ['khaki', 'Khaki', '#a99a6f', 'neutral'],
  ['brown', 'Brown', '#6b4630', 'neutral', 'chocolate', 'dark brown'],
  ['light-grey', 'Light grey', '#c3c6c8', 'neutral', 'light gray', 'silver'],
  ['grey', 'Grey', '#85898c', 'neutral', 'gray'],
  ['charcoal', 'Charcoal', '#3d4145', 'neutral', 'dark grey', 'dark gray'],
  ['black', 'Black', '#17181a', 'neutral'],
  ['navy', 'Navy', '#1f2b46', 'neutral', 'navy blue', 'dark blue'],
  ['olive', 'Olive', '#5c6138', 'neutral', 'olive green', 'army green'],
  ['light-denim', 'Light wash', '#a3bdd3', 'denim', 'light washed', 'lightwash', 'light denim', 'bleached'],
  ['mid-denim', 'Mid wash', '#5c7fa5', 'denim', 'mid washed', 'medium wash', 'medium washed', 'blue wash'],
  ['dark-denim', 'Dark wash', '#2c3f5c', 'denim', 'dark washed', 'darkwash', 'dark denim', 'indigo'],
  ['light-blue', 'Light blue', '#a9cdea', 'muted', 'baby blue', 'sky blue'],
  ['blue', 'Blue', '#2e62b5', 'bright', 'royal blue', 'cobalt'],
  ['teal', 'Teal', '#1d7474', 'muted', 'petrol', 'turquoise'],
  ['green', 'Green', '#2f7d4a', 'bright'],
  ['forest', 'Forest green', '#23452f', 'muted', 'dark green', 'forest', 'bottle green'],
  ['sage', 'Sage', '#a3b198', 'muted', 'sage green', 'light green'],
  ['mint', 'Mint', '#b5e0c8', 'muted'],
  ['yellow', 'Yellow', '#f0cf4a', 'bright'],
  ['mustard', 'Mustard', '#c7962c', 'muted'],
  ['orange', 'Orange', '#e2762f', 'bright'],
  ['rust', 'Rust', '#a54a2a', 'muted', 'terracotta', 'burnt orange'],
  ['red', 'Red', '#c0272d', 'bright'],
  ['burgundy', 'Burgundy', '#5f1c2b', 'muted', 'maroon', 'wine', 'dark red'],
  ['pink', 'Pink', '#f0b3c0', 'muted', 'light pink', 'baby pink'],
  ['hot-pink', 'Hot pink', '#dd3f83', 'bright', 'fuchsia'],
  ['lilac', 'Lilac', '#bda9dc', 'muted', 'lavender', 'light purple'],
  ['purple', 'Purple', '#5e3b86', 'bright'],
];

export const COLORS = Object.fromEntries(rows.map(([id, label, hex, kind, ...aliases]) =>
  [id, { id, label, hex, kind, words: [label.toLowerCase(), ...aliases], lab: toLab(hex) }]));

export function toLab(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92;
  });
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export function nearestColor(hex, { denim = false } = {}) {
  const lab = toLab(hex);
  const pool = Object.values(COLORS).filter((c) => denim
    ? c.kind === 'denim' || ['white', 'cream', 'beige', 'light-grey', 'grey', 'charcoal', 'black', 'brown'].includes(c.id)
    : c.kind !== 'denim');
  return pool.reduce((a, b) => (distance(lab, b.lab) < distance(lab, a.lab) ? b : a)).id;
}
