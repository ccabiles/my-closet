// A person's own head on the figure. The photo is cut out on this phone, and it stays here.
// heads.w, heads.m and heads.c each hold { src: cutout photo, img: the finished head, t: { x, y, k, r }, hair, match, skin }.
// x, y is the photo pixel that sits at the middle of the figure's head, k is centimetres per pixel, r is the tilt in degrees.
let heads = {};
const HX = 35, HS = 40, HPX = 16, HCY = 13.5; // the finished picture covers 40 x 40 cm of the board, from x 35 and y 0
// A closet set to a child shows the head that was added before there was a child's figure.
const headKey = who => heads[who]?.img ? who : who === 'c' && shape.kind === 'c' ? ['w', 'm'].find(k => heads[k]?.img) || who : who;
const headFor = who => heads[headKey(who)]?.img ? heads[headKey(who)] : null;
// How wide the head is at the brow with its hair, in centimetres on an adult, so that hats fit it.
const wides = new Map(), headWide = who => { const h = headFor(who); return lim(h && wides.get(h.img) || 14.6, 13.5, 21); };
const measureHead = async h => { if (!h?.img || wides.has(h.img)) return; try { const c = await Cutout.load(h.img), S = c.width / HS, l = []; for (let y = 8; y <= 12; y++) { const d = c.getContext('2d').getImageData(0, y * S | 0, c.width, 1).data; let a = -1, b = -1; for (let x = 0; x < c.width; x++) if (d[x * 4 + 3] > 128) { if (a < 0) a = x; b = x; } if (a >= 0) l.push((b - a + 1) / S); } if (l.length) wides.set(h.img, l.sort((a, b) => a - b)[l.length >> 1]); } catch (e) { console.warn('head', e); } };
const headBox = who => { const s = headUp(who); return { x: CX + (HX - CX) * s, w: HS * s }; };
const skinOf = who => { const h = headFor(who); return h?.match && /^#[0-9a-f]{6}$/.test(h.skin || '') ? h.skin : ''; };
const headImg = who => { const h = headFor(who); return h ? `<img class="myhead" src="${src(h, 'img')}" alt="" draggable="false" style="left:${headBox(who).x / BW * 100}%;width:${headBox(who).w / BW * 100}%">` : ''; };
const saveHeads = async () => { changed(); await kv('heads', heads); };

// A first guess at where the head is: from the top of the hair down to where the outline narrows at the neck.
const guessHead = c => {
  const { w, h, d } = outline(c), row = []; for (let y = 0; y < h; y++) { let a = -1, b = -1; for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 128) { if (a < 0) a = x; b = x; } row.push([a, b, a < 0 ? 0 : b - a + 1]); }
  const top = row.findIndex(r => r[2] > w * .02); if (top < 0) return { x: w / 2, y: h / 2, k: 24 / h, r: 0, hair: 0 };
  let max = 0, neck = 0, at = 0; for (let y = top; y < h; y++) { const v = row[y][2]; if (y > top + h * .04 && max && v < max * .78 && y - top > max * .7) { let m = y; while (m < h - 1 && row[m + 1][2] <= row[m][2] * 1.01) m++; if (row.slice(m, m + Math.round(max)).some(r => r[2] > row[m][2] * 1.25)) { neck = m; break; } } if (v > max) { max = v; at = y; } if (y - top > max * 2) break; }
  let tall; if (neck) tall = (neck - top) * .87; else { const wide = row[Math.min(h - 1, top + Math.round((h - top) * .14))][2] || w / 3; tall = Math.min(wide * 1.3, (h - top) * .8); }
  const mid = row[Math.min(h - 1, Math.round(top + tall * .5))], k = 21.2 / tall; return { x: (mid[0] + mid[1]) / 2, y: top + tall * .54, k, r: 0, hair: neck ? 0 : 16 };
};
// What to keep: all the hair above the jaw, the face down to the chin, and hair at the sides as far down as asked.
const headMask = (hair, plain) => {
  const s = 4, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = HS * s; x.scale(s, s); x.translate(-HX, 0); x.fillStyle = '#000';
  if (plain) { x.ellipse(CX, HCY, 7.6, 10.2, 0, 0, 7); x.fill(); return c; }
  x.fillRect(HX + .5, .3, HS - 1, HCY); x.beginPath(); x.ellipse(CX, HCY, 7.7, 9.9, 0, 0, 7); x.fill();
  x.beginPath(); x.ellipse(CX, HCY - .5, 12, 7 + Math.min(hair, 4), 0, 0, Math.PI); x.ellipse(CX, HCY - .5, 7, 9, 0, Math.PI, 0, true); x.fill('evenodd');
  if (hair > 0) for (const q of [-1, 1]) { const a = CX + q * 4.6, b = CX + q * 13, y = HCY + 5 + hair; x.beginPath(); x.moveTo(CX + q * 7, HCY); x.lineTo(b, HCY); x.lineTo(b, y - 3); x.quadraticCurveTo(b, y, b - q * 3, y); x.lineTo(a, y); x.lineTo(a, HCY + 9.500); x.closePath(); x.fill(); }
  return c;
};
// Beside and below the chin a photo also shows shoulders and clothes, so only what matches the colour of the hair stays.
const onlyHair = c => {
  const S = c.width / HS, x = c.getContext('2d', { willReadFrequently: true }), top = x.getImageData((CX - HX - 4) * S, 0, 8 * S, 7 * S), px = []; let from = -1;
  for (let i = 0; i < top.data.length; i += 4) if (top.data[i + 3] > 240) { const y = i / 4 / top.width | 0; if (from < 0) from = y; if (y < from + 1.8 * S) px.push([top.data[i], top.data[i + 1], top.data[i + 2]]); } if (px.length < 40) return;
  const [r, g, b] = [0, 1, 2].map(k => px.map(p => p[k]).sort((a, b) => a - b)[px.length >> 1]), y0 = Math.round((HCY + 6) * S), im = x.getImageData(0, y0, c.width, c.height - y0), d = im.data;
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const px = (i / 4 % c.width) / S + HX - CX, py = (y0 + (i / 4 / c.width | 0)) / S - HCY; if ((px / 7.7) ** 2 + (py / 9.9) ** 2 < 1) continue; const a = d[i] - r, e = d[i + 1] - g, f = d[i + 2] - b, l = (a + e + f) / 3, q = Math.sqrt((a - l) ** 2 + (e - l) ** 2 + (f - l) ** 2) * 1.8 + Math.abs(l) * .7; d[i + 3] *= lim((62 - q) / 22, 0, 1); }
  x.putImageData(im, 0, y0);
};
const drawHead = (x, pic, h) => { // draws the finished head on x, which covers the same 40 x 40 cm
  const S = x.canvas.width / HS, c = document.createElement('canvas'), y = c.getContext('2d'); c.width = c.height = x.canvas.width; y.imageSmoothingQuality = 'high';
  y.save(); y.translate((CX - HX) * S, HCY * S); y.rotate(h.t.r * Math.PI / 180); y.scale(h.t.k * S, h.t.k * S); y.drawImage(pic, -h.t.x, -h.t.y); y.restore();
  y.globalCompositeOperation = 'destination-in'; y.imageSmoothingEnabled = true; y.drawImage(headMask(h.hair, h.plain), 0, 0, c.width, c.height); if (h.hair > 0) onlyHair(c); x.drawImage(c, 0, 0); return c;
};
const skinTone = c => { // the middle colour of both cheeks and the forehead
  const S = c.width / HS, x = c.getContext('2d'), px = []; for (const [a, b] of [[-3.4, 3], [3.4, 3], [0, -3.500]]) { const d = x.getImageData((CX - HX + a - 1) * S, (HCY + b - 1) * S, 2 * S, 2 * S).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 240) px.push([d[i], d[i + 1], d[i + 2]]); }
  if (px.length < 50) return ''; return '#' + [0, 1, 2].map(k => px.map(p => p[k]).sort((a, b) => a - b)[px.length >> 1].toString(16).padStart(2, '0')).join('');
};
const openHead = who => {
  const d = $('sheet'), old = headFor(who); let h = null, pic = null, k0 = 1, live = true; $('shTitle').textContent = 'Your head on the figure';
  $('shBody').onchange = null; d.onclose = () => { live = false; Cutout.free(); if (view !== 'closet') show(view); };
  const start = msg => { $('shBody').innerHTML = `<p class="lead">If you like, use a photo of yourself in place of the plain head. It is cut out on this phone and stays here.</p><label class="big" for="hdFile">Take or choose a photo<input id="hdFile" type="file" accept="image/*"></label><ol><li>Face the camera, with your whole head and hair in view.</li><li>Good light and a plain background work best.</li><li>Have only one person in the photo.</li></ol><p id="hdMsg" class="lead" role="status">${msg || ''}</p>`; $('hdFile').onchange = e => { const f = e.target.files[0]; if (f) take(f); }; };
  const take = guard(async f => {
    const say = t => { if (live && $('hdMsg')) $('hdMsg').textContent = t; }; say('Cutting it out…'); const c = await Cutout.load(f, 1200); let o = c, plain = false;
    if (!Cutout.hasAlpha(c)) try { const m = await Cutout.find(c, p => say(p < 1 ? `Getting the cutout tool ready, ${Math.round(p * 100)}%. This happens once.` : 'Cutting it out…')), r = Cutout.remove(c, 22, [], m); if (r.kept > .02) o = r.canvas; else plain = true; } catch (e) { if (!live) return; console.warn('head cutout', e); plain = true; }
    if (!live) return; const g = plain ? { x: c.width / 2, y: c.height * .45, k: 26 / c.height, r: 0, hair: 0 } : guessHead(o), { hair, ...t } = g; h = { t, hair, plain, match: old ? old.match : true }; pic = o; k0 = t.k; adjust();
  });
  const adjust = () => {
    $('shBody').innerHTML = `<div id="hdWrap"><canvas id="hdCan" width="640" height="640" role="img" aria-label="Your head on the figure"></canvas></div><p class="lead" id="hdMsg">Drag to move and pinch to resize, until your face fills the dotted line and your chin rests on the bottom of it.</p>
    <label for="hdK">Size</label><input id="hdK" type="range" min="-100" max="100" value="${Math.round(Math.log2(h.t.k / k0) * 100)}"><label for="hdR">Tilt</label><input id="hdR" type="range" min="-30" max="30" value="${h.t.r}">${h.plain ? '' : `<label for="hdH">Hair below the chin</label><input id="hdH" type="range" min="0" max="20" value="${h.hair}">`}
    <div class="wrap" id="hdOpts"></div><button class="main wide" id="hdSave">Use this</button><div class="acts"><button id="hdNew">Another photo</button>${old ? '<button class="danger" id="hdDel">Remove my photo</button>' : ''}</div>`;
    const c = $('hdCan'), x = c.getContext('2d'), S = 640 / HS, wall = (WALLS.find(w => w[0] === look0.wall) || WALLS[0])[2]; let raf = 0;
    const draw = () => { raf = 0; if (!live || !$('hdCan')) return; $('hdOpts').innerHTML = chips([['match', 'Match the body to my skin']], () => h.match); const t = document.createElement('canvas'); t.width = t.height = 640; const done = drawHead(t.getContext('2d'), pic, h); h.skin = skinTone(done); x.fillStyle = wall; x.fillRect(0, 0, 640, 640); const p = figurePaths(who), u = headUp(who); x.save(); x.scale(S / u, S / u); x.translate(CX * (u - 1) - HX * u, 0); x.fillStyle = h.match && h.skin ? h.skin : mixHex(wall, '#ece7eb', .38); x.fill(new Path2D(p.left + p.right)); x.restore(); x.drawImage(t, 0, 0);
      x.save(); x.scale(S, S); x.translate(-HX, 0); x.beginPath(); x.ellipse(CX, HCY, 7.3, 9.8, 0, 0, 7); x.setLineDash([.9, .7]); x.lineWidth = .28; x.strokeStyle = '#fff'; x.stroke(); x.lineDashOffset = .8; x.strokeStyle = '#d02349'; x.stroke(); x.restore(); }, soon = () => { raf ||= requestAnimationFrame(draw); };
    $('hdK').oninput = e => { h.t.k = k0 * 2 ** (e.target.value / 100); soon(); }; $('hdR').oninput = e => { h.t.r = +e.target.value; soon(); }; if (!h.plain) $('hdH').oninput = e => { h.hair = +e.target.value; soon(); };
    const at = new Map(), move = (dx, dy) => { const u = HS / c.getBoundingClientRect().width / h.t.k, a = -h.t.r * Math.PI / 180; h.t.x -= (dx * Math.cos(a) - dy * Math.sin(a)) * u; h.t.y -= (dx * Math.sin(a) + dy * Math.cos(a)) * u; };
    c.onpointerdown = e => { e.preventDefault(); at.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); }; c.onpointerup = c.onpointercancel = e => { at.delete(e.pointerId); };
    c.onpointermove = e => { const p = at.get(e.pointerId); if (!p) return; const n = [e.clientX, e.clientY], q = [...at].find(([id]) => id !== e.pointerId)?.[1]; if (q) { const f = Math.hypot(n[0] - q[0], n[1] - q[1]) / Math.max(20, Math.hypot(p[0] - q[0], p[1] - q[1])); h.t.k = lim(h.t.k * f, k0 / 2, k0 * 2); $('hdK').value = Math.log2(h.t.k / k0) * 100; } const s = q ? .5 : 1; move((n[0] - p[0]) * s, (n[1] - p[1]) * s); at.set(e.pointerId, n); soon(); };
    $('hdOpts').onclick = e => { if (e.target.closest('button')) { h.match = !h.match; soon(); } }; $('hdNew').onclick = () => start();
    $('hdSave').onclick = guard(async () => { const t = document.createElement('canvas'); t.width = t.height = HS * HPX; h.skin = skinTone(drawHead(t.getContext('2d'), pic, h)); const s = pic instanceof HTMLCanvasElement ? await Cutout.blob(pic) : old.src; heads[who] = { ...h, src: s, img: await Cutout.blob(t), k0 }; await measureHead(heads[who]); await saveHeads(); sound('done'); d.close(); toast('That’s you on the figure now'); });
    if (old) $('hdDel').onclick = guard(async () => { if (!await ask('Remove your photo?', 'The figure goes back to the plain head.', null, 'Remove')) return; delete heads[headKey(who)]; await saveHeads(); d.close(); });
    draw();
  };
  start(); if (old) guard(async () => { pic = await picture(src(old, 'src')); if (!live) return; h = { t: { ...old.t }, hair: old.hair, plain: old.plain, match: old.match }; k0 = old.k0 || h.t.k; adjust(); })();
  if (!d.open) d.showModal(); d.scrollTop = 0;
};
// Heads as they come from this phone or a backup file, checked field by field.
const tidyHead = h => { const n = (v, a, b) => lim(+v || 0, a, b), t = h?.t || {}; return h?.img && h?.src && +t.k > 0 ? { src: h.src, img: h.img, t: { x: n(t.x, -5000, 5000), y: n(t.y, -5000, 5000), k: n(t.k, 1e-4, 10), r: n(t.r, -30, 30) }, k0: +h.k0 > 0 ? +h.k0 : +t.k, hair: n(h.hair, 0, 20), plain: !!h.plain, match: h.match !== false, skin: /^#[0-9a-f]{6}$/.test(h.skin || '') ? h.skin : '' } : null; };
const tidyHeads = d => { const o = {}; for (const w of FIGS) { const h = tidyHead(d?.[w]); if (h) o[w] = h; } return o; };
const drawHeadRow = () => { const l = shape.kind === 'auto' ? items.some(isKid) || heads.c ? FIGS : ['w', 'm'] : [shape.kind]; $('headRow').hidden = !shape.on; $('headRow').innerHTML = l.map(w => `<button class="wide" data-head="${w}">${headFor(w) ? 'Change your photo' : 'Use your own head'}${l.length > 1 ? { w: ' (woman)', m: ' (man)', c: ' (child)' }[w] : ''}</button>`).join(''); };
$('headRow').onclick = e => { const w = e.target.closest('button')?.dataset.head; if (w) { $('more').close(); openHead(w); } };
