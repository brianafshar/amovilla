import { useState } from "react";
import { MapPin, Navigation } from "lucide-react";

type Props = { title: string; latitude?: string | number | null; longitude?: string | number | null; mapsUrl?: string };

/** Stylised map that turns into the real Google map when touched. */
export default function MapPreview({ title, latitude, longitude, mapsUrl }: Props) {
  const lat = latitude == null || latitude === "" ? null : Number(latitude);
  const lng = longitude == null || longitude === "" ? null : Number(longitude);
  const live = lat != null && lng != null && Number.isFinite(lat) && Number.isFinite(lng);
  const href = mapsUrl || (live ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}` : "");
  const [phase, setPhase] = useState<"idle" | "opening" | "open">("idle");
  if (!live && !href) return null;

  const open = () => setPhase("opening");
  const stage = "relative block aspect-[4/3] w-full overflow-hidden rounded-xl2 bg-[#eae5da] shadow-[0_18px_40px_rgba(0,0,0,.14)] md:aspect-[21/9]";
  const fake = <div aria-hidden className={`absolute inset-0 origin-[50%_55%] transition-[transform,opacity,filter] duration-[800ms] ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none ${phase === "idle" ? "" : "scale-[2.6] blur-[2px]"} ${phase === "open" ? "pointer-events-none opacity-0" : ""}`}>
    <svg viewBox="0 0 600 300" preserveAspectRatio="xMidYMid slice" className="size-full">
      <rect width="600" height="300" fill="#eae5da" />
      <rect x="18" y="-10" width="130" height="68" rx="16" fill="#cfe1c3" /><rect x="400" y="170" width="150" height="100" rx="16" fill="#cfe1c3" />
      <g fill="none" strokeLinecap="round">
        <path d="M-10 70 L610 52" stroke="#fff" strokeWidth="14" /><path d="M-10 250 C140 205 250 170 400 160 S560 140 610 148" stroke="#fff" strokeWidth="12" />
        <path d="M130 -10 L150 310" stroke="#fff" strokeWidth="12" /><path d="M335 -10 L350 310" stroke="#fff" strokeWidth="12" />
        <path d="M-10 128 L610 150" stroke="#d3ccbd" strokeWidth="3" /><path d="M250 -10 L240 310" stroke="#d3ccbd" strokeWidth="3" /><path d="M470 -10 L480 310" stroke="#d3ccbd" strokeWidth="3" />
      </g>
      <g transform="translate(300 160)">
        <circle className="map-pulse" r="22" fill="#ff9a1f" /><ellipse cx="0" cy="3" rx="13" ry="4.5" fill="#000" opacity=".18" />
        <g className="map-pin"><path d="M0 0 C-9 -12 -19 -22 -19 -34 A19 19 0 1 1 19 -34 C19 -22 9 -12 0 0Z" fill="#ff9a1f" stroke="#111" strokeWidth="2.5" /><circle cy="-34" r="7" fill="#111" /></g>
      </g>
    </svg>
  </div>;
  const hint = <span className={`absolute bottom-3 start-3 rounded-full bg-white/95 px-4 py-2 text-[12px] font-semibold shadow-float transition-opacity ${phase === "idle" ? "" : "opacity-0"}`}>{live ? "برای دیدن نقشهٔ واقعی لمس کنید" : "باز کردن در گوگل‌مپ"}</span>;

  return <div>
    {live ? <div className={stage}>
      {phase !== "idle" && <iframe title={`نقشهٔ ${title}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen
        src={`https://maps.google.com/maps?q=${lat},${lng}&z=16&hl=fa&output=embed`} onLoad={() => window.setTimeout(() => setPhase("open"), 450)}
        className={`absolute inset-0 size-full border-0 transition-opacity duration-700 motion-reduce:transition-none ${phase === "open" ? "opacity-100" : "opacity-0"}`} />}
      {fake}
      {phase === "idle" && <button type="button" onClick={open} aria-label="نمایش نقشهٔ واقعی" className="absolute inset-0 cursor-pointer" />}
      {hint}
    </div> : <a href={href} target="_blank" rel="noopener noreferrer" className={stage} aria-label="باز کردن در گوگل‌مپ">{fake}{hint}</a>}
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[13px]">
      <span className="inline-flex items-center gap-1.5 font-medium"><MapPin size={16} className="text-[#ff9a1f]" />{title}</span>
      {href && <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-[#b45309] hover:underline"><Navigation size={14} />مسیریابی در گوگل‌مپ</a>}
    </div>
  </div>;
}
