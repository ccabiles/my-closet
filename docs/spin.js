// Turns the dressed figure around, by a drag or the turn button, to show the whole outfit from behind.
const TURN = f => `<button type="button" class="turnbtn" aria-label="Turn around" data-fit="${esc(JSON.stringify(f))}"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 13.700-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.700 5.600L4 15.500M4 20v-4.500h4.500"/></svg></button>`;
// Seen from behind, left and right swap. A back photo is used where there is one, otherwise the front is mirrored.
const FRONTONLY = /necklace|pendant|brooch|choker|locket/i;
const behind = f => {
  const { who, feet, arms, list } = layout(f), flipX = (x, w) => BW - x - w, turned = a => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, k === 'cut' || k === 'gap' ? v : [BW - v[0], v[1]]]));
  return { who, feet: [feet[1], feet[0]], arms: arms && { ...arms, l: turned(arms.r), r: turned(arms.l) }, list: list.filter(p => !(p.slot === 'extra' && (['eyes', 'tie'].includes(kindOf(p.it)) || FRONTONLY.test(p.it.name)))).map(p => ({ ...p, x: flipX(p.x, p.w), rot: p.rot ? -p.rot : 0, ...(p.slot === 'extra' && kindOf(p.it) === 'neck' ? { h: p.h * .17, crop: [0, 0, 1, .17] } : {}), open: false, src: p.pair ? undefined : p.it.back || p.it.front, flip: !p.pair && !p.it.back, pair: p.pair && [...p.pair].reverse().map(s => ({ ...s, x: flipX(s.x, s.w), flip: !s.flip })) })) };
};
const figureBack = (who, feet, arms) => { const p = figurePaths(who, feet), me = headFor(who), skin = skinOf(who); return `<svg class="figure" viewBox="0 0 ${BW} ${BH}"><path d="${me ? '' : p.head}${p.left}${p.right}" class="f1"${skin ? ` style="fill:${skin}"` : ''}/>${armSvg(arms, skin)}<path d="${me ? '' : p.face}${p.right}" class="f2"/></svg>${me ? `<img class="myhead nape" data-nape="${who}" alt="" style="left:${(BW - headBox(who).x - headBox(who).w) / BW * 100}%;width:${headBox(who).w / BW * 100}%">` : ''}`; };
// The back of someone's own head: the outline of the photo, filled with the colour of their hair.
const napes = new Map(), nape = async who => {
  const h = headFor(who); if (!h) return ''; if (napes.has(h.img)) return napes.get(h.img);
  const c = await Cutout.load(h.img), x = c.getContext('2d', { willReadFrequently: true }), w = c.width, S = w / HS, im = x.getImageData(0, 0, w, c.height), d = im.data, px = []; let from = -1;
  for (let y = 0; y < HCY * S; y++) for (let i = (CX - HX - 3) * S | 0; i < (CX - HX + 3) * S; i++) { const j = (y * w + i) * 4; if (d[j + 3] < 230) continue; if (from < 0) from = y; if (y < from + 1.6 * S) px.push([d[j], d[j + 1], d[j + 2]]); }
  const tone = px.length ? [0, 1, 2].map(k => px.map(p => p[k]).sort((a, b) => a - b)[px.length >> 1]) : [90, 70, 60], jaw = (HCY + 8.5) * S, long = h.hair > 0;
  for (let y = 0; y < c.height; y++) { let a = -1, b = -1; for (let i = 0; i < w; i++) if (d[(y * w + i) * 4 + 3] > 40) { if (a < 0) a = i; b = i; }
    const end = long ? (HCY + 5 + h.hair) * S : jaw + 1; if (y > jaw - 4 * S && !long && a >= 0) { const r = 7.4 * S * Math.sqrt(Math.max(0, 1 - ((y - (jaw - 4 * S)) / (4.6 * S)) ** 2)), m = (CX - HX) * S; a = Math.max(a, m - r); b = Math.min(b, m + r); }
    for (let i = 0; i < w; i++) { const j = (y * w + i) * 4, on = a >= 0 && i >= a && i <= b && y < end; if (!on) { d[j + 3] = 0; continue; } const u = (i - a) / (b - a || 1) - .5, strand = Math.sin(i / S * 7 + Math.sin(y / S * .35) * 1.3) * .045, q = 1.1 - u * u * 1.5 + strand; if (i > a + 1 && i < b - 1) d[j + 3] = 255; for (let k = 0; k < 3; k++) d[j + k] = Math.min(255, tone[k] * q); } }
  x.putImageData(im, 0, 0); const u = c.toDataURL(); napes.set(h.img, u); return u;
};
const spins = new WeakMap(); let noted = '';
const spinOf = stage => {
  const front = stage.querySelector('.board:not(.behind)'); let s = spins.get(stage); if (s && s.front === front && s.back.isConnected) return s; if (s) cancelAnimationFrame(s.raf);
  const f = tidyFit(JSON.parse(stage.querySelector('.turnbtn').dataset.fit)), t = document.createElement('template'); t.innerHTML = board(f, 'span', false, behind(f), true); const back = t.content.firstElementChild; front.after(back);
  const n = back.querySelector('[data-nape]'); if (n) nape(n.dataset.nape).then(u => { n.src = u; }).catch(e => console.warn('nape', e));
  s = { stage, front, back, f, a: 0, v: 0, to: 0, raf: 0, hold: false }; spins.set(stage, s); poseBody(s); return s;
};
// A body is about a third as deep as it is wide, so the figure narrows as it turns but never goes flat.
const poseBody = s => { const r = s.a * Math.PI / 180, c = Math.cos(r), n = Math.sin(r), w = Math.hypot(c, .36 * n), k = lim(c / .3 + .5, 0, 1), t = `perspective(1400px) rotateY(${(n * c * 26).toFixed(1)}deg) scaleX(${w.toFixed(3)})`; s.front.style.transform = s.back.style.transform = Math.abs(n) < .002 ? '' : t; s.front.style.opacity = k; s.back.style.opacity = 1 - k; s.front.style.visibility = k ? '' : 'hidden'; s.back.style.visibility = k < 1 ? 'visible' : 'hidden'; s.stage.classList.toggle('isback', k < .5); };
const isBack = s => Math.cos(s.to * Math.PI / 180) < 0;
const spinTick = s => { if (!s.front.isConnected) return; s.raf = 0; if (!s.hold) { s.v = (s.v + (s.to - s.a) * .022) * .84; s.a += s.v; } poseBody(s); if (s.hold) return; if (Math.abs(s.to - s.a) > .15 || Math.abs(s.v) > .05) s.raf = requestAnimationFrame(() => spinTick(s)); else { s.a = s.to = ((s.to % 360) + 360) % 360; s.v = 0; poseBody(s); if (isBack(s)) noteBack(s); } };
const spinTo = (s, to) => { s.to = to; s.hold = false; sound('turn'); if (calm) { s.a = to; s.v = 0; } if (!s.raf) s.raf = requestAnimationFrame(() => spinTick(s)); };
// Says once for each outfit which pieces have no back photo.
const noteBack = s => { const l = idsOf(s.f).map(byId).filter(i => i && !i.sample && !i.back && ['jacket', 'top', 'dress', 'bottom'].includes(i.cat)), k = l.map(i => i.id).join(); if (!l.length || k === noted) return; noted = k; toast(`${l.length > 1 ? `${l.length} pieces have` : `${l[0].name} has`} no back photo, so the front is shown. Add one with Edit.`); };
addEventListener('click', e => { const b = e.target.closest?.('.turnbtn'); if (!b) return; e.stopPropagation(); e.preventDefault(); const s = spinOf(b.closest('.stage')); spinTo(s, (Math.round(s.to / 180) + 1) * 180); }, true);
{ let g = null, skip = false;
  addEventListener('pointerdown', e => { skip = false; const st = e.target.closest?.('.stage'); g = null; if (!st || !st.querySelector(':scope > .turnbtn') || st.closest('.deck') || e.target.closest('.turnbtn, .piece.sel') || e.button) return; g = { st, x: e.clientX, y: e.clientY, at: e.clientX, v: 0, id: e.pointerId, s: null }; });
  addEventListener('pointermove', e => { if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x; if (!g.s) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - g.y)) return; g.s = spinOf(g.st); g.s.hold = true; g.at = e.clientX; } const d = e.clientX - g.at; g.at = e.clientX; g.v = g.v * .5 + d * .5; g.s.a += d * .85; g.s.to = g.s.a; poseBody(g.s); });
  const up = () => { if (g?.s) { skip = true; g.s.v = lim(g.v, -14, 14); spinTo(g.s, Math.round((g.s.a + g.v * 7) / 180) * 180); setTimeout(() => { skip = false; }, 80); } g = null; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  // A drag never counts as a tap, and a tap on the back turns it to the front again.
  addEventListener('click', e => { if (skip) { skip = false; e.stopPropagation(); e.preventDefault(); return; } const st = e.target.closest?.('.stage.isback'); if (st && !e.target.closest('.turnbtn')) { const s = spins.get(st); if (!s) return; e.stopPropagation(); e.preventDefault(); spinTo(s, (Math.round(s.to / 180) + 1) * 180); } }, true); }
