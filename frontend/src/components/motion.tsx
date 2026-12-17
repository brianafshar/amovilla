import { createElement, useCallback, useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { faNum } from "../lib/format";

export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Fades + lifts its children into place the first time they scroll into view. */
export function Reveal({ as = "div", delay = 0, className = "", children, ...rest }: { as?: ElementType; delay?: number; className?: string; children?: ReactNode; id?: string }) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || typeof IntersectionObserver === "undefined") { setShown(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return createElement(as, { ref, className: `reveal ${shown ? "in" : ""} ${className}`, style: { "--d": `${delay}ms` } as CSSProperties, ...rest }, children);
}

/** Counts up to `value` when scrolled into view. */
export function CountUp({ value, duration = 1200 }: { value: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(reducedMotion() ? value : 0);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) { setN(value); return; }
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => { const k = Math.min(1, (t - t0) / duration); setN(Math.round(value * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value, duration]);
  return <span ref={ref}>{faNum(n)}</span>;
}

/** Moves `el` slower than the page while the hero is on screen. */
export function useParallax(factor = 0.25) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    let raf = 0;
    const update = () => { raf = 0; const y = Math.min(window.scrollY, 900); el.style.transform = `translate3d(0,${y * factor}px,0) scale(1.12)`; };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); if (raf) cancelAnimationFrame(raf); };
  }, [factor]);
  return ref;
}

/** Subtle 3D tilt that follows the pointer (fine pointers only). */
export function Tilt({ children, className = "", max = 9 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const enabled = typeof window !== "undefined" && !reducedMotion() && window.matchMedia("(pointer: fine)").matches;
  const move = (e: React.PointerEvent) => {
    const el = ref.current; if (!el || !enabled) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${px * max}deg) rotateX(${-py * max}deg) scale(1.02)`;
  };
  const leave = () => { if (ref.current) ref.current.style.transform = ""; };
  return <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={`transition-transform duration-300 ease-out will-change-transform ${className}`}>{children}</div>;
}

/** Horizontal scroll-snap carousel with Jabama-style arrows and a thin progress bar. RTL aware. */
export function Carousel({ children, label, itemClass = "w-[72%] sm:w-[44%] md:w-[31%] lg:w-[23.6%]" }: { children: ReactNode[]; label: string; itemClass?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ p: 0, canPrev: false, canNext: false });
  const measure = useCallback(() => {
    const el = track.current; if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const at = Math.abs(el.scrollLeft);
    setPos({ p: max > 0 ? at / max : 0, canPrev: at > 4, canNext: at < max - 4 });
  }, []);
  useEffect(() => {
    measure();
    const el = track.current; if (!el) return;
    const ro = new ResizeObserver(measure); ro.observe(el);
    return () => ro.disconnect();
  }, [measure, children.length]);
  // In RTL, "next" moves toward the left (negative scrollLeft).
  const by = (dir: 1 | -1) => track.current?.scrollBy({ left: -dir * track.current.clientWidth * 0.85, behavior: reducedMotion() ? "auto" : "smooth" });
  const btn = "grid size-11 place-items-center rounded-full border transition disabled:opacity-35";
  const hasOverflow = pos.canPrev || pos.canNext;
  return (
    <div>
      <div ref={track} onScroll={measure} role="region" aria-label={label} tabIndex={0} className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-2 md:gap-6">
        {children.map((c, i) => <div key={i} className={`shrink-0 snap-start ${itemClass}`}>{c}</div>)}
      </div>
      {hasOverflow && <div className="mt-6 flex items-center gap-4">
        <div className="h-[2px] flex-1 overflow-hidden rounded-full bg-line" aria-hidden><div className="h-full origin-right rounded-full bg-ink transition-[width] duration-200" style={{ width: `${Math.max(12, pos.p * 100)}%` }} /></div>
        <div className="flex gap-2">
          <button aria-label="قبلی" disabled={!pos.canPrev} onClick={() => by(-1)} className={`${btn} border-line hover:bg-surface-alt`}><ChevronRight size={18} /></button>
          <button aria-label="بعدی" disabled={!pos.canNext} onClick={() => by(1)} className={`${btn} border-ink bg-primary hover:bg-primary-hover`}><ChevronLeft size={18} /></button>
        </div>
      </div>}
    </div>
  );
}

/** Decorative drifting shapes; purely visual. */
export function FloatingShapes() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <span className="absolute -start-10 top-10 size-36 animate-blob bg-primary/50 blur-[2px] motion-safe:animate-blob" />
      <span className="absolute end-[8%] top-[14%] size-5 rounded-full bg-primary motion-safe:animate-float" />
      <span className="absolute bottom-[12%] end-[3%] size-14 rotate-45 rounded-2xl border border-ink/10 motion-safe:animate-floatSlow" />
      <svg className="absolute -bottom-24 -start-24 size-72 text-line motion-safe:animate-spinSlow" viewBox="0 0 100 100" fill="none"><circle cx="50" cy="50" r="48" stroke="currentColor" strokeWidth=".4" strokeDasharray="1 2.4" /><circle cx="50" cy="2" r="2.4" fill="#C8F26B" stroke="#111" strokeWidth=".4" /></svg>
    </div>
  );
}
