// Keeps what is worn underneath from poking out: a top's sleeves are hidden by the jacket or sweater over it.
// Collars, open fronts and hems still show, and so do long sleeves under a vest or a short-sleeved top.
const covers = new Map(); let waitNo = 0;
// Jackets and knits always cover, even photographed with the sleeves folded in. Other tops cover only shorter sleeves than their own.
const SLEEVELESS = /\b(vest|gilet|waistcoat|sleeveless|tank|cami)\b/i;
const shownPic = p => p.src || p.it.front;
const outlineOf = async v => { // { w, h, a }: how solid each spot of the picture is
  if (!covers.has(v)) covers.set(v, (async () => { const c = await Cutout.load(typeof v === 'string' ? await (await fetch(v)).blob() : v, 180), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, a = new Uint8Array(c.width * c.height); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; const o = { w: c.width, h: c.height, a }; covers.set(v, o); return o; })().catch(e => { covers.delete(v); console.warn('outline', e); return null; }));
  return covers.get(v);
};
const known = p => { const o = covers.get(shownPic(p)); return o?.a ? o : null; };
const solid = (p, o, X, Y) => { let x = (X - p.x) / p.w * o.w | 0; if (p.flip) x = o.w - 1 - x; const y = (Y - p.y) / p.h * o.h | 0; return X >= p.x && Y >= p.y && x < o.w && y < o.h && o.a[y * o.w + x] > 200; };
// How far a piece goes out from the shoulder, in centimetres, whichever way its sleeves point.
const reach = (p, o) => { let r = 0; for (let y = 0; y < o.h; y += 2) for (let x = 0; x < o.w; x += 2) if (o.a[y * o.w + x] > 200) { const X = Math.abs((x / o.w - .5) * p.w), Y = y / o.h * p.h; if (X > 20.5) r = Math.max(r, Math.hypot(X - 17, Y - 5)); } return r; };
const overs = (p, list) => p.slot === 'top' || p.slot === 'dress' ? list.filter(o => o.slot === 'layer' || o.slot === 'jacket') : p.slot === 'layer' ? list.filter(o => o.slot === 'jacket') : [];
const underMask = (p, over) => {
  const me = known(p), mine = reach(p, me), l = over.map(q => ({ q, o: known(q) })).filter(({ q, o }) => SLEEVELESS.test(q.it.name) ? false : q.slot === 'jacket' || KNIT.test(q.it.name) || reach(q, o) >= Math.min(mine * .8, 45)); if (!l.length || mine < 1) return null;
  for (const z of l) { const { q, o } = z; let y = o.h - 1; const mid = o.w >> 1, side = o.w * .13 | 0, on = y => { for (let x = mid - side; x <= mid + side; x += 2) if (o.a[y * o.w + x] > 200) return true; }; while (y > 0 && !on(y)) y--; z.hem = q.y + y / o.h * q.h - 1; z.cx = q.x + q.w / 2; }
  const S = 3, c = document.createElement('canvas'); c.width = Math.max(1, Math.round(p.w * S)); c.height = Math.max(1, Math.round(p.h * S)); const x = c.getContext('2d'), im = x.createImageData(c.width, c.height);
  for (let v = 0; v < c.height; v++) for (let u = 0; u < c.width; u++) { const X = p.x + (u + .5) / c.width * p.w, Y = p.y + (v + .5) / c.height * p.h;
    if (l.every(({ q, o, hem, cx }) => { const s = Math.abs(X - cx); return Y >= hem ? p.slot === 'dress' || s < 19 : s < 8.5 && Y < q.y + q.h * .3 || s < 13 && Y > q.y + q.h * .3 || [-.5, .5].every(e => solid(q, o, X + e, Y)); })) im.data[(v * c.width + u) * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); return c;
};
const maskCss = c => `mask-image:url(${c.toDataURL()});-webkit-mask-image:url(${c.toDataURL()})`;
// For a drawn board: the mask as a style, or a mark to fill in once the pictures have been measured.
const under = (p, list) => {
  const over = overs(p, list); if (!over.length) return { css: '', mark: '' };
  const all = [p, ...over]; if (all.every(q => known(q))) { const c = underMask(p, over); return { css: c ? maskCss(c) : '', mark: '' }; }
  const n = ++waitNo; Promise.all(all.map(q => outlineOf(shownPic(q)))).then(r => { const e = document.querySelector(`[data-under="${n}"]`), c = e && r.every(Boolean) && underMask(p, over); if (c) { const m = `url(${c.toDataURL()})`; e.style.maskImage = m; e.style.webkitMaskImage = m; } });
  return { css: '', mark: `data-under="${n}"` };
};
