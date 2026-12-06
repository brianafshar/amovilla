import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Film, Link2, LoaderCircle, Star, Trash2, UploadCloud } from "lucide-react";
import { api, ApiError } from "../../lib/api";
import { A, errMsg, uploadForm } from "../lib";
import { Badge, Btn, Card, Empty, inputCls, useConfirm, useToast } from "../ui";

export type Media = { id: number; property: string; media_type: "image" | "video" | "virtual_tour"; url: string; media_url: string; alt_text: string; title: string; is_cover: boolean; sort_order: number };
type Job = { key: string; name: string; progress: number; error?: string; done?: boolean };
const MB = 1024 * 1024;

export default function MediaManager({ propertyId, onChanged }: { propertyId: string; onChanged?: () => void }) {
  const toast = useToast(); const { confirm, dialog } = useConfirm();
  const [items, setItems] = useState<Media[] | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [drag, setDrag] = useState(false);
  const [link, setLink] = useState({ type: "virtual_tour", url: "" }); const [linkErr, setLinkErr] = useState(""); const [linkBusy, setLinkBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(() => api<Media[]>(A(`/media/?property=${propertyId}`)).then(setItems).catch((e) => toast("err", errMsg(e, "دریافت رسانه‌ها ناموفق بود."))), [propertyId, toast]);
  useEffect(() => { void load(); }, [load]);

  async function addFiles(files: FileList | File[]) {
    const list = Array.from(files);
    for (const file of list) {
      const key = `${file.name}-${file.size}-${Math.random()}`;
      const isVideo = file.type.startsWith("video/");
      const update = (patch: Partial<Job>) => setJobs((j) => j.map((x) => (x.key === key ? { ...x, ...patch } : x)));
      setJobs((j) => [...j, { key, name: file.name, progress: 0 }]);
      if (file.size > (isVideo ? 100 : 15) * MB) { update({ error: `حجم فایل بیشتر از ${isVideo ? "۱۰۰" : "۱۵"} مگابایت است.` }); continue; }
      if (!isVideo && !/^image\/(jpeg|png|webp)$/.test(file.type)) { update({ error: "فقط JPEG، PNG، WebP یا ویدئوی MP4/WebM." }); continue; }
      const form = new FormData(); form.append("property", propertyId); form.append("media_type", isVideo ? "video" : "image"); form.append("file", file);
      try { await uploadForm("/media/", form, (p) => update({ progress: p })); update({ progress: 100, done: true }); await load(); onChanged?.(); }
      catch (e) { update({ error: errMsg(e, "آپلود ناموفق بود.") }); }
    }
    setTimeout(() => setJobs((j) => j.filter((x) => !x.done)), 2500);
  }

  async function patch(m: Media, body: Partial<Media>) {
    try { await api(A(`/media/${m.id}/`), { method: "PATCH", body: JSON.stringify(body) }); await load(); onChanged?.(); } catch (e) { toast("err", errMsg(e)); }
  }
  async function move(i: number, dir: -1 | 1) {
    if (!items) return; const j = i + dir; if (j < 0 || j >= items.length) return;
    const next = [...items]; [next[i], next[j]] = [next[j], next[i]]; setItems(next);
    try { await api(A("/media/reorder/"), { method: "POST", body: JSON.stringify({ property: propertyId, ids: next.map((m) => m.id) }) }); onChanged?.(); } catch (e) { toast("err", errMsg(e)); await load(); }
  }
  async function remove(m: Media) {
    if (!(await confirm("این رسانه برای همیشه حذف شود؟"))) return;
    try { await api(A(`/media/${m.id}/`), { method: "DELETE" }); toast("ok", "رسانه حذف شد."); await load(); onChanged?.(); } catch (e) { toast("err", errMsg(e)); }
  }
  async function addLink() {
    setLinkBusy(true); setLinkErr("");
    try { await api(A("/media/"), { method: "POST", body: JSON.stringify({ property: propertyId, media_type: link.type, media_url: link.url }) }); setLink({ ...link, url: "" }); await load(); onChanged?.(); toast("ok", "لینک اضافه شد."); }
    catch (e) { setLinkErr(e instanceof ApiError ? Object.values(e.fields).flat().join(" ") || e.message : "ناموفق بود."); } finally { setLinkBusy(false); }
  }

  return (
    <Card title="تصاویر و رسانه" subtitle="اولین تصویر یا تصویری که «کاور» کنید در کارت‌ها دیده می‌شود. تصاویر به‌صورت WebP فشرده ذخیره می‌شوند.">
      <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); void addFiles(e.dataTransfer.files); }}
        className={`flex flex-col items-center gap-3 rounded-lg2 border-2 border-dashed px-4 py-8 text-center transition ${drag ? "border-ink bg-primary-soft" : "border-line bg-surface-alt/50"}`}>
        <UploadCloud size={28} className="text-ink-soft" />
        <p className="text-[13px]">فایل‌ها را اینجا رها کنید یا انتخاب کنید</p>
        <Btn variant="dark" small onClick={() => input.current?.click()}>انتخاب فایل</Btn>
        <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" className="sr-only" aria-label="انتخاب تصویر یا ویدئو" onChange={(e) => { if (e.target.files) void addFiles(e.target.files); e.target.value = ""; }} />
        <p className="text-[11px] text-muted">تصویر تا ۱۵ مگابایت (JPEG/PNG/WebP) · ویدئو تا ۱۰۰ مگابایت (MP4/WebM)</p>
      </div>
      {jobs.length > 0 && <ul className="mt-4 space-y-2" aria-live="polite">{jobs.map((j) => <li key={j.key} className="rounded-2xl bg-surface-alt px-4 py-3 text-[12px]">
        <div className="flex items-center justify-between gap-3"><span className="truncate" dir="ltr">{j.name}</span>{j.error ? <span className="text-danger">{j.error}</span> : j.done ? <span className="text-ink-soft">انجام شد</span> : <span className="flex items-center gap-1"><LoaderCircle size={13} className="animate-spin" />{j.progress}٪</span>}</div>
        {!j.error && !j.done && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-ink transition-all" style={{ width: `${j.progress}%` }} /></div>}</li>)}</ul>}

      <div className="mt-6">{items === null ? <p className="text-sm text-muted">در حال دریافت...</p> : items.length === 0 ? <Empty>هنوز رسانه‌ای اضافه نشده است. ملک بدون تصویر قابل انتشار نیست.</Empty> :
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">{items.map((m, i) => <li key={m.id} className="overflow-hidden rounded-lg2 border border-line bg-white">
          <div className="relative aspect-[4/3] bg-surface-alt">
            {m.media_type === "image" ? <img src={m.url} alt={m.alt_text} loading="lazy" className="size-full object-cover" />
              : m.media_type === "video" ? <video src={m.url} muted preload="metadata" className="size-full object-cover" />
              : <div className="grid size-full place-items-center text-muted"><Link2 size={26} /></div>}
            <div className="absolute start-2 top-2 flex gap-1">{m.is_cover && <Badge tone="lime">کاور</Badge>}{m.media_type !== "image" && <Badge tone="blue"><Film size={11} className="me-1" />{m.media_type === "video" ? "ویدئو" : "تور مجازی"}</Badge>}</div>
          </div>
          <div className="space-y-2 p-3">
            <input defaultValue={m.alt_text} placeholder="متن جایگزین (alt)" aria-label="متن جایگزین" className={`${inputCls} !rounded-xl !px-3 !py-2 !text-[12px]`}
              onBlur={(e) => e.target.value !== m.alt_text && patch(m, { alt_text: e.target.value })} />
            <div className="flex items-center justify-between">
              <div className="flex">
                <button aria-label="جابه‌جایی به راست" disabled={i === 0} onClick={() => move(i, -1)} className="grid size-9 place-items-center rounded-full hover:bg-surface-alt disabled:opacity-30"><ArrowRight size={15} /></button>
                <button aria-label="جابه‌جایی به چپ" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="grid size-9 place-items-center rounded-full hover:bg-surface-alt disabled:opacity-30"><ArrowLeft size={15} /></button></div>
              <div className="flex">
                {m.media_type === "image" && !m.is_cover && <button aria-label="انتخاب به‌عنوان کاور" title="کاور" onClick={() => patch(m, { is_cover: true })} className="grid size-9 place-items-center rounded-full hover:bg-surface-alt"><Star size={15} /></button>}
                <button aria-label="حذف" onClick={() => remove(m)} className="grid size-9 place-items-center rounded-full text-danger hover:bg-surface-alt"><Trash2 size={15} /></button></div></div>
          </div></li>)}</ul>}</div>

      <div className="mt-6 border-t border-line pt-5"><h3 className="mb-3 text-[13px] font-semibold">افزودن با لینک (تور مجازی یا رسانهٔ خارجی)</h3>
        <div className="flex flex-wrap gap-2"><select aria-label="نوع رسانه" className={`${inputCls} !w-auto`} value={link.type} onChange={(e) => setLink({ ...link, type: e.target.value })}><option value="virtual_tour">تور مجازی</option><option value="image">تصویر</option><option value="video">ویدئو</option></select>
          <input dir="ltr" aria-label="لینک" placeholder="https://" className={`${inputCls} min-w-[220px] flex-1 text-left`} value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} />
          <Btn variant="ghost" loading={linkBusy} disabled={!link.url} onClick={addLink}>افزودن</Btn></div>
        {linkErr && <p role="alert" className="mt-2 text-[12px] text-danger">{linkErr}</p>}</div>
      {dialog}
    </Card>
  );
}
