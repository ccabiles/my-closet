// Loads saved data, brings older data up to date, and opens the app.
const show = v => {
  view = v; for (const s of ['today', 'closet', 'outfit', 'looks']) $(s).hidden = s !== v; for (const b of $('tabs').children) b.dataset.view === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  document.querySelector('h1').textContent = { today: 'Today', closet: 'My closet', outfit: 'Outfit', looks: 'Looks' }[v]; document.body.dataset.view = v; drawTip(); if (v === 'today') drawToday(); else if (v === 'closet') drawCloset(); else if (v === 'outfit') { sel = null; drawOutfit(true); } else drawLooks();
};
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) { if (b.dataset.view === 'closet' && view === 'closet') only = ''; show(b.dataset.view); scrollTo(0, 0); } };
$('addBtn').onclick = () => openEditor();
for (const d of document.querySelectorAll('dialog.sheet')) d.addEventListener('click', e => { if (e.target === d && d.id !== 'editor' && e.clientY < d.getBoundingClientRect().top) d.close(); });
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; if (view === 'closet') drawCloset(); } });
const load = async () => { items = (await run('items', 'readonly', o => o.getAll()) || items).sort((a, b) => (b.made || 0) - (a.made || 0)); looks = (await run('looks', 'readonly', o => o.getAll()) || looks).sort((a, b) => b.made - a.made); fit = tidyFit(await kv('fit') || fit); for (const l of looks) { l.fit = tidyFit(l.fit); l.worn ||= []; } heads = tidyHeads(await kv('heads')); drafts = tidyDrafts(await kv('drafts')); sections = tidySections(await kv('sections')); if (db && !await kv('groups')) { if (await regroup(items.map(i => i.id), sections)) await kv('sections', sections); await kv('groups', 1); } shape = { ...shape, ...await kv('shape') }; if (!shape.kind) { shape.kind = items.some(i => !i.sample) ? 'w' : 'auto'; await kv('shape', shape); } await upgrade(); await loadToday(); await measureAll(); look0 = tidyStyle(await kv('style') || {}, look0); applyStyle(); };
// Hats and jewelry used to be filed under Extras. This moves them to their own places, once, and sections that were filled by Extras keep them.
const regroup = async (ids, secs) => {
  let n = 0; const all = await run('items', 'readonly', o => o.getAll()) || [];
  for (const i of all) if (i.cat === 'extra' && ids.includes(i.id)) { const c = groupOf(i); if (!c) continue; for (const s of secs) if (s.rule.cat === 'extra' && inSec(s, i)) s.ids.push(i.id); i.cat = c; await put('items', i); const j = byId(i.id); if (j) j.cat = c; n++; }
  for (const d of drafts) if (d.cat === 'extra') d.cat = groupOf(d) || d.cat; return n;
};
// Adds what newer versions need to pieces saved by older ones. It only fills gaps, and never changes what she entered.
const upgrade = async () => { for (const i of items) { let ch = false; if (i.sample && i.seasons === undefined) { Object.assign(i, unTag(i.id.slice(2))); ch = true; } if (i.sample && i.who === undefined) { i.who = whoOf(i.id.slice(2)); ch = true; } if (i.cat === 'bottom' && i.waist === undefined) { i.waist = await waistOf(i).catch(() => .62); ch = true; } if (ch) await put('items', i); } };
const AI = ['ai/clothes3.js', 'ai/body.bin', 'ai/ort.js', 'ai/engine.bin', 'ai/model-0.bin', 'ai/model-1.bin', 'ai/kind.bin'];
const seed = () => SAMPLES.map(([c, k, name, color], n) => ({ id: 's-' + k, cat: c, name, color, sample: true, front: `img/${k}.webp`, back: NOBACK.includes(k) ? null : `img/${k}-back.webp`, ratio: RATIO[k], worn: [], made: -n, who: whoOf(k), ...unTag(k) }));
// Phones still playing with the full first set of samples get the newer ones too. Any other closet is left as it is.
const moreSamples = async () => {
  const had = { 1: 24, 2: 38 }[await kv('seeded')]; if (!had) return; const all = seed(), old = items.filter(i => all.some(s => s.id === i.id));
  if (items.length === had && old.length === had && items.every(i => i.sample)) { items = all.map(s => { const o = byId(s.id); return o ? { ...o, made: s.made } : s; }); for (const i of items) await put('items', i); await upgrade(); await measureAll(); }
  await kv('seeded', 3);
};
(async () => {
  try { db = await openDb(); await load(); if (!await kv('seeded')) { items = seed(); for (const i of items) await put('items', i); await upgrade(); await measureAll(); await kv('seeded', 3); await kv('groups', 1); } else await moreSamples(); }
  catch (e) { console.error(e); db = null; items = seed(); await upgrade(); await measureAll(); }
  const old = await kv('opened').catch(() => 0); kv('opened', 1)?.catch?.(() => {}); if (db) tipSeen = !!await kv('tipMulti').catch(() => 1); drawCount(); show(old ? 'today' : 'closet');
  if (!framed && 'serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(async () => {
    // Keep the cutout tool on the phone too, so adding clothes works offline.
    const c = await caches.open('closet-ai-1'); await c.delete('ai/worker.js'); await c.delete('ai/clothes.js'); await c.delete('ai/clothes2.js'); for (const f of AI) if (!await c.match(f)) await c.add(f);
  }).catch(e => console.warn('offline copy', e));
})();
// Coming back to the app on a new day brings new picks.
document.addEventListener('visibilitychange', () => { if (!document.hidden && view === 'today' && !document.querySelector('dialog[open]')) drawToday(); });
