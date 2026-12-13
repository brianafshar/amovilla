import { useSyncExternalStore } from "react";

/** True while the hero search bar has scrolled out of view: the navbar then shows a compact search pill (Jabama-style). */
let docked = false;
const subs = new Set<() => void>();
export function setDocked(v: boolean) { if (v !== docked) { docked = v; subs.forEach((f) => f()); } }
export const useDocked = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => docked, () => false);
/** Scroll back to the hero and ask its search bar to open. */
export function openSearch() {
  window.scrollTo({ top: 0, behavior: "smooth" });
  window.dispatchEvent(new Event("amv:open-search"));
}
