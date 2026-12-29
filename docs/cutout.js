// Turns a photo into a cutout. A small on-device model finds the clothes; if it can't run, the plain background
// around the photo's edges is removed instead.
const Cutout = {
  // Loads the model once and keeps it until free(). say(fraction) reports the first download.
  find(src, say) { return this.ask('find', 320, src, say).then(m => this.fit(src, m)); },
  // Clothes on a person: finds the top, the bottom and the dress separately. mask, from find(), says where the person is.
  async worn(src, mask, say) {
    const w = src.width, h = src.height; let x0 = 0, y0 = 0, x1 = w, y1 = h;
    if (mask) { let a = w, b = h, c = 0, d = 0; for (let i = 0; i < mask.length; i++) if (mask[i] > .5) { const x = i % w, y = i / w | 0; a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } if ((c - a) * (d - b) > w * h * .06) { const p = Math.max(c - a, d - b) * .06; x0 = Math.max(0, a - p | 0); y0 = Math.max(0, b - p | 0); x1 = Math.min(w, c + p | 0); y1 = Math.min(h, d + p | 0); } }
    const cw = x1 - x0, ch = y1 - y0, crop = document.createElement('canvas'); crop.width = cw; crop.height = ch; crop.getContext('2d', { willReadFrequently: true }).drawImage(src, -x0, -y0);
    const all = await this.ask('worn', 512, crop, say), n = 512 * 512, parts = [];
    for (const [k, cat] of ['top', 'bottom', 'dress'].entries()) { const m = all.slice(k * n, k * n + n); let on = 0; for (const v of m) if (v > .5) on++; if (on < n * .015) continue; const f = this.fit(crop, m), o = new Float32Array(w * h); for (let y = 0; y < ch; y++) o.set(f.subarray(y * cw, y * cw + cw), (y + y0) * w + x0); parts.push({ cat, mask: o, share: on / n }); }
    return parts.filter(p => p.share > Math.max(...parts.map(q => q.share)) * .08).sort((a, b) => b.share - a.share);
  },
  ask(kind, size, src, say = () => {}) {
    const team = kind === 'worn'; if (this.w && this.team !== team) this.free(); this.team = team; // the large model gets the phone's memory to itself
    if (!this.w) { this.w = new Worker(new URL('ai/clothes2.js', document.baseURI), { type: 'module' }); this.jobs = new Map(); this.n = 0;
      const fail = m => { for (const j of this.jobs.values()) j.no(new Error(m)); this.jobs.clear(); this.w?.terminate(); this.w = null; };
      this.w.onerror = e => fail(e.message || 'worker'); this.w.onmessage = ({ data: d }) => { if (d.progress !== undefined) { for (const j of this.jobs.values()) j.say(d.progress); return; } const j = this.jobs.get(d.id); this.jobs.delete(d.id); if (j) d.error ? j.no(new Error(d.error)) : j.ok(d.mask); }; }
    const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, size, size); x.drawImage(src, 0, 0, size, size);
    const px = x.getImageData(0, 0, size, size).data, id = ++this.n;
    return new Promise((ok, no) => { this.jobs.set(id, { ok, no, say }); this.w.postMessage({ id, px, kind }); });
  },
  // What a cutout shows: a score for each kind of clothing.
  kind(cut) { const t = this.trim(cut), s = Math.round(Math.max(t.width, t.height) * 1.06), c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, s, s); x.drawImage(t, (s - t.width) / 2, (s - t.height) / 2); return this.ask('kind', 224, c); },
  // Separate things in one photo. Gives each one's box and which grid cells are its own, largest first.
  pieces(mask, w, h) {
    const k = 200 / Math.max(w, h), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), id = new Int16Array(W * H), out = [];
    const on = i => mask[Math.min(h - 1, ((i / W | 0) + .5) / k | 0) * w + Math.min(w - 1, (i % W + .5) / k | 0)] > .5;
    for (let s = 0; s < id.length; s++) { if (id[s] || !on(s)) continue; const n = out.length + 1, st = [s], p = { ids: [n], area: 0, x0: W, y0: H, x1: 0, y1: 0 }; id[s] = n;
      while (st.length) { const i = st.pop(), x = i % W, y = i / W | 0; p.area++; p.x0 = Math.min(p.x0, x); p.x1 = Math.max(p.x1, x + 1); p.y0 = Math.min(p.y0, y); p.y1 = Math.max(p.y1, y + 1); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + a, v = y + b, q = v * W + u; if (u >= 0 && v >= 0 && u < W && v < H && !id[q] && on(q)) { id[q] = n; st.push(q); } } }
      out.push(p); }
    const big = Math.max(0, ...out.map(p => p.area)); return { id, W, H, k, list: out.filter(p => p.area > big * .1 && p.area > W * H * .006).sort((a, b) => b.area - a.area).slice(0, 12) };
  },
  // The same photo with everything found so far painted over, to look for pieces that were missed.
  hide(src, g) {
    const c = document.createElement('canvas'), w = c.width = src.width, h = c.height = src.height, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0); const im = x.getImageData(0, 0, w, h), d = im.data, near = new Uint8Array(g.W * g.H), sum = [0, 0, 0], hide = []; let n = 0;
    for (let i = 0; i < near.length; i++) if (g.id[i]) for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const u = i % g.W + a, v = (i / g.W | 0) + b; if (u >= 0 && v >= 0 && u < g.W && v < g.H) near[v * g.W + u] = 1; }
    for (let i = 0; i < w * h; i++) { if (near[Math.min(g.H - 1, (i / w | 0) * g.k | 0) * g.W + Math.min(g.W - 1, i % w * g.k | 0)]) hide.push(i); else { for (let q = 0; q < 3; q++) sum[q] += d[i * 4 + q]; n++; } }
    for (const i of hide) for (let q = 0; q < 3; q++) d[i * 4 + q] = n ? sum[q] / n : 255; x.putImageData(im, 0, 0); return c;
  },
  // Cuts one of those things out of the photo with some room around it, and paints its neighbours over.
  lift(src, mask, g, p) {
    const w = src.width, h = src.height, pad = 6, x0 = Math.max(0, (p.x0 - pad) / g.k | 0), y0 = Math.max(0, (p.y0 - pad) / g.k | 0), x1 = Math.min(w, Math.ceil((p.x1 + pad) / g.k)), y1 = Math.min(h, Math.ceil((p.y1 + pad) / g.k)), cw = x1 - x0, ch = y1 - y0;
    const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, -x0, -y0); const im = x.getImageData(0, 0, cw, ch), d = im.data, m = new Float32Array(cw * ch), sum = [0, 0, 0]; let n = 0;
    const near = new Uint8Array(g.W * g.H); for (let i = 0; i < near.length; i++) if (g.id[i] && !p.ids.includes(g.id[i])) for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const u = i % g.W + a, v = (i / g.W | 0) + b; if (u >= 0 && v >= 0 && u < g.W && v < g.H && !p.ids.includes(g.id[v * g.W + u])) near[v * g.W + u] = 1; }
    const cell = (X, Y) => Math.min(g.H - 1, (Y + y0) * g.k | 0) * g.W + Math.min(g.W - 1, (X + x0) * g.k | 0), hide = [];
    for (let Y = 0; Y < ch; Y++) for (let X = 0; X < cw; X++) { const i = Y * cw + X, v = mask[(Y + y0) * w + X + x0]; if (near[cell(X, Y)]) hide.push(i); else { m[i] = v; if (v < .1) { sum[0] += d[i * 4]; sum[1] += d[i * 4 + 1]; sum[2] += d[i * 4 + 2]; n++; } } }
    for (const i of hide) for (let q = 0; q < 3; q++) d[i * 4 + q] = n ? sum[q] / n : 255; x.putImageData(im, 0, 0); return { canvas: c, mask: m };
  },
  free() { this.w?.terminate(); this.w = null; if (this.jobs) { for (const j of this.jobs.values()) j.no(new Error('closed')); this.jobs.clear(); } },
  // Enlarges the small mask to the photo and snaps its edge to the photo's own edges (a guided filter).
  fit(src, m) {
    const S = Math.sqrt(m.length), w = src.width, h = src.height, n = w * h, d = src.getContext('2d').getImageData(0, 0, w, h).data, I = new Float32Array(n), p = new Float32Array(n);
    for (let y = 0; y < h; y++) { const v = Math.max(0, Math.min(S - 1, (y + .5) * S / h - .5)), y0 = v | 0, y1 = Math.min(S - 1, y0 + 1), fy = v - y0;
      for (let x = 0; x < w; x++) { const u = Math.max(0, Math.min(S - 1, (x + .5) * S / w - .5)), x0 = u | 0, x1 = Math.min(S - 1, x0 + 1), fx = u - x0, i = y * w + x;
        p[i] = (m[y0 * S + x0] * (1 - fx) + m[y0 * S + x1] * fx) * (1 - fy) + (m[y1 * S + x0] * (1 - fx) + m[y1 * S + x1] * fx) * fy; I[i] = (.3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2]) / 255; } }
    const R = Math.max(3, Math.round(Math.max(w, h) / 180)), t = new Float32Array(n);
    const box = a => { const o = new Float32Array(n);
      for (let y = 0; y < h; y++) { let s = 0; const b = y * w; for (let x = -R; x < w; x++) { if (x + R < w) s += a[b + x + R]; if (x - R > 0) s -= a[b + x - R - 1]; if (x >= 0) t[b + x] = s / (Math.min(w - 1, x + R) - Math.max(0, x - R) + 1); } }
      const s = new Float32Array(w); for (let y = -R; y < h; y++) { if (y + R < h) for (let x = 0; x < w; x++) s[x] += t[(y + R) * w + x]; if (y - R > 0) for (let x = 0; x < w; x++) s[x] -= t[(y - R - 1) * w + x]; if (y >= 0) { const k = 1 / (Math.min(h - 1, y + R) - Math.max(0, y - R) + 1); for (let x = 0; x < w; x++) o[y * w + x] = s[x] * k; } } return o; };
    const mI = box(I), mp = box(p), c1 = box(I.map((v, i) => v * p[i])), c2 = box(I.map(v => v * v)), a = new Float32Array(n), b = new Float32Array(n);
    for (let i = 0; i < n; i++) { a[i] = (c1[i] - mI[i] * mp[i]) / (c2[i] - mI[i] * mI[i] + 1e-3); b[i] = mp[i] - a[i] * mI[i]; }
    const A = box(a), B = box(b); for (let i = 0; i < n; i++) p[i] = Math.max(0, Math.min(1, A[i] * I[i] + B[i])); return p;
  },
  async load(blob, max = 900) {
    const img = new Image(), u = URL.createObjectURL(blob);
    try { img.src = u; await img.decode(); } finally { setTimeout(() => URL.revokeObjectURL(u), 5000); }
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height);
    return c;
  },
  turn(src) {
    const c = document.createElement('canvas'); c.width = src.height; c.height = src.width;
    const x = c.getContext('2d', { willReadFrequently: true }); x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(src, 0, 0); return c;
  },
  hasAlpha(c) {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 128) n++;
    return n > d.length / 4 * .02;
  },
  // taps: [x, y, back] in photo pixels: background to erase, or with back set, clothes to put back
  remove(src, amount, taps = [], mask = null) {
    const w = src.width, h = src.height, n = w * h, out = document.createElement('canvas'); out.width = w; out.height = h;
    const im = src.getContext('2d').getImageData(0, 0, w, h), d = im.data, L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 4) { const r = d[j], g = d[j + 1], b = d[j + 2]; L[i] = (.3 * r + .59 * g + .11 * b) * .75; A[i] = (r - g) * .9; B[i] = ((r + g) / 2 - b) * .7; }
    const seen = new Uint8Array(n), q = new Int32Array(n), T = amount * amount;
    const floodT = (T, starts, refs, reach) => {
      let a = 0, z = 0; for (const s of starts) if (!seen[s]) { seen[s] = 1; q[z++] = s; }
      while (a < z) {
        const i = q[a++], x = i % w;
        for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
          if (j < 0 || j >= n || seen[j]) continue;
          let m = 1e9; for (const r of refs) { const l = L[j] - r[0], e = A[j] - r[1], f = B[j] - r[2]; m = Math.min(m, l * l * .55 + e * e + f * f); }
          const l = L[j] - L[i], e = A[j] - A[i], f = B[j] - B[i], step = l * l + e * e + f * f;
          if (m < T || (m < T * reach && step < 6)) { seen[j] = 1; q[z++] = j; }
        }
      }
    };
    const flood = (...a) => floodT(T, ...a);
    // The typical colours along each edge of the photo stand for the background.
    const edge = [[], [], [], []]; for (let x = 0; x < w; x++) { edge[0].push(x); edge[1].push(n - w + x); } for (let y = 0; y < h; y++) { edge[2].push(y * w); edge[3].push(y * w + w - 1); }
    const mid = (a, V) => a.map(i => V[i]).sort((p, r) => p - r)[a.length >> 1];
    const refs = edge.map(e => [mid(e, L), mid(e, A), mid(e, B)]);
    const near = i => refs.some(r => (L[i] - r[0]) ** 2 * .55 + (A[i] - r[1]) ** 2 + (B[i] - r[2]) ** 2 < T * 1.5);
    const soft = mask && new Float32Array(n);
    if (mask) { const at = Math.max(.12, Math.min(.92, .5 + (amount - 22) / 90)), lo = at - .12, hi = at + .12; for (let i = 0; i < n; i++) { const v = Math.max(0, Math.min(1, (mask[i] - lo) / (hi - lo))); soft[i] = v; if (!v) seen[i] = 1; } }
    else flood(edge.flat().filter(near), refs, 3);
    const TT = mask ? 18 * 18 : T;
    for (const [x, y, back] of taps) {
      const i = Math.min(h - 1, y | 0) * w + Math.min(w - 1, x | 0), old = back && seen.slice(), all = TT; if (back) for (let j = 0; j < n; j++) seen[j] ^= 1;
      floodT(all, [i], [[L[i], A[i], B[i]]], 2);
      if (back) for (let j = 0; j < n; j++) { seen[j] ^= 1; if (soft && old[j] && !seen[j]) soft[j] = 1; }
    }
    // Drop specks: keep pieces at least 3% the size of the largest.
    const lab = new Int32Array(n), size = [0]; 
    for (let s = 0; s < n; s++) if (!seen[s] && !lab[s]) {
      const id = size.length; let a = 0, z = 1; q[0] = s; lab[s] = id;
      while (a < z) { const i = q[a++], x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !seen[j] && !lab[j]) { lab[j] = id; q[z++] = j; } }
      size.push(z);
    }
    let big = 0; for (const s of size) big = Math.max(big, s);
    const m = new Uint8Array(n); let kept = 0; for (let i = 0; i < n; i++) if (lab[i] && size[lab[i]] > big * (mask ? .06 : .03)) { m[i] = 1; kept++; }
    // Soft edge: alpha is the share of kept neighbours, pulled in slightly to lose the halo.
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!m[i]) { d[i * 4 + 3] = 0; continue; }
      let s = 0, t = 0; for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) { t++; s += m[v * w + u]; }
      d[i * 4 + 3] *= soft ? soft[i] * Math.min(1, s / t * 1.4) : Math.max(0, Math.min(1, (s / t - .45) / .5));
    }
    out.getContext('2d', { willReadFrequently: true }).putImageData(im, 0, 0);
    return { canvas: out, kept: kept / n, gone: (x, y) => !m[Math.min(h - 1, y | 0) * w + Math.min(w - 1, x | 0)] };
  },
  // Makes photos taken in different light look like one set: removes a colour cast judged from the pale background,
  // evens out the brightness, and adds the same soft shading at the edges that the sample clothes have.
  light(photo, cut, mask) {
    const w = cut.width, h = cut.height, n = w * h, p = photo.getContext('2d').getImageData(0, 0, w, h).data, o = document.createElement('canvas'); o.width = w; o.height = h;
    const im = cut.getContext('2d').getImageData(0, 0, w, h), d = im.data, hist = new Uint32Array(256), sum = [0, 0, 0]; let seen = 0, pale = 0;
    for (let i = 0; i < n; i += 5) { const j = i * 4; if (p[j + 3] < 200) continue; const r = p[j], g = p[j + 1], b = p[j + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b); seen++; hist[(.3 * r + .59 * g + .11 * b) | 0]++; if (mask && mask[i] < .1 && hi > 110 && hi - lo < hi * .24) { sum[0] += r; sum[1] += g; sum[2] += b; pale++; } }
    let q = 0, top = 255; while (top > 1 && q < seen * .03) q += hist[top--]; const lift = Math.max(1, Math.min(mask ? 1.4 : 1.12, 236 / top)), mean = (sum[0] + sum[1] + sum[2]) / 3;
    const k = sum.map(s => lift * (pale > seen * .08 ? Math.max(.85, Math.min(1.18, 1 + (mean / s - 1) * .6)) : 1));
    const R = Math.max(3, Math.round(Math.max(w, h) * .022)), a = new Float32Array(n), t = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = d[i * 4 + 3] / 255;
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) { let s = 0; const b = y * w; for (let x = -R; x < w; x++) { if (x + R < w) s += a[b + x + R]; if (x - R > 0) s -= a[b + x - R - 1]; if (x >= 0) t[b + x] = s / (2 * R + 1); } }
      const s = new Float32Array(w); for (let y = -R; y < h; y++) for (let x = 0; x < w; x++) { if (y + R < h) s[x] += t[(y + R) * w + x]; if (y - R > 0) s[x] -= t[(y - R - 1) * w + x]; if (y >= 0) a[y * w + x] = s[x] / (2 * R + 1); } }
    for (let i = 0; i < n; i++) { const j = i * 4; if (!d[j + 3]) continue; const m = .8 + .2 * Math.min(1, a[i] * 1.08); d[j] *= k[0] * m; d[j + 1] *= k[1] * m; d[j + 2] *= k[2] * m; }
    o.getContext('2d', { willReadFrequently: true }).putImageData(im, 0, 0); return o;
  },
  tilt(c, deg) { const a = deg * Math.PI / 180, s = Math.abs(Math.sin(a)), k = Math.abs(Math.cos(a)), o = document.createElement('canvas'); o.width = Math.ceil(c.width * k + c.height * s); o.height = Math.ceil(c.width * s + c.height * k); const x = o.getContext('2d', { willReadFrequently: true }); x.translate(o.width / 2, o.height / 2); x.rotate(a); x.drawImage(c, -c.width / 2, -c.height / 2); return o; },
  untilt(c, deg, x, y) { const a = deg * Math.PI / 180, s = Math.abs(Math.sin(a)), k = Math.abs(Math.cos(a)), u = x - (c.width * k + c.height * s) / 2, v = y - (c.width * s + c.height * k) / 2; return [u * Math.cos(a) + v * Math.sin(a) + c.width / 2, v * Math.cos(a) - u * Math.sin(a) + c.height / 2]; },
  trim(c) {
    const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data; let l = w, r = -1, t = h, b = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 30) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; b = y; }
    if (r < 0) return c;
    const o = document.createElement('canvas'); o.width = r - l + 1; o.height = b - t + 1; o.getContext('2d', { willReadFrequently: true }).drawImage(c, -l, -t); return o;
  },
  // The most common named colour among the visible pixels.
  tone(r, g, b) { const a = r - g, c = (r + g) / 2 - b, n = Math.hypot(a, c) || 1, hi = Math.max(r, g, b); return { x: a / n, y: c / n, l: hi / 255, s: (hi - Math.min(r, g, b)) / (hi || 1) }; },
  colour(c, names) {
    const s = document.createElement('canvas'); s.width = s.height = 48; const x = s.getContext('2d'); x.drawImage(c, 0, 0, 48, 48);
    const d = x.getImageData(0, 0, 48, 48).data, n = {};
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) {
      // Near-grey pixels are black, grey or white by brightness. The rest go to the closest hue, so shadows don't change the answer.
      const r = d[i], g = d[i + 1], b = d[i + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b); let best;
      if (hi < 48 || hi - lo < 16 || (hi - lo) / hi < .13) best = hi < 72 ? 'Black' : hi < 196 ? 'Grey' : 'White';
      else { const p = this.tone(r, g, b); let m = 1e9; for (const [k, hex] of names) { if (k === 'Black' || k === 'Grey' || k === 'White') continue; const v = parseInt(hex.slice(1), 16), t = this.tone(v >> 16, v >> 8 & 255, v & 255), q = 9 * (1 - p.x * t.x - p.y * t.y) + 2.2 * (p.l - t.l) ** 2 + 1.1 * (p.s - t.s) ** 2; if (q < m) { m = q; best = k; } } }
      n[best] = (n[best] || 0) + 1;
    }
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 'White';
  },
  blob: c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('Could not save the picture')), 'image/webp', .88)),
};
