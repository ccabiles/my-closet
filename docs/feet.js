// Finds each shoe in a photo of a pair, and each leg in a picture of trousers, so that every shoe can sit under its own leg.
// Results are kept in memory, by picture: shoes give { l, r, ratio, side }, trousers give the middle of each hem.
const fits = new Map(), pictureOf = it => it.cat === 'shoes' && it.sample && typeof it.front === 'string' ? it.front.replace('.webp', '-one.webp') : it.front;
const cutPart = (c, keep) => { // copies only the pixels that keep(i) wants, trimmed
  const w = c.width, h = c.height, im = c.getContext('2d').getImageData(0, 0, w, h), d = im.data; let l = w, t = h, r = -1, b = -1;
  for (let i = 0; i < w * h; i++) if (!keep(i)) d[i * 4 + 3] = 0; else if (d[i * 4 + 3] > 60) { const x = i % w, y = i / w | 0; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  if (r < l) return null; const a = document.createElement('canvas'), o = document.createElement('canvas'); a.width = w; a.height = h; a.getContext('2d').putImageData(im, 0, 0); o.width = r - l + 1; o.height = b - t + 1; o.getContext('2d').drawImage(a, -l, -t); return o;
};
const urlOf = async c => URL.createObjectURL(await Cutout.blob(c));
const outline = (c) => { const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, top = new Array(w).fill(h), bot = new Array(w).fill(-1); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 128) { if (top[x] === h) top[x] = y; bot[x] = y; } return { w, h, d, top, bot }; };
const splitPair = c => {
  const { w, h, d, top, bot } = outline(c), n = w * h, lab = new Int32Array(n), q = new Int32Array(n), blobs = [];
  for (let s = 0; s < n; s++) if (d[s * 4 + 3] > 128 && !lab[s]) { const id = blobs.length + 1; let a = 0, z = 1, sx = 0; q[0] = s; lab[s] = id; while (a < z) { const i = q[a++], x = i % w; sx += x; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !lab[j] && d[j * 4 + 3] > 128) { lab[j] = id; q[z++] = j; } } blobs.push({ id, n: z, x: sx / z }); }
  blobs.sort((a, b) => b.n - a.n); const [A, B] = blobs; if (!A) return null;
  if (B && B.n > A.n * .35) { const [l, r] = A.x < B.x ? [A, B] : [B, A]; return [cutPart(c, i => lab[i] === l.id), cutPart(c, i => lab[i] === r.id)]; }
  // Two shoes that touch: the outline dips from above and from below between them.
  let at = 0, best = 0; const lo = (a, f, x, y) => a.slice(x, y).reduce((p, v) => f(p, v)), cut = x => [cutPart(c, i => i % w < x), cutPart(c, i => i % w >= x)];
  for (let x = Math.round(w * .32); x < w * .68; x++) { const up = top[x] - Math.max(lo(top, Math.min, 0, x), lo(top, Math.min, x, w)), dn = Math.min(lo(bot, Math.max, 0, x), lo(bot, Math.max, x, w)) - bot[x]; if (up > h * .025 && dn > h * .025 && up + dn > best) { best = up + dn; at = x; } }
  if (best > h * .09 && w < h * 1.7) return cut(at);
  if (w > h * .7 && w < h * 1.35) { let same = 0, all = 0; for (let y = 0; y < h; y += 2) for (let x = 0; x < w / 2; x += 2) { const a = d[(y * w + x) * 4 + 3] > 128, b = d[(y * w + w - 1 - x) * 4 + 3] > 128; if (a || b) all++; if (a && b) same++; } if (same / all > .87) return cut(w >> 1); }
  return null;
};
// One shoe behind the other: the near one is the part whose sole is lowest.
const nearShoe = c => { const { w, h, bot } = outline(c), low = Math.max(...bot), on = bot.map(b => b >= low - h * .13); const l = on.indexOf(true), r = on.lastIndexOf(true); return r - l > w * .3 && r - l < w * .84 ? cutPart(c, i => i % w >= l && i % w <= r) : c; };
const toeRight = c => { const { w, h, top } = outline(c), k = w / 3 | 0, avg = a => a.reduce((x, y) => x + y, 0) / a.length; return avg(top.slice(0, k)) <= avg(top.slice(w - k)); };
const measure = async it => {
  const key = it.front; if (!key || fits.has(key)) return; fits.set(key, null);
  try {
    const v = pictureOf(it), c = await Cutout.load(typeof v === 'string' ? await (await fetch(v)).blob() : v, 420);
    if (it.cat === 'jewel') { // earrings: one for each ear
      const [a, b] = splitPair(c) || []; if (a && b) fits.set(key, { l: await urlOf(a), r: await urlOf(b), ratio: (a.width / a.height + b.width / b.height) / 2 }); else { const u = await urlOf(c); fits.set(key, { l: u, r: u, one: true, right: true, ratio: c.width / c.height }); }
    } else if (it.cat === 'shoes') {
      const two = it.sample && v !== it.front ? null : splitPair(c), [a, b] = two || []; 
      if (a && b && a.width < a.height * 1.3 && b.width < b.height * 1.3) fits.set(key, { side: false, l: await urlOf(a), r: await urlOf(b), ratio: (a.width / a.height + b.width / b.height) / 2 });
      else { const one = a ? (a.width * a.height > b.width * b.height ? a : b) : nearShoe(c), u = await urlOf(one); fits.set(key, { side: one.width > one.height * .85 || /boot|wellie/i.test(it.name), l: u, r: u, one: true, right: it.sample && v !== it.front ? true : toeRight(one), ratio: one.width / one.height }); }
    } else if (it.cat === 'hat' || kindOf(it) === 'hat') { // how wide the part round the head is, and where its middle is
      const { w, h, d } = outline(c), l = []; for (let f = .28; f < .55; f += .03) { const y = h * f | 0; let a = -1, b = -1; for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 128) { if (a < 0) a = x; b = x; } if (a >= 0) l.push([b - a + 1, (a + b) / 2]); }
      if (l.length) { const m = l.sort((a, b) => a[0] - b[0])[l.length >> 1]; fits.set(key, { crown: Math.max(.3, m[0] / w), mid: m[1] / w }); }
    } else if (['top', 'jacket', 'dress'].includes(it.cat)) { // how wide the body is, without sleeves that hang clear of it
      const { w, h, d } = outline(c), on = (x, y) => d[(y * w + x) * 4 + 3] > 128, l = [], [f0, f1] = it.cat === 'dress' ? [.18, .36] : [.5, .85];
      for (let f = f0; f < f1; f += .03) { const y = h * f | 0, m = w >> 1; let a = m, b = m; while (a > w * .3 && !on(a, y)) a--; while (b < w * .7 && !on(b, y)) b++; while (a > 0 && on(a - 1, y)) a--; while (b < w - 1 && on(b + 1, y)) b++; if (b - a > w * .15) l.push((b - a + 1) / w); }
      if (l.length > 2) fits.set(key, { torso: l.sort((a, b) => a - b)[l.length >> 1] });
    } else if (it.cat === 'bottom') {
      const { w, h, d } = outline(c), runs = y => { const o = []; let s = -1; for (let x = 0; x <= w; x++) { const on = x < w && d[(y * w + x) * 4 + 3] > 128; if (on && s < 0) s = x; if (!on && s >= 0) { if (x - s > w * .1) o.push([s, x]); s = -1; } } return o; };
      for (let f = .97; f > .5; f -= .03) { const r = runs(Math.min(h - 1, h * f | 0)); if (r.length === 2) { const m = r.map(([a, b]) => (a + b) / 2 / w); if (m[1] - m[0] > .2) { let y = h * f | 0; while (y > 0 && runs(y).length === 2) y--; fits.set(key, { legs: m, crotch: y / h }); break; } } }
    }
  } catch (e) { fits.delete(key); console.warn('shoes', e); }
};
const measureAll = () => Promise.all([...items.filter(i => ['shoes', 'bottom', 'hat'].includes(i.cat) || ['ears', 'hat'].includes(kindOf(i)) || !i.sample && ['top', 'jacket', 'dress'].includes(i.cat)).map(measure), ...Object.values(heads).map(measureHead)]);
