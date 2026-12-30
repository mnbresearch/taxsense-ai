"use client";
import { useId, useRef, useState } from "react";
import { ACCEPT, readFile, type FileText } from "@/lib/files/readFile";

/**
 * Choose or drop files and get their text back. The file is opened in this
 * browser and is not uploaded. A locked PDF asks for its password here.
 */
export default function FileDrop({ label, hint, multiple = false, accept = ACCEPT, onRead, compact = false }: { label: string; hint?: string; multiple?: boolean; accept?: string; compact?: boolean; onRead: (f: Extract<FileText, { ok: true }>, file: File) => void }) {
  const id = useId(), box = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false), [busy, setBusy] = useState(0), [say, setSay] = useState(""), [pics, setPics] = useState<{ name: string; unsure: number; left: number }[]>([]), [done, setDone] = useState<string[]>([]), [bad, setBad] = useState<{ name: string; error: string }[]>([]);
  const [locked, setLocked] = useState<{ file: File; error: string }[]>([]);

  async function take(files: File[], password?: string) {
    setBad([]); setBusy(files.length);
    for (const f of multiple ? files.slice(0, 40) : files.slice(0, 1)) {
      const r = await readFile(f, password, setSay); setSay("");
      if (r.ok) { if (r.picture) setPics((o) => [...(multiple ? o.filter((x) => x.name !== f.name) : []), { name: f.name, ...r.picture! }]); else if (!multiple) setPics([]); setDone((d) => [...(multiple ? d : []), f.name]); onRead(r, f); setLocked((l) => l.filter((x) => x.file !== f)); }
      else if (r.needsPassword) setLocked((l) => [...l.filter((x) => x.file !== f), { file: f, error: r.error }]);
      else setBad((b) => [...b, { name: f.name, error: r.error }]);
      setBusy((n) => n - 1);
    }
    setBusy(0); if (box.current) box.current.value = "";
  }

  return (
    <div>
      <label htmlFor={id} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take([...e.dataTransfer.files]); }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 text-center transition focus-within:border-brand-600 ${compact ? "py-5" : "py-8"} ${over ? "border-brand-600 bg-brand-50" : "border-stone-300 bg-white hover:border-brand-600"}`}>
        <span className="text-sm font-bold text-stone-900">{busy ? `${say || "Reading"}…` : label}</span>
        {hint && <span className="mt-1 text-xs text-stone-500">{hint}</span>}
        <input ref={box} id={id} type="file" className="sr-only" accept={accept} multiple={multiple} onChange={(e) => void take([...(e.target.files ?? [])])} />
      </label>
      {locked.map((l) => (
        <form key={l.file.name + l.file.size} className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); const v = String(new FormData(e.currentTarget).get("password") ?? ""); if (v) void take([l.file], v); }}>
          <label className="min-w-0 flex-1 text-sm font-semibold text-stone-800">Password for {l.file.name}
            <input type="password" name="password" required autoComplete="off" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" />
          </label>
          <button className="min-h-[44px] rounded-lg bg-stone-900 px-5 text-sm font-semibold text-white disabled:opacity-50" disabled={!!busy}>Open</button>
          <p role="alert" className="w-full text-xs text-stone-600">{l.error}</p>
        </form>
      ))}
      {locked.length > 0 && <p className="mt-1 text-xs text-stone-600">AIS files usually open with your PAN in small letters followed by your date of birth as DDMMYYYY. Form 26AS usually opens with the date of birth alone.</p>}
      {done.length > 0 && <p className="mt-2 text-xs font-semibold text-emerald-800" role="status">Read: {done.slice(-6).join(", ")}{done.length > 6 ? ` and ${done.length - 6} more` : ""}</p>}
      {pics.map((x) => <p key={x.name} className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-950">{x.name} was read from a picture{x.unsure ? `, and ${x.unsure} ${x.unsure === 1 ? "word was" : "words were"} hard to make out` : ""}. Check the figures against the page.{x.left ? ` ${x.left} scanned pages past the limit were not read.` : ""}</p>)}
      {bad.map((b) => <p key={b.name} role="alert" className="mt-2 text-sm text-red-700">{b.name}: {b.error}</p>)}
    </div>
  );
}
