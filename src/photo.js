import { toLab, distance } from './colors.js';

const toHex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

// Groups similar pixels; returns groups from heaviest to lightest.
function group(pixels, radius) {
  const bins = new Map();
  for (const p of pixels) {
    const key = p.rgb.map((v) => v >> 4).join();
    const b = bins.get(key) ?? { w: 0, sum: [0, 0, 0] };
    b.w += p.w;
    p.rgb.forEach((v, i) => { b.sum[i] += v * p.w; });
    bins.set(key, b);
  }
  const groups = [];
  for (const b of [...bins.values()].sort((a, c) => c.w - a.w)) {
    const hex = toHex(b.sum.map((v) => v / b.w));
    const lab = toLab(hex);
    const near = groups.find((g) => distance(g.lab, lab) < radius);
    if (near) near.w += b.w;
    else groups.push({ hex, lab, w: b.w });
  }
  return groups.sort((a, c) => c.w - a.w);
}

/** Up to three likely garment colours, best first. Assumes one piece, roughly centred. */
export function dominantColors({ data, width, height }) {
  const pixels = [];
  const border = [];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    if (data[i + 3] < 128) continue;
    const d = Math.hypot((x / width - 0.5) * 2, (y / height - 0.5) * 2);
    const p = { rgb: [data[i], data[i + 1], data[i + 2]], w: Math.max(0.05, 1 - d) };
    pixels.push(p);
    if (x < width * 0.06 || y < height * 0.06 || x >= width * 0.94 || y >= height * 0.94) border.push({ ...p, w: 1 });
  }
  if (!pixels.length) return [];

  let garment = pixels;
  const edge = group(border, 14);
  if (edge.length && edge[0].w > border.length * 0.45) {
    const kept = pixels.filter((p) => distance(toLab(toHex(p.rgb)), edge[0].lab) > 14);
    // Too little left means the piece matches its background (white tee on white), so keep everything.
    if (kept.length > pixels.length * 0.12) garment = kept;
  }
  const groups = group(garment, 16);
  return groups.filter((g, i) => i === 0 || g.w > groups[0].w * 0.08).slice(0, 3).map((g) => g.hex);
}

/** Reads a picked image in the browser: small copy to keep, colours, and a sampler for taps. */
export async function readPhoto(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const draw = (max) => {
    const k = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bitmap.width * k));
    c.height = Math.max(1, Math.round(bitmap.height * k));
    const g = c.getContext('2d', { willReadFrequently: true });
    return { c, g };
  };
  const small = draw(110);
  small.g.drawImage(bitmap, 0, 0, small.c.width, small.c.height);
  const pixels = small.g.getImageData(0, 0, small.c.width, small.c.height);
  const keep = draw(320);
  keep.g.fillStyle = '#fff';
  keep.g.fillRect(0, 0, keep.c.width, keep.c.height);
  keep.g.drawImage(bitmap, 0, 0, keep.c.width, keep.c.height);
  bitmap.close();
  return {
    photo: keep.c.toDataURL('image/jpeg', 0.75),
    colors: dominantColors(pixels),
    sample(fx, fy) {
      const x = Math.min(keep.c.width - 5, Math.max(0, Math.round(fx * keep.c.width) - 2));
      const y = Math.min(keep.c.height - 5, Math.max(0, Math.round(fy * keep.c.height) - 2));
      const d = keep.g.getImageData(Math.max(0, x), Math.max(0, y), 5, 5).data;
      const sum = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += d[i + c] / 25;
      return toHex(sum);
    },
  };
}
