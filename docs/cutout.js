// Turns a photo into a cutout: everything connected to the photo's edges that looks like the edges is removed.
const Cutout = {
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
  // taps: [x, y] points, in photo pixels, that the person marked as background
  remove(src, amount, taps = []) {
    const w = src.width, h = src.height, n = w * h, out = document.createElement('canvas'); out.width = w; out.height = h;
    const im = src.getContext('2d').getImageData(0, 0, w, h), d = im.data, L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 4) { const r = d[j], g = d[j + 1], b = d[j + 2]; L[i] = (.3 * r + .59 * g + .11 * b) * .75; A[i] = (r - g) * .9; B[i] = ((r + g) / 2 - b) * .7; }
    const seen = new Uint8Array(n), q = new Int32Array(n), T = amount * amount;
    const flood = (starts, refs, reach) => {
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
    // The typical colours along each edge of the photo stand for the background.
    const edge = [[], [], [], []]; for (let x = 0; x < w; x++) { edge[0].push(x); edge[1].push(n - w + x); } for (let y = 0; y < h; y++) { edge[2].push(y * w); edge[3].push(y * w + w - 1); }
    const mid = (a, V) => a.map(i => V[i]).sort((p, r) => p - r)[a.length >> 1];
    const refs = edge.map(e => [mid(e, L), mid(e, A), mid(e, B)]);
    const near = i => refs.some(r => (L[i] - r[0]) ** 2 * .55 + (A[i] - r[1]) ** 2 + (B[i] - r[2]) ** 2 < T * 1.5);
    flood(edge.flat().filter(near), refs, 3);
    for (const [x, y] of taps) { const i = Math.min(h - 1, y | 0) * w + Math.min(w - 1, x | 0); flood([i], [[L[i], A[i], B[i]]], 2); }
    // Drop specks: keep pieces at least 3% the size of the largest.
    const lab = new Int32Array(n), size = [0]; 
    for (let s = 0; s < n; s++) if (!seen[s] && !lab[s]) {
      const id = size.length; let a = 0, z = 1; q[0] = s; lab[s] = id;
      while (a < z) { const i = q[a++], x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !seen[j] && !lab[j]) { lab[j] = id; q[z++] = j; } }
      size.push(z);
    }
    let big = 0; for (const s of size) big = Math.max(big, s);
    const m = new Uint8Array(n); let kept = 0; for (let i = 0; i < n; i++) if (lab[i] && size[lab[i]] > big * .03) { m[i] = 1; kept++; }
    // Soft edge: alpha is the share of kept neighbours, pulled in slightly to lose the halo.
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!m[i]) { d[i * 4 + 3] = 0; continue; }
      let s = 0, t = 0; for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) { t++; s += m[v * w + u]; }
      d[i * 4 + 3] = Math.max(0, Math.min(1, (s / t - .45) / .5)) * d[i * 4 + 3];
    }
    out.getContext('2d', { willReadFrequently: true }).putImageData(im, 0, 0);
    return { canvas: out, kept: kept / n };
  },
  trim(c) {
    const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data; let l = w, r = -1, t = h, b = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 30) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; b = y; }
    if (r < 0) return c;
    const o = document.createElement('canvas'); o.width = r - l + 1; o.height = b - t + 1; o.getContext('2d', { willReadFrequently: true }).drawImage(c, -l, -t); return o;
  },
  // The most common named colour among the visible pixels.
  colour(c, names) {
    const s = document.createElement('canvas'); s.width = s.height = 48; const x = s.getContext('2d'); x.drawImage(c, 0, 0, 48, 48);
    const d = x.getImageData(0, 0, 48, 48).data, n = {};
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) {
      let best, m = 1e9; for (const [k, hex] of names) { const v = parseInt(hex.slice(1), 16), a = d[i] - (v >> 16), b = d[i + 1] - (v >> 8 & 255), e = d[i + 2] - (v & 255), q = 2 * a * a + 4 * b * b + 3 * e * e; if (q < m) { m = q; best = k; } }
      n[best] = (n[best] || 0) + 1;
    }
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 'White';
  },
  blob: c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('Could not save the picture')), 'image/webp', .88)),
};
