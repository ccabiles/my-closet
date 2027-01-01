// Turns a photo into a cutout. A small on-device model finds the clothes; if it can't run, the plain background
// around the photo's edges is removed instead.
const Cutout = {
  // Loads the model once and keeps it until free(). say(fraction) reports the first download.
  find(src, say) { return this.ask('find', 320, src, say).then(m => this.fit(src, m)); },
  // Is someone wearing the clothes? Reads hair, skin, face and clothes from the part of the photo that mask, from find(), covers.
  // Gives { worn, heads, at, px }: px holds six 256x256 masks, and heads says how many head heights tall the person is, when all of them is in view.
  async body(src, mask, say) {
    const w = src.width, h = src.height; let a = w, b = h, c = 0, d = 0; for (let i = 0; i < mask.length; i++) if (mask[i] > .5) { const x = i % w, y = i / w | 0; a = Math.min(a, x); c = Math.max(c, x + 1); b = Math.min(b, y); d = Math.max(d, y + 1); } if (c - a < 20 || d - b < 20) return null;
    const S = Math.ceil(Math.max(c - a, d - b) * 1.08), x0 = Math.round((a + c - S) / 2), y0 = Math.round((b + d - S) / 2), sq = document.createElement('canvas'); sq.width = sq.height = S; const x = sq.getContext('2d', { willReadFrequently: true }); x.drawImage(src, -x0, -y0);
    const im = x.getImageData(0, 0, S, S), q = im.data; for (let i = 0; i < S * S; i++) { const X = i % S + x0, Y = (i / S | 0) + y0, v = X < 0 || Y < 0 || X >= w || Y >= h ? 0 : mask[Y * w + X]; for (let k = 0; k < 3; k++) q[i * 4 + k] = q[i * 4 + k] * v + 235 * (1 - v); q[i * 4 + 3] = 255; } x.putImageData(im, 0, 0);
    const px = await this.ask('body', 256, sq, say), n = 65536, lab = new Uint8Array(n), count = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) { let best = 0; for (let k = 1; k < 6; k++) if (px[k * n + i] > px[best * n + i]) best = k; lab[i] = best; count[best]++; }
    let found = 0, rim = 0, top = 256, chin = 0, low = 0, end = 0, feet = 0; const all = n - count[0], skin = count[1] + count[2] + count[3], faces = new Uint16Array(256), cov = (() => { let m = 0; for (const v of mask) if (v > .5) m++; return m / (S * S); })();
    for (let i = 0; i < n; i++) { const k = lab[i], X = i % 256, Y = i >> 8; if (!k) continue; low = Math.max(low, Y); if (k > 3) continue; found++; let out = false; for (const [u, v] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) { const p = X + u, r = Y + v; if (p < 0 || r < 0 || p > 255 || r > 255 || !lab[r * 256 + p]) out = true; } if (out) rim++; if (k !== 2) top = Math.min(top, Y); if (k === 3) faces[Y]++; }
    for (let Y = 0; Y < 256; Y++) if (faces[Y] > 2) chin = Y; for (let i = Math.max(0, low - 8) * 256; i < (low + 1) * 256; i++) if (lab[i]) { end++; if (lab[i] === 2 || lab[i] === 5) feet++; }
    const first = lab.findIndex(Boolean) >> 8, headed = count[3] > all * .015 && count[1] > all * .01 && top - first < (low - first) * .06, worn = skin > all * .045 && count[4] > all * .25 && all > cov * n * .65 && (rim > found * .3 || headed), tall = low - top, whole = count[3] > 20 && end && (feet > end * .5 || d < h * .98) && low - first > (c - a) / S * 256 * 2.3 && chin - top > 8 && tall > 110;
    return { worn, heads: worn && whole ? tall / (chin - top) : 0, at: [x0, y0, S], px, lab, top: first, low };
  },
  // Clothes on a person: cuts out the top, the bottom or the dress separately, without face, hair, hands or feet.
  // Gives [{ cat, mask, photo, share }]. photo is the picture with gaps in the fabric, left by hair or a hand, filled in from the fabric beside them.
  async worn(src, mask, say, B) {
    const w = src.width, h = src.height; B ||= mask && await this.body(src, mask, say); let x0 = 0, y0 = 0, x1 = w, y1 = h;
    if (mask) { let a = w, b = h, c = 0, d = 0; for (let i = 0; i < mask.length; i++) if (mask[i] > .5) { const x = i % w, y = i / w | 0; a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } if ((c - a) * (d - b) > w * h * .06) { const p = Math.max(c - a, d - b) * .06; x0 = Math.max(0, a - p | 0); y0 = Math.max(0, b - p | 0); x1 = Math.min(w, c + p | 0); y1 = Math.min(h, d + p | 0); } }
    const cw = x1 - x0, ch = y1 - y0, crop = document.createElement('canvas'); crop.width = cw; crop.height = ch; crop.getContext('2d', { willReadFrequently: true }).drawImage(src, -x0, -y0);
    const all = await this.ask('worn', 512, crop, say), N = 512, n = N * N, cats = ['top', 'bottom', 'dress'];
    // Where each spot of this grid lies in the body masks.
    const C = new Float32Array(n), K = new Uint8Array(n), Hr = new Float32Array(n), Fc = new Float32Array(n), legs = B ? B.low - (B.low - B.top) * .2 : 0; // how surely it is fabric, and what else it is: 1 hair, 2 skin, 3 something carried or worn
    for (let i = 0; i < n; i++) {
      const X = x0 + (i % N + .5) * cw / N, Y = y0 + ((i / N | 0) + .5) * ch / N, f = mask ? mask[Math.min(h - 1, Y | 0) * w + Math.min(w - 1, X | 0)] : 1, sum = all[i] + all[n + i] + all[2 * n + i]; if (!B) { C[i] = sum; continue; }
      const u = Math.max(0, Math.min(254.999, (X - B.at[0]) / B.at[2] * 256 - .5)), v = Math.max(0, Math.min(254.999, (Y - B.at[1]) / B.at[2] * 256 - .5)), a = u | 0, b = v | 0, p = u - a, q = v - b, j = b * 256 + a, g = k => { const o = k * 65536 + j; return (B.px[o] * (1 - p) + B.px[o + 1] * p) * (1 - q) + (B.px[o + 256] * (1 - p) + B.px[o + 257] * p) * q; };
      const hair = g(1), skin = g(2) + g(3), cloth = g(4), other = g(5); Hr[i] = f < .15 ? 0 : hair; Fc[i] = g(3); C[i] = Math.min(1, cloth + (g(0) + other * (b > legs ? .1 : .7)) * sum) * Math.min(1, f * 1.6); K[i] = f < .3 ? 0 : hair > .3 ? 1 : skin > (b > legs ? .2 : .4) ? 2 : other > .5 && sum < .5 ? 3 : 0;
    }
    // Some clothes, such as pyjamas or dark trousers in a dark room, mean nothing to the clothes model. Then the waist is where the fabric changes most.
    let cloth = 0, known = 0; for (let i = 0; i < n; i++) if (C[i] > .5) { cloth++; if (all[i] + all[n + i] + all[2 * n + i] > .5) known++; }
    const tops = [0, 1, 2].map(k => { let s = 0; for (let i = 0; i < n; i++) if (all[k * n + i] > .5 && C[i] > .5) s++; return s; });
    if (B && (known < cloth * .35 || (known < cloth * .7 && tops[0] > known * .8))) {
      const sm = document.createElement('canvas'); sm.width = sm.height = N; const sx = sm.getContext('2d', { willReadFrequently: true }); sx.drawImage(crop, 0, 0, N, N); const q = sx.getImageData(0, 0, N, N).data, row = new Float64Array(N * 7); let t = N, e = 0;
      for (let i = 0; i < n; i++) if (C[i] > .5) { const y = i / N | 0; t = Math.min(t, y); e = Math.max(e, y); row[y * 7]++; for (let c = 0; c < 3; c++) { row[y * 7 + 1 + c] += q[i * 4 + c]; row[y * 7 + 4 + c] += q[i * 4 + c] ** 2; } }
      const band = (a, b) => { const s = [0, 0, 0, 0, 0, 0, 0]; for (let y = Math.max(t, a | 0); y < Math.min(e + 1, b); y++) for (let c = 0; c < 7; c++) s[c] += row[y * 7 + c]; return s[0] ? [1, 2, 3].flatMap(c => { const m = s[c] / s[0]; return [m, Math.sqrt(Math.max(0, s[c + 3] / s[0] - m * m)) * .8]; }) : null; };
      const H = e - t, R = H * .1; let at = 0, hi = 0; for (let y = t + H * .2 | 0; y < t + H * .75; y++) { const a = band(y - R, y), b = band(y, y + R); if (!a || !b) continue; const v = Math.hypot(...a.map((u, i) => u - b[i])); if (v > hi) { hi = v; at = y; } }
      for (let i = 0; i < n; i++) { const y = i / N | 0; all[i] = hi > 45 && y < at ? 1 : 0; all[n + i] = hi > 45 && y >= at ? 1 : 0; all[2 * n + i] = hi > 45 ? 0 : 1; }
    }
    const blur = (a, R) => { const t = new Float32Array(n), o = new Float32Array(n); for (let y = 0; y < N; y++) { let s = 0; for (let x = -R; x < N; x++) { if (x + R < N) s += a[y * N + x + R]; if (x - R > 0) s -= a[y * N + x - R - 1]; if (x >= 0) t[y * N + x] = s; } } for (let x = 0; x < N; x++) { let s = 0; for (let y = -R; y < N; y++) { if (y + R < N) s += t[(y + R) * N + x]; if (y - R > 0) s -= t[(y - R - 1) * N + x]; if (y >= 0) o[y * N + x] = s; } } return o; };
    const P = [0, 1, 2].map(k => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = all[k * n + i] * C[i]; return o; }), area = P.map(a => { let s = 0; for (const v of a) if (v > .5) s++; return s; }), sum = area[0] + area[1] + area[2] || 1, off = [false, false, false];
    if (area[2] > sum * .5) { off[0] = area[0] < sum * .25; off[1] = area[1] < sum * .25; } else off[2] = true; for (const k of [0, 1]) if (area[k] < sum * .05) off[k] = true; if (off.every(Boolean)) off[area.indexOf(Math.max(...area))] = false;
    const far = P.map(a => blur(a, 26)), lab = new Int8Array(n).fill(-1); for (let i = 0; i < n; i++) { if (C[i] < .5) continue; let best = -1, hi = 0; for (let k = 0; k < 3; k++) { if (off[k]) continue; const v = P[k][i] + far[k][i] / 2809 * .6 + 1e-9; if (v > hi) { hi = v; best = k; } } lab[i] = best; }
    const tiny = document.createElement('canvas'); tiny.width = tiny.height = N; const tx = tiny.getContext('2d', { willReadFrequently: true }); tx.imageSmoothingQuality = 'high'; tx.drawImage(crop, 0, 0, N, N); const rgb = tx.getImageData(0, 0, N, N).data;
    const out = [];
    for (let k = 0; k < 3; k++) {
      const no = new Uint8Array(n); if (off[k]) continue; const on = new Uint8Array(n), id = new Int32Array(n), st = new Int32Array(n), sizes = [0]; for (let i = 0; i < n; i++) on[i] = lab[i] === k ? 1 : 0;
      for (let s = 0; s < n; s++) if (on[s] && !id[s]) { let a = 0, z = 1; const me = sizes.length; st[0] = s; id[s] = me; while (a < z) { const i = st[a++], x = i % N; for (const j of [x ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < n && on[j] && !id[j]) { id[j] = me; st[z++] = j; } } sizes.push(z); }
      const big = Math.max(...sizes); if (big < n * .004) continue; let L = N, R = 0, T = N, D = 0, size = 0; for (let i = 0; i < n; i++) { if (on[i] && sizes[id[i]] < big * .1) on[i] = 0; if (on[i]) { const x = i % N, y = i / N | 0; L = Math.min(L, x); R = Math.max(R, x); T = Math.min(T, y); D = Math.max(D, y); size++; } }
      // Hands and bags in front of the fabric leave gaps with fabric on both sides, above and below.
      const gap = new Uint8Array(n), wide = (R - L) * .34, sure = on.slice(), tall = D - T; for (let y = T; y <= D; y++) { let last = -1, kind = 0, clean = true; for (let x = L; x <= R; x++) { const i = y * N + x; if (sure[i]) { if (last >= 0 && x - last > 1 && x - last < wide && clean && kind) for (let q = last + 1; q < x; q++) gap[y * N + q] = kind; last = x; kind = 0; clean = true; } else { const c = K[i]; if (!c && !(C[i] > .08)) clean = false; if (c > kind) kind = c; } } }
      for (let x = L; x <= R; x++) { let up = false; for (let y = T; y <= D; y++) { const i = y * N + x; if (sure[i]) up = true; else if (gap[i] > 1 && !up) gap[i] = 0; } let down = false; for (let y = D; y >= T; y--) { const i = y * N + x; if (sure[i]) down = true; else if (gap[i] && !down) gap[i] = 0; } }
      const hair = B ? this.strands(rgb, Hr, K, on, N, [L, T, R, D]) : null;
      if (hair) {
        // Where the neckline runs: a curve as wide as the face, down to the lowest skin below the chin.
        let fa = N, fb = -1, chin = -1; for (let i = 0; i < n; i++) if (Fc[i] > .5) { const x = i % N; fa = Math.min(fa, x); fb = Math.max(fb, x); chin = Math.max(chin, i / N | 0); }
        const mids = []; for (let y = T + tall * .45 | 0; y < T + tall * .9; y++) { let a = -1, b = -1; for (let x = L; x <= R; x++) if (sure[y * N + x]) { if (a < 0) a = x; b = x; } if (a >= 0) mids.push((a + b) / 2); } const body = mids.sort((a, b) => a - b)[mids.length >> 1] || (L + R) / 2;
        const seen = fb > fa && fb - fa < (R - L) * .8, ax = seen ? (fa + fb) / 2 : body, half = seen ? (fb - fa) * .56 : (R - L) * .15; let low = T; if (k !== 1) { const l = []; for (let x = Math.round(ax - half * .35); x <= ax + half * .35; x++) for (let y = T; y < T + tall * .5; y++) { const i = y * N + x; if (sure[i] && !hair[i]) { l.push(y); break; } } if (l.length) low = l.sort((a, b) => a - b)[l.length >> 1]; }
        // The line over both shoulders, drawn tight across the top of the fabric that shows.
        const tops = [], line = new Float32Array(N).fill(N); for (let x = L; x <= R; x++) for (let y = T; y <= D; y++) if (sure[y * N + x] && !hair[y * N + x]) { const p = [x, y]; while (tops.length > 1) { const [a, b] = tops.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) <= 0) tops.pop(); else break; } tops.push(p); break; }
        for (let t = 1; t < tops.length; t++) for (let x = tops[t - 1][0]; x <= tops[t][0]; x++) line[x] = tops[t - 1][1] + (tops[t][1] - tops[t - 1][1]) * (x - tops[t - 1][0]) / (tops[t][0] - tops[t - 1][0]);
        const rim = Math.min(line[lim(Math.round(ax - half), L, R)], line[lim(Math.round(ax + half), L, R)]), neck = (x, y) => { if (k === 1) return false; const d = Math.abs(x - ax) / half; return d < 1 && y < rim + Math.max(0, low - rim) * Math.sqrt(1 - d * d) - 1; };
        const ends = [...Array(N)].map((_, y) => { let a = -1, b = -1; for (let x = L; x <= R; x++) if (sure[y * N + x] && !hair[y * N + x]) { if (a < 0) a = x; b = x; } return [a, b]; });
        for (let y = T; y <= D; y++) for (let x = Math.max(0, L - 24); x < Math.min(N, R + 24); x++) {
          const i = y * N + x; if (!hair[i]) continue; if (neck(x, y)) { on[i] = gap[i] = 0; no[i] = 1; continue; } const q = Math.round(2 * body - x), [a, b] = ends[y];
          if (sure[i] || gap[i] || a >= 0 && x > a && x < b && y >= line[x] || y < T + tall * .5 && q >= 0 && q < N && sure[y * N + q] && !hair[y * N + q]) { gap[i] = 1; on[i] = 0; } else no[i] = 1;
        }
        // Small openings that are fabric all round close up, and so do the last crumbs between strands.
        const open = new Uint8Array(n); { let a = 0, z = 0; for (let i = 0; i < n; i++) if (!on[i] && !gap[i] && (i < N || i >= n - N || i % N === 0 || i % N === N - 1)) { open[i] = 1; st[z++] = i; } while (a < z) { const i = st[a++], x = i % N; for (const j of [x ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < n && !open[j] && !on[j] && !gap[j]) { open[j] = 1; st[z++] = j; } } const by = blur(Float32Array.from(gap), 6), bare = blur(Float32Array.from(on, (v, i) => v || gap[i] ? 0 : 1), 6); for (let i = 0; i < n; i++) if (!open[i] && !on[i] && !gap[i] && by[i] > 8 && (K[i] !== 2 || bare[i] < 125) && !neck(i % N, i / N | 0)) { gap[i] = 1; no[i] = 0; } }
        for (let t = 0; t < 2; t++) { const add = []; for (let i = N; i < n - N; i++) if (!on[i] && !gap[i] && !neck(i % N, i / N | 0) && K[i] !== 2) { let c = 0; for (const q of [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1]) if (on[i + q] || gap[i + q]) c++; if (c > 5) add.push(i); } for (const i of add) gap[i] = 1; }
      }
      // The rebuilt outline is smoothed, because hair leaves it ragged.
      const S = blur(Float32Array.from(on, (v, i) => v || gap[i] ? 1 : 0), 4), by = blur(Float32Array.from(gap), 3); if (hair) for (let i = 0; i < n; i++) if (by[i] > 2) { const v = S[i] / 81; if (gap[i] && v < .45) { gap[i] = 0; no[i] = 1; } else if (!gap[i] && !on[i] && v > .55 && K[i] !== 2) { gap[i] = 1; no[i] = 0; } }
      const has = i => on[i] || gap[i], id2 = new Int32Array(n), sz = [0]; for (let s = 0; s < n; s++) if (has(s) && !id2[s]) { let a = 0, z = 1; const me = sz.length; st[0] = s; id2[s] = me; while (a < z) { const i = st[a++], x = i % N; for (const j of [x ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < n && has(j) && !id2[j]) { id2[j] = me; st[z++] = j; } } sz.push(z); } const top = Math.max(...sz); for (let i = 0; i < n; i++) if (id2[i] && sz[id2[i]] < top * .1) { on[i] = gap[i] = 0; no[i] = 1; }
      // Rebuild a little past each gap too, so that no edge keeps the colour of hair or skin.
      const photo = document.createElement('canvas'), part = document.createElement('canvas'); photo.width = w; photo.height = h; photo.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0); part.width = cw; part.height = ch; part.getContext('2d', { willReadFrequently: true }).drawImage(crop, 0, 0);
      let holes = 0; for (let i = 0; i < n; i++) if (gap[i]) holes++; let filled = false;
      if (holes) { const fill = gap.slice(), clean = new Uint8Array(n); for (let t = 0; t < 4; t++) { const was = fill.slice(); for (let i = N; i < n - N; i++) if (!was[i] && (was[i - 1] || was[i + 1] || was[i - N] || was[i + N])) fill[i] = 1; } for (let i = 3 * N; i < n - 3 * N; i++) clean[i] = on[i] && !fill[i] && C[i] > .8 && has(i - 3) && has(i + 3) && has(i - 3 * N) && has(i + 3 * N) ? 1 : 0; filled = mend(part, clean, fill, N); }
      if (holes && !filled) for (let i = 0; i < n; i++) if (gap[i] && !sure[i]) gap[i] = 0;
      const m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = gap[i] ? lim((S[i] / 81 - .5) * 3 + .5, .5, 1) : on[i] ? Math.max(.5, C[i]) : no[i] || lab[i] >= 0 && lab[i] !== k ? 0 : Math.min(C[i], .49) * (K[i] ? .4 : 1);
      const f = this.fit(part, m), o = new Float32Array(w * h), cell = (x, y) => Math.min(N - 1, y * N / ch | 0) * N + Math.min(N - 1, x * N / cw | 0), deep = i => gap[i] && has(i - 2) && has(i + 2) && has(i - 2 * N) && has(i + 2 * N);
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const c = cell(x, y), v = f[y * cw + x]; o[(y + y0) * w + x + x0] = deep(c) ? 1 : no[c] ? Math.min(v, .2) : K[c] === 2 && !has(c) ? Math.min(v, .3) : v; }
      photo.getContext('2d').drawImage(part, x0, y0); out.push({ cat: cats[k], mask: o, photo, share: size / n });
    }
    return out.sort((a, b) => b.share - a.share);
  },
  // Hair that lies over a piece: what the body model saw, and then every strand that grows out of it and looks like hair rather than fabric.
  strands(rgb, Hr, K, on, N, [L, T, R, D]) {
    const n = N * N, H = new Uint8Array(n), near = new Uint8Array(n), hs = [], cs = []; for (let y = Math.max(0, T - 40); y <= D; y++) for (let x = Math.max(0, L - 24); x < Math.min(N, R + 24); x++) { const i = y * N + x; if (Hr[i] > .8) hs.push(i); else if (on[i] && Hr[i] < .02) cs.push(i); if (Hr[i] > .35) H[i] = 1; }
    if (hs.length < 60 || cs.length < 200) return null;
    const tones = (l, k) => { let m = [...Array(k)].map((_, j) => { const i = l[(j + .5) / k * l.length | 0] * 4; return [rgb[i], rgb[i + 1], rgb[i + 2]]; }); const st = Math.max(1, l.length / 3000 | 0); for (let t = 0; t < 8; t++) { const a = m.map(() => [0, 0, 0, 0]); for (let j = 0; j < l.length; j += st) { const i = l[j] * 4; let b = 0, d = 1e9; m.forEach((c, q) => { const e = (rgb[i] - c[0]) ** 2 + (rgb[i + 1] - c[1]) ** 2 + (rgb[i + 2] - c[2]) ** 2; if (e < d) { d = e; b = q; } }); for (let q = 0; q < 3; q++) a[b][q] += rgb[i + q]; a[b][3]++; } m = m.map((c, q) => a[q][3] ? a[q].slice(0, 3).map(v => v / a[q][3]) : c); m.n = a.map(v => v[3]); } const all = m.n.reduce((a, b) => a + b, 0); return m.map((c, q) => Object.assign(c, { n: m.n[q] })).filter(c => c.n > all * .06); };
    const a = tones(hs, 4); let b = tones(cs, 6); { const big = Math.max(...b.map(c => c.n)), own = b.filter(c => c.n > big * .4 || Math.min(...a.map(q => Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2]))) > 45); if (own.length) b = own; } const dist = (i, l) => Math.sqrt(Math.min(...l.map(c => (rgb[i * 4] - c[0]) ** 2 + (rgb[i * 4 + 1] - c[1]) ** 2 + (rgb[i * 4 + 2] - c[2]) ** 2)));
    // Hair much like the fabric can't be told apart, and hardly shows.
    const q = []; for (let i = 0; i < n; i++) if (H[i]) q.push(i); const reach = new Uint8Array(n), far = Math.min(255, (D - T) * .5), known = q.length, first = H.slice(); for (const i of q) near[i] = 1;
    for (let t = 0; t < q.length; t++) { const i = q[t], x = i % N, y = i / N | 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const X = x + u, Y = y + v, j = Y * N + X; if (X < 0 || Y < 0 || X >= N || Y > D || near[j] || reach[i] >= far) continue; near[j] = 1; if (!on[j] && Hr[j] < .05) continue; const p = dist(j, a), r = dist(j, b); if (r > 22 && p < r * .95 || Hr[j] > .12 && p < r) { H[j] = 1; reach[j] = reach[i] + 1; q.push(j); } } }
    // That much more hair than was seen means that the fabric itself is hair-coloured somewhere.
    let cloth = 0; for (const v of on) cloth += v; if (q.length - known > cloth * .3) H.set(first);
    for (let t = 0; t < 2; t++) { const was = H.slice(); for (let i = N; i < n - N; i++) if (!was[i] && (was[i - 1] || was[i + 1] || was[i - N] || was[i + N])) H[i] = 1; } return H;
  },
  ask(kind, size, src, say = () => {}) {
    const team = kind === 'worn'; if (this.w && this.team !== team) this.free(); this.team = team; // the large model gets the phone's memory to itself
    if (!this.w) { this.w = new Worker(new URL('ai/clothes3.js', document.baseURI), { type: 'module' }); this.jobs = new Map(); this.n = 0;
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
