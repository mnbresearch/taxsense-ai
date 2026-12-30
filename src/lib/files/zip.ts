/**
 * A ZIP reader and writer small enough to read in one sitting, for .docx and
 * .xlsx in the browser. Written files are STORED (no compression), which every
 * reader accepts. Reading inflates with the browser's own DecompressionStream
 * and stops at a ceiling, so a file made to explode cannot fill the tab.
 */
const TABLE = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
export function crc32(b: Uint8Array): number { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

export function writeZip(files: { name: string; text: string }[]): Uint8Array {
  const enc = new TextEncoder(), parts: Uint8Array[] = [], dir: Uint8Array[] = []; let at = 0;
  for (const f of files) {
    const name = enc.encode(f.name), data = enc.encode(f.text), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(12, 0x21, true);
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x21, true);
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, at, true);
    parts.push(new Uint8Array(h.buffer), name, data); dir.push(new Uint8Array(c.buffer), name); at += 30 + name.length + data.length;
  }
  const size = dir.reduce((n, p) => n + p.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
  const all = [...parts, ...dir, new Uint8Array(e.buffer)], out = new Uint8Array(all.reduce((n, p) => n + p.length, 0)); let p = 0;
  for (const x of all) { out.set(x, p); p += x.length; }
  return out;
}

const MAX_OUT = 40_000_000;
async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const r = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), got: Uint8Array[] = []; let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MAX_OUT) { await r.cancel(); throw new Error("too large"); } got.push(value); }
  const out = new Uint8Array(n); let p = 0; for (const g of got) { out.set(g, p); p += g.length; } return out;
}

/** The named entries, as text. A name not in the archive is simply absent. */
export async function readZip(bytes: Uint8Array, want: (name: string) => boolean): Promise<Map<string, string>> {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), out = new Map<string, string>();
  let e = bytes.length - 22; while (e >= 0 && e > bytes.length - 66_000 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0 || v.getUint32(e, true) !== 0x06054b50) throw new Error("not a zip");
  const count = Math.min(v.getUint16(e + 10, true), 2000); let p = v.getUint32(e + 16, true), budget = MAX_OUT;
  for (let i = 0; i < count && p + 46 <= bytes.length && v.getUint32(p, true) === 0x02014b50; i++) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), at = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    if (!want(name) || at + 30 > bytes.length) continue;
    const start = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = bytes.subarray(start, start + size);
    const data = method === 0 ? raw : method === 8 ? await inflate(raw) : null; if (!data) continue;
    budget -= data.length; if (budget < 0) throw new Error("too large");
    out.set(name, new TextDecoder().decode(data));
  }
  return out;
}
