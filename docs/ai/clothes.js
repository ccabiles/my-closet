// Finds clothes in a photo, on this device. Each worker loads one model and keeps it.
// find: 320x320 RGBA pixels in, one mask out. worn: 512x512 in, and out come masks for a top, a bottom and a dress on a person.
import * as ort from './ort.js';
const MODELS = {
  find: { size: 320, files: { 'engine.bin': 14848852, 'model-0.bin': 23000000, 'model-1.bin': 21173029 } },
  worn: { size: 512, files: { 'engine.bin': 14848852, 'worn-0.bin': 22131551, 'worn-1.bin': 22131551 } },
};
let got = 0;
const read = async (f, total) => {
  const u = new URL(f, import.meta.url), store = await caches.open('closet-ai-1').catch(() => null), old = await store?.match(u).catch(() => null), r = old || await fetch(u); if (!r.ok) throw new Error(`${f}: ${r.status}`);
  const parts = [], rd = r.body?.getReader(); let n = 0;
  if (!rd) { const b = new Uint8Array(await r.arrayBuffer()); parts.push(b); n = b.length; got += n; }
  else for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got += value.length; if (!old) postMessage({ progress: Math.min(1, got / total) }); }
  const b = new Uint8Array(n); let o = 0; for (const p of parts) { b.set(p, o); o += p.length; }
  if (!old) await store?.put(u, new Response(b)).catch(() => {}); // kept on the phone, so it works offline next time
  return b;
};
let ready;
const start = async files => {
  got = 0; const total = Object.values(files).reduce((a, b) => a + b), [engine, a, b] = await Promise.all(Object.keys(files).map(f => read(f, total))), model = new Uint8Array(a.length + b.length); model.set(a); model.set(b, a.length);
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = engine.buffer; ort.env.logLevel = 'error';
  return ort.InferenceSession.create(model, { executionProviders: ['wasm'], enableMemPattern: false, enableCpuMemArena: false });
};
onmessage = async ({ data: { id, px, kind = 'find' } }) => {
  try {
    const { size, files } = MODELS[kind], s = await (ready ||= start(files)), n = size * size, x = new Float32Array(3 * n), mean = [.485, .456, .406], std = [.229, .224, .225]; let top = 1;
    if (kind === 'worn') top = 255; else for (let i = 0; i < px.length; i++) if (i % 4 < 3 && px[i] > top) top = px[i];
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (px[i * 4 + c] / top - mean[c]) / std[c];
    const out = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, size, size]) }, [s.outputNames[0]]), d = out[s.outputNames[0]].data;
    if (kind === 'worn') {
      const m = new Float32Array(3 * n); for (let i = 0; i < n; i++) { let hi = -1e9, sum = 0; for (let c = 0; c < 4; c++) hi = Math.max(hi, d[c * n + i]); for (let c = 0; c < 4; c++) sum += Math.exp(d[c * n + i] - hi); for (let c = 1; c < 4; c++) m[(c - 1) * n + i] = Math.exp(d[c * n + i] - hi) / sum; }
      return postMessage({ id, mask: m }, [m.buffer]);
    }
    let lo = 1, hi = 0; for (const v of d) { if (v < lo) lo = v; if (v > hi) hi = v; }
    const m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = hi > .2 ? (d[i] - lo) / (hi - lo || 1) : 0; postMessage({ id, mask: m }, [m.buffer]);
  } catch (e) { ready = null; postMessage({ id, error: String(e?.message || e) }); }
};
