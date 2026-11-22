"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useApp } from "./Providers";

/** Horizontal snap slider with Terra-style round arrow buttons (RTL aware) and a thin progress bar. */
export default function Rail({ children }: { children: ReactNode }) {
  const { t, locale } = useApp();
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState({ progress: 0, canPrev: false, canNext: true });
  const rtl = locale === "fa";

  const measure = useCallback(() => {
    const el = ref.current; if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft);
    setP({ progress: max > 0 ? Math.min(1, pos / max) : 1, canPrev: pos > 4, canNext: pos < max - 4 });
  }, []);
  useEffect(() => { measure(); const el = ref.current; const ro = new ResizeObserver(measure); if (el) ro.observe(el); return () => ro.disconnect(); }, [measure]);

  const go = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * (rtl ? -1 : 1) * ref.current.clientWidth * 0.8, behavior: "smooth" });
  const Prev = rtl ? ArrowRight : ArrowLeft;
  const Next = rtl ? ArrowLeft : ArrowRight;
  const btn = (on: boolean) => `grid h-11 w-11 place-items-center rounded-full border transition-colors ${on ? "border-primary bg-primary hover:bg-primary-hover" : "border-line text-muted/60"}`;

  return (
    <div>
      <div ref={ref} onScroll={measure} className="no-scrollbar -mx-2 flex snap-x snap-mandatory gap-5 overflow-x-auto px-2 pb-2">{children}</div>
      <div className="mt-5 flex items-center gap-5">
        <div className="relative h-0.5 flex-1 rounded bg-line"><div className="absolute inset-y-0 start-0 rounded bg-ink" style={{ width: `${Math.max(12, p.progress * 100)}%` }} /></div>
        <div className="flex gap-2">
          <button type="button" aria-label={t.sections.prev} onClick={() => go(-1)} disabled={!p.canPrev} className={btn(p.canPrev)}><Prev size={18} /></button>
          <button type="button" aria-label={t.sections.next} onClick={() => go(1)} disabled={!p.canNext} className={btn(p.canNext)}><Next size={18} /></button>
        </div>
      </div>
    </div>
  );
}
