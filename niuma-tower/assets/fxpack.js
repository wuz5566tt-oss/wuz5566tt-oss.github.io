// v4 特效素材文字封包：base64 分段，載入後還原成 Blob URL／位元組（只讀需要的封包）
const PACK = new URL('./fxpack/', import.meta.url).href;
let idxP = null;
const packs = new Map(), urls = new Map();
function index() {
  if (!idxP) idxP = fetch(PACK + 'index.json').then((r) => { if (!r.ok) throw new Error('fxpack index ' + r.status); return r.json(); });
  return idxP;
}
function b64(s) {
  const bin = atob(s.trim());
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}
function loadPack(name, info) {
  if (!packs.has(name)) {
    packs.set(name, (async () => {
      const parts = await Promise.all(info.chunks.map((c) => fetch(PACK + c).then((r) => { if (!r.ok) throw new Error('fxpack ' + c + ' ' + r.status); return r.text(); })));
      const out = new Uint8Array(info.size);
      let o = 0;
      for (const t of parts) { const b = b64(t); out.set(b, o); o += b.length; }
      return out;
    })().catch((e) => { packs.delete(name); throw e; }));
  }
  return packs.get(name);
}
export async function fxBytes(file) {
  const ix = await index();
  const f = ix.files[file];
  if (!f) return null;
  const buf = await loadPack(f.pack, ix.packs[f.pack]);
  return buf.subarray(f.off, f.off + f.len);
}
export async function fxUrl(file) {
  if (urls.has(file)) return urls.get(file);
  const ix = await index();
  const f = ix.files[file];
  if (!f) return null;
  const b = await fxBytes(file);
  const u = URL.createObjectURL(new Blob([b], { type: f.mime }));
  urls.set(file, u);
  return u;
}
