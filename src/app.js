import { COLORS, nearestColor } from './colors.js';
import { TYPES, CATEGORIES, parseItem, parseList, itemName } from './garments.js';
import { suggest, pinterestUrl } from './outfits.js';
import { readPhoto } from './photo.js';
import { load, save, cleanBackup } from './store.js';
import { thumb, flatLay } from './art.js';

const $ = (s, root = document) => root.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const icon = (d) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONS = {
  lock: icon('M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3'),
  open: icon('M6 11h12v9H6zM8.5 11V7a3.5 3.5 0 0 1 6.8-1.2'),
  heart: icon('M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z'),
  shuffle: icon('M4 7h3l10 10h3M4 17h3l3-3M14 10l3-3h3M18 4.500l2.500 2.500L18 9.500M18 14.500l2.500 2.500-2.500 2.500'),
  camera: icon('M4 8h4l1.500-2.500h5L16 8h4v11H4zM12 16.500a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400z'),
  out: icon('M8 16 17 7M10 7h7v7'),
};
const OCCASIONS = { casual: 'Casual', smart: 'Smart', gym: 'Gym', out: 'Going out' };
const BASICS = ['white t-shirt', 'black t-shirt', 'grey t-shirt', 'white polo', 'navy polo', 'white long-sleeve tee', 'light blue shirt', 'white shirt', 'grey hoodie', 'black hoodie',
  'light wash jeans', 'mid wash jeans', 'black jeans', 'black sweatpants', 'grey sweatpants', 'beige chinos', 'beige shorts',
  'denim jacket mid wash', 'black bomber jacket', 'black puffer jacket', 'white sneakers', 'black sneakers', 'brown boots', 'black running shoes'].map(parseItem);

let state = load();
let mix = [];
let locked = {};
let seen = new Set();
let shown = { outfits: [], missing: [] };
let editing = null;
let queue = [];
let photoTarget = 'wardrobe';
const month = new Date().getMonth();
let ctx = month >= 4 && month <= 9 ? { season: 'summer', temp: 30, occasion: 'casual' } : { season: 'winter', temp: 14, occasion: 'casual' };

const page = () => ({ '#mix': 'mix', '#wardrobe': 'wardrobe' }[location.hash] ?? 'today');
const listFor = (target) => (target === 'mix' ? mix : state.items);

let toastTimer;
function toast(text, undo) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(text)}</span>${undo ? '<button type="button">Undo</button>' : ''}`;
  el.classList.add('on');
  if (undo) $('button', el).onclick = () => { undo(); el.classList.remove('on'); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), undo ? 7000 : 3500);
}

/** Applies a change to saved data, and backs it out if the browser is full. */
function commit(next) {
  if (!save(next)) {
    toast('No room left in this browser. Remove a few photos and try again.');
    return false;
  }
  state = next;
  return true;
}

function addPieces(target, pieces) {
  const fresh = pieces.map(({ type, color, hex, photo }) => ({ id: uid(), type, color, hex, ...(photo && { photo }) }));
  if (target === 'mix') { mix = [...mix, ...fresh]; return true; }
  seen = new Set();
  return commit({ ...state, items: [...state.items, ...fresh] });
}

/* ---------- views ---------- */

const conditions = () => `
  <form class="conditions" id="conditions">
    <fieldset class="seg"><legend>Season</legend>
      ${['summer', 'winter'].map((s) => `<label><input type="radio" name="season" value="${s}" ${ctx.season === s ? 'checked' : ''}><span>${s === 'summer' ? 'Summer' : 'Winter'}</span></label>`).join('')}
    </fieldset>
    <div class="temp"><label for="temp">Temperature</label><output for="temp" id="temp-out">${ctx.temp}°C</output>
      <input type="range" id="temp" name="temp" min="-5" max="45" value="${ctx.temp}"></div>
    <fieldset class="seg"><legend>Occasion</legend>
      ${Object.entries(OCCASIONS).map(([k, v]) => `<label><input type="radio" name="occasion" value="${k}" ${ctx.occasion === k ? 'checked' : ''}><span>${v}</span></label>`).join('')}
    </fieldset>
  </form>`;

const addForm = (target) => `
  <form class="add" data-add="${target}">
    <label for="add-text">${target === 'mix' ? 'Pieces you’re deciding between' : 'Add clothes'}</label>
    <textarea id="add-text" rows="2" placeholder="light washed jeans, black sweatpants, white polo"></textarea>
    <div class="row"><button class="primary">Add pieces</button>
    <button type="button" class="ghost" data-act="photo" data-target="${target}">${ICONS.camera}Use a photo</button></div>
    <p class="hint">Separate pieces with commas. For photos, use one piece per picture.</p>
  </form>`;

const isSaved = (o) => state.looks.some((l) => l.key === o.key);

function look(o, i, opts = {}) {
  const parts = [['top', o.top], ['layer', o.layer], ['bottom', o.bottom], ['shoes', o.shoes]].filter(([, x]) => x);
  return `<article class="look">
    <div class="stage">${flatLay(o)}</div>
    <div class="about">
      <h3>${esc(itemName(o.top))} with ${esc(itemName(o.bottom).toLowerCase())}</h3>
      ${o.why ? `<p>${esc(o.why)}</p>` : ''}
      <ul class="parts">${parts.map(([cat, x]) => `<li><i style="background:${x.hex}"></i><span>${esc(itemName(x))}</span>
        ${opts.lock ? `<button type="button" class="tiny" data-act="lock" data-cat="${cat}" data-id="${x.id}" aria-pressed="${locked[cat] === x.id}" aria-label="Keep ${esc(itemName(x).toLowerCase())} in every look" data-key="lock-${i}-${cat}">${locked[cat] === x.id ? ICONS.lock : ICONS.open}</button>` : ''}</li>`).join('')}
        ${o.shoeIdea ? `<li class="idea"><i style="background:${o.shoeIdea.hex}"></i><span>Idea: ${esc(itemName(o.shoeIdea).toLowerCase())} (not in your list)</span></li>` : ''}
      </ul>
      <div class="row">
        ${opts.saved ? `<button type="button" class="ghost" data-act="unsave" data-i="${i}">Remove</button>`
    : `<button type="button" class="ghost save" data-act="save" data-i="${i}" data-key="save-${i}" aria-pressed="${isSaved(o)}">${ICONS.heart}${isSaved(o) ? 'Saved' : 'Save look'}</button>`}
        <a class="ghost" href="${esc(pinterestUrl(o, ctx))}" target="_blank" rel="noopener noreferrer">Similar on Pinterest${ICONS.out}</a>
      </div>
    </div></article>`;
}

const notes = (list) => (list.length ? `<ul class="notes">${list.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : '');

function results() {
  const el = $('#results');
  if (!el) return;
  const focus = document.activeElement?.dataset?.key;
  if (page() === 'mix') {
    if (!mix.length) { shown = { outfits: [], missing: [] }; el.innerHTML = '<p class="empty">Add a few tops and bottoms and you’ll see how they pair up, best match first.</p>'; return; }
    shown = suggest(mix, ctx, { ranked: true, strict: false, count: 12 });
    el.innerHTML = `${notes(shown.missing)}${shown.outfits.length ? `<div class="head"><h2>Best match first</h2></div><div class="looks">${shown.outfits.map((o, i) => look(o, i)).join('')}</div>` : ''}`;
  } else {
    if (!state.items.length) { el.innerHTML = '<div class="empty"><p>Your wardrobe is empty. Add what you own and your first looks show up here.</p><a class="primary" href="#wardrobe">Add clothes</a></div>'; return; }
    const holding = Object.keys(locked).length;
    el.innerHTML = `${notes(shown.missing)}${shown.outfits.length ? `<div class="head"><h2>Wear this</h2>
      ${holding ? '<button type="button" class="ghost" data-act="unlock">Unlock all</button>' : ''}
      <button type="button" class="primary shuffle" data-act="shuffle" data-key="shuffle">${ICONS.shuffle}Shuffle</button></div>
      <div class="looks">${shown.outfits.map((o, i) => look(o, i, { lock: true })).join('')}</div>` : ''}`;
  }
  if (focus) $(`[data-key="${focus}"]`)?.focus();
}

function pick() {
  shown = suggest(state.items, ctx, { locked, seen });
  if (shown.outfits.some((o) => seen.has(o.key))) seen = new Set();
  shown.outfits.forEach((o) => seen.add(o.key));
  results();
}

const piece = (x) => `<li><button type="button" class="piece" data-act="edit" data-target="wardrobe" data-id="${x.id}">
  <span class="pic">${x.photo ? `<img src="${x.photo}" alt="">` : thumb(x)}</span><span>${esc(itemName(x))}</span></button></li>`;

function wardrobe() {
  const owned = new Set(state.items.map((i) => i.type + i.color));
  const basics = BASICS.filter((b) => !owned.has(b.type + b.color));
  return `<h1>Wardrobe</h1>
  <div class="split"><div class="side">${addForm('wardrobe')}
    ${basics.length ? `<details ${state.items.length < 6 ? 'open' : ''}><summary>Tap the basics you own</summary><div class="chips">${basics.map((b) => `<button type="button" data-act="basic" data-type="${b.type}" data-color="${b.color}"><i style="background:${b.hex}"></i>${esc(itemName(b))}</button>`).join('')}</div></details>` : ''}
    <details><summary>Backup</summary><p class="hint">Your clothes are stored only in this browser. Save a file to keep them safe or move them to another device.</p>
      <div class="row"><button type="button" class="ghost" data-act="export">Save backup file</button><button type="button" class="ghost" data-act="import">Load backup file</button></div></details>
  </div><div>
  ${state.items.length ? Object.entries(CATEGORIES).map(([cat, label]) => {
    const list = state.items.filter((i) => TYPES[i.type].category === cat);
    return `<section><h2>${label}</h2>${list.length ? `<ul class="grid">${list.map((x) => piece(x)).join('')}</ul>` : '<p class="hint">None yet.</p>'}</section>`;
  }).join('') : '<p class="empty">Nothing here yet. Type a few pieces, use a photo, or tap the basics you own.</p>'}
  ${state.looks.length ? `<section><h2>Saved looks</h2><div class="looks">${state.looks.map((o, i) => look(o, i, { saved: true })).join('')}</div></section>` : ''}
  </div></div>`;
}

function mixPieces() {
  const el = $('#mix-pieces');
  el.innerHTML = mix.length ? `<div class="chips">${mix.map((x) => `<button type="button" data-act="edit" data-target="mix" data-id="${x.id}">${x.photo ? `<img src="${x.photo}" alt="">` : `<i style="background:${x.hex}"></i>`}${esc(itemName(x))}</button>`).join('')}</div>
    <div class="row"><button type="button" class="ghost" data-act="keep-mix">Keep these in my wardrobe</button><button type="button" class="ghost" data-act="clear-mix">Clear</button></div>` : '';
}

function render() {
  const p = page();
  document.querySelectorAll('nav a').forEach((a) => (a.hash === `#${p}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  const main = $('#main');
  if (p === 'wardrobe') main.innerHTML = wardrobe();
  else if (p === 'mix') {
    main.innerHTML = `<h1>Quick mix</h1><div class="split"><div class="side">${addForm('mix')}<div id="mix-pieces"></div>${conditions()}</div><div id="results"></div></div>`;
    mixPieces();
    results();
  } else {
    main.innerHTML = `<h1>What’s it like out?</h1><div class="split"><div class="side">${conditions()}</div><div id="results"></div></div>`;
    pick();
  }
}

/* ---------- editor ---------- */

function openEditor(item, target, extra = {}) {
  editing = { target, item: { ...item }, colors: extra.colors ?? [], sample: extra.sample, title: extra.title };
  drawEditor();
  if (!$('#editor').open) $('#editor').showModal();
}

function drawEditor() {
  const { item, colors, title } = editing;
  const isNew = !item.id;
  const denim = !!(item.type && TYPES[item.type].denim);
  const swatches = Object.values(COLORS).filter((c) => (denim ? true : c.kind !== 'denim'));
  const focus = document.activeElement?.dataset?.key;
  $('#editor').innerHTML = `<form method="dialog" class="edit">
    <h2 id="editor-title">${esc(title ?? (isNew ? 'Check this piece' : itemName(item)))}</h2>
    ${item.photo ? `<div class="shot"><button type="button" data-act="sample" aria-label="Pick the colour from the photo"><img src="${item.photo}" alt="Your photo"></button>
      <div><p>${colors.length ? 'Colours found. Tap the right one, or tap the photo where the fabric shows best.' : 'Pick the colour below.'}</p>
      <div class="found">${colors.map((h, i) => `<button type="button" data-act="found" data-key="f${i}" data-hex="${h}" aria-pressed="${h === item.hex}"><i style="background:${h}"></i>${COLORS[nearestColor(h, { denim })].label}</button>`).join('')}</div></div></div>` : ''}
    <fieldset><legend>What is it?${item.type ? ` <b>${TYPES[item.type].label}</b>` : ''}</legend>
      ${Object.entries(CATEGORIES).map(([cat, label]) => `<p class="sub">${label}</p><div class="chips">${Object.entries(TYPES).filter(([, t]) => t.category === cat).map(([id, t]) => `<button type="button" data-act="type" data-key="t-${id}" data-type="${id}" aria-pressed="${item.type === id}">${t.label}</button>`).join('')}</div>`).join('')}
    </fieldset>
    <fieldset><legend>Colour${item.color ? ` <b>${COLORS[item.color].label}</b>` : ''}</legend>
      <div class="swatches">${swatches.map((c) => `<button type="button" data-act="color" data-key="c-${c.id}" data-color="${c.id}" aria-pressed="${item.color === c.id}" aria-label="${c.label}" title="${c.label}" style="background:${c.hex}"></button>`).join('')}</div>
    </fieldset>
    <div class="row foot"><button type="button" class="primary" data-act="done" ${item.type && item.color ? '' : 'disabled'}>${isNew ? 'Add piece' : 'Save changes'}</button>
      <button type="button" class="ghost" data-act="cancel">${isNew && queue.length ? 'Skip' : 'Cancel'}</button>
      ${isNew ? '' : '<button type="button" class="ghost danger" data-act="delete">Delete</button>'}</div>
  </form>`;
  if (focus) $(`#editor [data-key="${focus}"]`)?.focus();
}

function setHex(hex) {
  const denim = !!(editing.item.type && TYPES[editing.item.type].denim);
  Object.assign(editing.item, { hex, color: nearestColor(hex, { denim }), measured: true });
  drawEditor();
}

function nextInQueue() {
  const next = queue.shift();
  if (next) openEditor(next.item, next.target, next.extra);
  else { $('#editor').close(); editing = null; render(); }
}

function submitText(form) {
  const target = form.dataset.add;
  const box = $('textarea', form);
  const list = parseList(box.value);
  if (!list.length) { box.focus(); return; }
  const ready = list.filter((x) => x.type && x.color);
  if (ready.length && !addPieces(target, ready)) return;
  if (ready.length) toast(ready.length === 1 ? `Added ${itemName(ready[0]).toLowerCase()}` : `Added ${ready.length} pieces`);
  queue = list.filter((x) => !(x.type && x.color)).map((x) => ({
    item: { type: x.type, color: x.color, hex: x.hex }, target,
    extra: { title: `“${x.text.slice(0, 60)}”: ${!x.type && !x.color ? 'what is it?' : x.type ? 'which colour?' : 'what kind of piece?'}` },
  }));
  nextInQueue();
}

/* ---------- actions ---------- */

const actions = {
  shuffle: pick,
  unlock() { locked = {}; results(); },
  lock({ cat, id }) {
    if (locked[cat] === id) delete locked[cat]; else locked[cat] = id;
    results();
    if (locked[cat]) toast('Kept. Shuffle to see more looks with it.');
  },
  save({ i }) {
    const { key, top, bottom, layer, shoes } = shown.outfits[i];
    const bare = (x) => x && { id: x.id, type: x.type, color: x.color, hex: x.hex };
    const had = isSaved({ key });
    const looks = had ? state.looks.filter((l) => l.key !== key) : [...state.looks, { key, top: bare(top), bottom: bare(bottom), layer: bare(layer), shoes: bare(shoes) }];
    if (commit({ ...state, looks })) { results(); toast(had ? 'Look removed' : 'Saved. Find it under Wardrobe.'); }
  },
  unsave({ i }) {
    const before = state;
    if (commit({ ...state, looks: state.looks.filter((_, k) => k !== +i) })) { render(); toast('Look removed', () => { commit(before); render(); }); }
  },
  basic({ type, color }) {
    if (addPieces('wardrobe', [{ type, color, hex: COLORS[color].hex }])) { render(); toast(`Added ${itemName({ type, color }).toLowerCase()}`); }
  },
  photo({ target }) { photoTarget = target; $('#photo-input').click(); },
  edit({ id, target }) { const x = listFor(target).find((i) => i.id === id); if (x) openEditor(x, target); },
  type({ type }) {
    const { item } = editing;
    item.type = type;
    const denim = !!TYPES[type].denim;
    if (item.measured) item.color = nearestColor(item.hex, { denim });
    else if (item.color && !denim && COLORS[item.color].kind === 'denim') { item.color = null; item.hex = null; }
    drawEditor();
  },
  color({ color }) { Object.assign(editing.item, { color, hex: COLORS[color].hex, measured: false }); drawEditor(); },
  found({ hex }) { setHex(hex); },
  sample(_, e) {
    if (!editing.sample || !e.detail) return; // keyboard users choose from the swatches
    const r = $('img', e.target.closest('button')).getBoundingClientRect();
    setHex(editing.sample((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height));
  },
  done() {
    const { item, target } = editing;
    const { measured, ...clean } = item;
    if (clean.id) {
      const swap = (list) => list.map((x) => (x.id === clean.id ? clean : x));
      if (target === 'mix') mix = swap(mix);
      else if (!commit({ ...state, items: swap(state.items) })) return;
    } else {
      if (!addPieces(target, [clean])) return;
      toast(`Added ${itemName(clean).toLowerCase()}`);
    }
    nextInQueue();
  },
  cancel: nextInQueue,
  delete() {
    const { item, target } = editing;
    const beforeMix = mix;
    const before = state;
    if (target === 'mix') mix = mix.filter((x) => x.id !== item.id);
    else {
      commit({ ...state, items: state.items.filter((x) => x.id !== item.id) });
      for (const c of Object.keys(locked)) if (locked[c] === item.id) delete locked[c];
    }
    nextInQueue();
    toast(`Deleted ${itemName(item).toLowerCase()}`, () => { mix = beforeMix; if (target !== 'mix') commit(before); render(); });
  },
  'keep-mix'() {
    const have = new Set(state.items.map((i) => i.type + i.color));
    const fresh = mix.filter((x) => !have.has(x.type + x.color));
    if (!fresh.length) return toast('These are already in your wardrobe.');
    if (addPieces('wardrobe', fresh)) toast(`Added ${fresh.length} to your wardrobe`);
  },
  'clear-mix'() { const before = mix; mix = []; render(); toast('Cleared', () => { mix = before; render(); }); },
  export() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
    a.download = 'labesny-backup.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  import() { $('#backup-input').click(); },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (el) actions[el.dataset.act]?.(el.dataset, e);
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.dataset.add) submitText(e.target);
});
document.addEventListener('input', (e) => {
  if (e.target.name === 'temp') { ctx.temp = +e.target.value; $('#temp-out').textContent = `${ctx.temp}°C`; }
});
document.addEventListener('change', (e) => {
  const { name, value } = e.target;
  if (!e.target.closest('#conditions')) return;
  if (name === 'season') {
    ctx.season = value;
    ctx.temp = value === 'summer' ? 30 : 14;
    $('#temp').value = ctx.temp;
    $('#temp-out').textContent = `${ctx.temp}°C`;
  } else if (name === 'occasion') ctx.occasion = value;
  seen = new Set();
  if (page() === 'mix') results(); else pick();
});
$('#editor').addEventListener('cancel', (e) => { e.preventDefault(); nextInQueue(); });

$('#photo-input').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const { photo, colors, sample } = await readPhoto(file);
    const hex = colors[0] ?? null;
    openEditor({ type: null, color: hex && nearestColor(hex), hex, photo, measured: true }, photoTarget, { colors, sample, title: 'What’s in the photo?' });
  } catch {
    toast('That picture couldn’t be opened. Try a JPG or PNG, or a screenshot of it.');
  }
});
$('#backup-input').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const next = cleanBackup(JSON.parse(await file.text()));
    const before = state;
    if (commit(next)) { locked = {}; seen = new Set(); render(); toast(`Loaded ${next.items.length} pieces`, () => { commit(before); render(); }); }
  } catch {
    toast('That isn’t a Labesny backup file. Nothing was changed.');
  }
});

addEventListener('hashchange', () => { $('#toast').classList.remove('on'); render(); scrollTo(0, 0); $('#main').focus({ preventScroll: true }); });
render();

navigator.storage?.persist?.(); // ask the browser not to clear the wardrobe
navigator.serviceWorker?.register('sw.js').catch(() => {}); // offline use is a bonus, never a blocker
