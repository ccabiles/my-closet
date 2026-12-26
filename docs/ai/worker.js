// Finds the clothes in a photo, on this device. In: 320x320 RGBA pixels. Out: 320x320 mask, 0 to 1.
import * as ort from './ort.js';
const files = ['engine.bin', 'model-0.bin', 'model-1.bin'], sizes = [14848852, 23000000, 21173029], total = sizes.reduce((a, b) => a + b);
let got = 0;
const read = async f => {
  const r = await fetch(new URL(f, import.meta.url)); if (!r.ok) throw new Error(`${f}: ${r.status}`);
  if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); got += b.length; return b; }
  const parts = [], rd = r.body.getReader(); let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got += value.length; postMessage({ progress: Math.min(1, got / total) }); }
  const b = new Uint8Array(n); let o = 0; for (const p of parts) { b.set(p, o); o += p.length; } return b;
};
let ready;
const start = async () => {
  got = 0; const [engine, a, b] = await Promise.all(files.map(read)), model = new Uint8Array(a.length + b.length); model.set(a); model.set(b, a.length);
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = engine.buffer; ort.env.logLevel = 'error';
  return ort.InferenceSession.create(model, { executionProviders: ['wasm'], enableMemPattern: false, enableCpuMemArena: false });
};
onmessage = async ({ data: { id, px } }) => {
  try {
    const s = await (ready ||= start()), n = 320 * 320, x = new Float32Array(3 * n), mean = [.485, .456, .406], std = [.229, .224, .225]; let top = 1;
    for (let i = 0; i < px.length; i++) if (i % 4 < 3 && px[i] > top) top = px[i];
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (px[i * 4 + c] / top - mean[c]) / std[c];
    const out = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, 320, 320]) }, [s.outputNames[0]]), d = out[s.outputNames[0]].data;
    let lo = 1, hi = 0; for (const v of d) { if (v < lo) lo = v; if (v > hi) hi = v; }
    const m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = hi > .2 ? (d[i] - lo) / (hi - lo || 1) : 0; postMessage({ id, mask: m }, [m.buffer]);
  } catch (e) { ready = null; postMessage({ id, error: String(e?.message || e) }); }
};
