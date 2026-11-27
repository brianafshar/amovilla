"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Accessible dialog: focus moves in, Tab is trapped, Esc and backdrop close it,
 * page scroll is locked and focus returns to the opener on close.
 */
export default function Modal({ onClose, label, children, placement = "center", className = "" }: {
  onClose: () => void; label: string; children: ReactNode; placement?: "center" | "sheet" | "top"; className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const el = box.current!;
    (el.querySelector<HTMLElement>("[autofocus],input,textarea,select") ?? el.querySelector<HTMLElement>(FOCUSABLE) ?? el).focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); close.current(); return; }
      if (e.key !== "Tab") return;
      const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.offsetParent !== null);
      if (!items.length) { e.preventDefault(); return; }
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; opener?.focus?.({ preventScroll: true }); };
  }, []);

  const pos = placement === "sheet" ? "items-end sm:items-center" : placement === "top" ? "items-start pt-24" : "items-center";
  return createPortal(
    <div className={`fixed inset-0 z-[100] flex justify-center bg-black/40 p-0 sm:p-4 ${pos}`} onMouseDown={(e) => e.target === e.currentTarget && close.current()}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className={`pop w-full outline-none ${className}`}>{children}</div>
    </div>,
    document.body,
  );
}
