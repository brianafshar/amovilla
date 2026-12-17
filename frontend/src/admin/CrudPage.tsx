import { useEffect, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { A, errMsg, fromLocalInput, toLocalInput, uploadForm, useList } from "./lib";
import { Badge, Btn, Card, Empty, ErrorBox, Field, inputCls, Loading, Modal, PageHeader, Pager, SearchSelect, Toggle, useConfirm, useToast } from "./ui";

type Option = { value: string | number; label: string };
export type Values = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export type FieldDef = {
  name: string; label: string;
  type: "text" | "search-select" | "textarea" | "number" | "boolean" | "select" | "multiselect" | "image" | "datetime" | "lines" | "custom";
  options?: Option[]; required?: boolean; help?: string; placeholder?: string; half?: boolean; dir?: "ltr";
  show?: (v: Values) => boolean;
  /** image fields: row property holding the current absolute URL */
  previewKey?: string;
  render?: (ctx: { value: any; values: Values; set: (v: any) => void; error?: string[] }) => ReactNode; // eslint-disable-line @typescript-eslint/no-explicit-any
};
export type Column<T> = { header: string; cell: (row: T) => ReactNode; className?: string };

type Props<T extends { id: number | string }> = {
  title: string; subtitle?: string; embedded?: boolean;
  endpoint: string;                      // e.g. "/cities/"
  columns: Column<T>[]; fields: FieldDef[];
  defaults: Values; newLabel: string; emptyText: string; itemName: string;
  search?: boolean; paginated?: boolean; reorderable?: boolean;
  filters?: ReactNode; params?: Record<string, string | number | undefined>;
  toValues?: (row: T) => Values;         // map API row -> form values
  /** after a successful save */
  onChanged?: () => void;
};

const empty = (v: unknown) => v === "" || v === null || v === undefined;

function buildBody(fields: FieldDef[], values: Values): { json: Values; form: FormData | null } {
  const hasFile = fields.some((f) => f.type === "image" && values[f.name] instanceof File);
  const json: Values = {};
  for (const f of fields) {
    if (f.show && !f.show(values)) continue;
    const v = values[f.name];
    if (f.type === "image") { if (v instanceof File) json[f.name] = v; else if (v === null) json[f.name] = null; continue; }
    if (f.type === "number") json[f.name] = empty(v) ? null : Number(v);
    else if (f.type === "datetime") json[f.name] = fromLocalInput(v || "");
    else json[f.name] = v;
  }
  if (!hasFile) return { json, form: null };
  const form = new FormData();
  for (const [k, v] of Object.entries(json)) {
    if (v instanceof File) form.append(k, v);
    else if (v === null) form.append(k, "");
    else if (typeof v === "object") form.append(k, JSON.stringify(v));
    else form.append(k, String(v));
  }
  return { json, form };
}

export default function CrudPage<T extends { id: number | string }>(p: Props<T>) {
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const list = useList<T>(p.endpoint, { search: q || undefined, page: p.paginated === false ? undefined : page, ...p.params });
  const [editing, setEditing] = useState<T | "new" | null>(null);
  const [values, setValues] = useState<Values>(p.defaults);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [banner, setBanner] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => { setPage(1); }, [q, JSON.stringify(p.params)]);

  function open(row: T | "new") {
    setErrors({}); setBanner(""); setProgress(null);
    setValues(row === "new" ? { ...p.defaults } : { ...p.defaults, ...(p.toValues ? p.toValues(row) : (row as unknown as Values)) });
    setEditing(row);
  }
  const set = (name: string, v: unknown) => setValues((x) => ({ ...x, [name]: v }));

  async function save() {
    setBusy(true); setErrors({}); setBanner("");
    const { json, form } = buildBody(p.fields, values);
    const isNew = editing === "new";
    const id = isNew ? "" : String((editing as T).id);
    try {
      if (form) await uploadForm(`${p.endpoint}${id ? id + "/" : ""}`, form, setProgress, isNew ? "POST" : "PATCH");
      else await api(A(`${p.endpoint}${id ? id + "/" : ""}`), { method: isNew ? "POST" : "PATCH", body: JSON.stringify(json) });
      toast("ok", isNew ? `${p.itemName} اضافه شد.` : "تغییرات ذخیره شد.");
      setEditing(null); list.reload(); p.onChanged?.();
    } catch (e) {
      if (e instanceof ApiError) { setErrors(e.fields); setBanner(Object.keys(e.fields).length ? "لطفاً فیلدهای مشخص‌شده را اصلاح کنید." : e.message); }
      else setBanner("ارتباط با سرور برقرار نشد.");
    } finally { setBusy(false); setProgress(null); }
  }

  async function remove(row: T) {
    if (!(await confirm(`این ${p.itemName} حذف شود؟ این کار قابل بازگشت نیست.`))) return;
    try { await api(A(`${p.endpoint}${row.id}/`), { method: "DELETE" }); toast("ok", `${p.itemName} حذف شد.`); list.reload(); p.onChanged?.(); }
    catch (e) { toast("err", errMsg(e)); }
  }

  async function move(index: number, dir: -1 | 1) {
    const rows = list.data?.results ?? [];
    const next = [...rows]; const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    try { await api(A(`${p.endpoint}reorder/`), { method: "POST", body: JSON.stringify({ ids: next.map((r) => r.id) }) }); list.reload(); }
    catch (e) { toast("err", errMsg(e)); }
  }

  const rows = list.data?.results ?? [];
  const body = (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {p.search !== false && <div className="relative min-w-[220px] flex-1 md:max-w-xs"><Search size={16} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجو..." aria-label="جست‌وجو" className={`${inputCls} !ps-11`} /></div>}
        {p.filters}
      </div>
      {list.error ? <ErrorBox onRetry={list.reload}>{list.error}</ErrorBox> : list.loading && !list.data ? <Loading /> : rows.length === 0
        ? <Empty>{q ? "موردی با این جست‌وجو پیدا نشد." : p.emptyText}</Empty>
        : <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-[13px]">
          <thead><tr className="border-b border-line text-start text-[11px] text-muted">
            {p.columns.map((c) => <th key={c.header} className={`px-3 py-3 text-start font-medium ${c.className || ""}`}>{c.header}</th>)}
            <th className="px-3 py-3" /></tr></thead>
          <tbody>{rows.map((row, i) => <tr key={row.id} className="border-b border-line/60 last:border-0 hover:bg-surface-alt/50">
            {p.columns.map((c) => <td key={c.header} className={`px-3 py-3 align-middle ${c.className || ""}`}>{c.cell(row)}</td>)}
            <td className="whitespace-nowrap px-3 py-2 text-end">
              {p.reorderable && <><button aria-label="بالا" disabled={i === 0} onClick={() => move(i, -1)} className="inline-grid size-9 place-items-center rounded-full hover:bg-white disabled:opacity-30"><ArrowUp size={15} /></button>
                <button aria-label="پایین" disabled={i === rows.length - 1} onClick={() => move(i, 1)} className="inline-grid size-9 place-items-center rounded-full hover:bg-white disabled:opacity-30"><ArrowDown size={15} /></button></>}
              <button aria-label="ویرایش" onClick={() => open(row)} className="inline-grid size-9 place-items-center rounded-full hover:bg-white"><Pencil size={15} /></button>
              <button aria-label="حذف" onClick={() => remove(row)} className="inline-grid size-9 place-items-center rounded-full text-danger hover:bg-white"><Trash2 size={15} /></button>
            </td></tr>)}</tbody></table></div>}
      {p.paginated !== false && list.data && <Pager count={list.data.count} page={page} onPage={setPage} />}
    </>
  );

  return (
    <>
      {p.embedded ? <Card title={p.title} subtitle={p.subtitle} actions={<Btn onClick={() => open("new")}><Plus size={16} />{p.newLabel}</Btn>}>{body}</Card>
        : <><PageHeader title={p.title} subtitle={p.subtitle} actions={<Btn onClick={() => open("new")}><Plus size={16} />{p.newLabel}</Btn>} /><Card>{body}</Card></>}

      <Modal open={editing !== null} onClose={() => !busy && setEditing(null)} wide title={editing === "new" ? p.newLabel : `ویرایش ${p.itemName}`}
        footer={<><Btn variant="ghost" onClick={() => setEditing(null)} disabled={busy}>انصراف</Btn>
          <Btn variant="dark" loading={busy} onClick={save}>{busy && progress !== null ? `در حال آپلود ${progress}٪` : "ذخیره"}</Btn></>}>
        {banner && <div role="alert" className="mb-4 rounded-2xl bg-danger/10 px-4 py-3 text-[13px] text-danger">{banner}</div>}
        <form onSubmit={(e) => { e.preventDefault(); void save(); }} className="grid gap-4 md:grid-cols-2">
          {p.fields.filter((f) => !f.show || f.show(values)).map((f) => (
            <Field key={f.name} label={`${f.label}${f.required ? " *" : ""}`} help={f.help} error={errors[f.name]} className={f.half ? "" : "md:col-span-2"} group={["image", "multiselect", "custom", "boolean", "search-select"].includes(f.type)}>
              <FieldInput def={f} values={values} value={values[f.name]} set={(v) => set(f.name, v)} row={editing !== "new" ? (editing as unknown as Values) : null} error={errors[f.name]} />
            </Field>))}
          <button type="submit" className="hidden" />
        </form>
      </Modal>
      {dialog}
    </>
  );
}

function FieldInput({ def, value, values, set, row, error }: { def: FieldDef; value: any; values: Values; set: (v: any) => void; row: Values | null; error?: string[] }) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const common = { className: `${inputCls} ${def.dir === "ltr" ? "text-left" : ""}`, dir: def.dir, placeholder: def.placeholder };
  switch (def.type) {
    case "text": return <input {...common} value={value ?? ""} onChange={(e) => set(e.target.value)} />;
    case "search-select": return <SearchSelect label={def.label} value={value ?? ""} onChange={set} options={def.options || []} />;
    case "number": return <input {...common} type="number" inputMode="numeric" value={value ?? ""} onChange={(e) => set(e.target.value)} />;
    case "textarea": return <textarea {...common} rows={3} value={value ?? ""} onChange={(e) => set(e.target.value)} />;
    case "datetime": return <input {...common} type="datetime-local" dir="ltr" value={value ?? ""} onChange={(e) => set(e.target.value)} />;
    case "boolean": return <Toggle checked={!!value} onChange={set} label={def.placeholder || "فعال"} />;
    case "select": return <select className={inputCls} value={value ?? ""} onChange={(e) => set(e.target.value)}>
      {!def.required && <option value="">— انتخاب نشده —</option>}{def.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
    case "multiselect": return <div className="flex flex-wrap gap-2">{def.options?.map((o) => { const on = (value || []).includes(o.value);
      return <button type="button" key={o.value} aria-pressed={on} onClick={() => set(on ? (value || []).filter((x: unknown) => x !== o.value) : [...(value || []), o.value])}
        className={`min-h-10 rounded-full border px-4 text-[12px] font-medium transition ${on ? "border-ink bg-primary" : "border-line bg-white hover:bg-surface-alt"}`}>{o.label}</button>; })}</div>;
    case "lines": return <textarea {...common} rows={4} value={(value || []).join("\n")} onChange={(e) => set(e.target.value.split("\n").map((x) => x.trim()).filter(Boolean))} />;
    case "image": return <ImageInput value={value} onChange={set} current={def.previewKey && row ? (row[def.previewKey] as string) : ""} />;
    case "custom": return <>{def.render?.({ value, values, set, error })}</>;
  }
}

function ImageInput({ value, onChange, current }: { value: File | null | undefined; onChange: (v: File | null | undefined) => void; current?: string }) {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!(value instanceof File)) { setPreview(""); return; }
    const url = URL.createObjectURL(value); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);
  const shown = value === null ? "" : preview || current || "";
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="grid h-24 w-36 place-items-center overflow-hidden rounded-2xl bg-surface-alt">
        {shown ? <img src={shown} alt="پیش‌نمایش" className="size-full object-cover" /> : <ImagePlus size={24} className="text-muted" />}</div>
      <div className="flex flex-col gap-2">
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-5 text-[12px] font-medium hover:bg-surface-alt">
          <ImagePlus size={15} />{shown ? "تغییر تصویر" : "انتخاب تصویر"}
          <input type="file" aria-label="انتخاب فایل تصویر" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) onChange(f); e.target.value = ""; }} /></label>
        {shown && <button type="button" onClick={() => onChange(null)} className="inline-flex min-h-9 items-center gap-1.5 text-[12px] text-danger"><X size={13} />حذف تصویر</button>}
        <span className="text-[11px] text-muted">JPEG، PNG یا WebP؛ تا ۱۵ مگابایت (به‌صورت WebP فشرده ذخیره می‌شود)</span>
      </div></div>
  );
}

export { Badge, toLocalInput };
