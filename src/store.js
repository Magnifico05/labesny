import { COLORS } from './colors.js';
import { TYPES } from './garments.js';

const KEY = 'labesny';
const EMPTY = { items: [], looks: [] };
const PHOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

function cleanItem(i) {
  if (!i || typeof i !== 'object') return null;
  if (typeof i.id !== 'string' || !/^[\w-]{1,64}$/.test(i.id)) return null;
  if (!Object.hasOwn(TYPES, i.type) || !Object.hasOwn(COLORS, i.color)) return null;
  if (typeof i.hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(i.hex)) return null;
  const out = { id: i.id, type: i.type, color: i.color, hex: i.hex };
  if (typeof i.photo === 'string' && PHOTO.test(i.photo)) out.photo = i.photo;
  return out;
}

/** Keeps only well-formed pieces and looks, so a bad file cannot break the page. */
export function cleanBackup(raw) {
  if (!raw || !Array.isArray(raw.items)) throw new Error('Not a Labesny backup');
  const ids = new Set();
  const items = raw.items.map(cleanItem).filter((i) => i && !ids.has(i.id) && ids.add(i.id));
  const looks = (Array.isArray(raw.looks) ? raw.looks : []).map((l) => {
    const top = cleanItem(l?.top);
    const bottom = cleanItem(l?.bottom);
    if (!top || !bottom || typeof l.key !== 'string') return null;
    return { key: l.key, top, bottom, layer: cleanItem(l.layer), shoes: cleanItem(l.shoes) };
  }).filter(Boolean);
  return { items, looks };
}

export function load() {
  try {
    return cleanBackup(JSON.parse(localStorage.getItem(KEY)) ?? EMPTY);
  } catch {
    return structuredClone(EMPTY);
  }
}

/** Returns false when the browser has no room left. */
export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
