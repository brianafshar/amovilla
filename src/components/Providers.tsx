"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getDict, type Dict, type Locale } from "@/i18n";
import { api } from "@/lib/client";
import AuthModal from "./AuthModal";
import Modal from "./Modal";
import { X } from "lucide-react";

export interface User { id: number; mobile: string; name: string | null; role: "guest" | "host" | "admin"; wallet_balance: number }

interface Ctx {
  locale: Locale;
  t: Dict;
  user: User | null;
  userLoaded: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  openLogin: (after?: () => void) => void;
  favorites: Set<number>;
  toggleFavorite: (id: number) => Promise<void>;
  toast: (message: string, kind?: "success" | "error") => void;
  confirm: (o: ConfirmOpts) => Promise<boolean>;
}
export interface ConfirmOpts { title: string; body?: string; confirmLabel: string; cancelLabel: string; danger?: boolean }
interface ToastItem { id: number; message: string; kind: "success" | "error" }
const C = createContext<Ctx | null>(null);

export function useApp() {
  const v = useContext(C);
  if (!v) throw new Error("useApp outside Providers");
  return v;
}

export default function Providers({ locale, children }: { locale: Locale; children: ReactNode }) {
  const t = useMemo(() => getDict(locale), [locale]);
  const [user, setUser] = useState<User | null>(null);
  const [userLoaded, setLoaded] = useState(false);
  const [favorites, setFavorites] = useState<Set<number>>(new Set());
  const [loginOpen, setLoginOpen] = useState(false);
  const [after, setAfter] = useState<(() => void) | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{ o: ConfirmOpts; resolve: (v: boolean) => void } | null>(null);

  const toast = useCallback((message: string, kind: "success" | "error" = "success") => {
    const id = Date.now() + Math.random();
    setToasts((l) => [...l.slice(-2), { id, message, kind }]);
    setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), kind === "error" ? 6000 : 3500);
  }, []);
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setConfirmState({ o, resolve })), []);

  const loadFavs = useCallback(async () => {
    try { const r = await api<{ ids: number[] }>("/api/favorites"); setFavorites(new Set(r.ids)); } catch { setFavorites(new Set()); }
  }, []);
  const refreshUser = useCallback(async () => {
    try {
      const r = await api<{ user: User | null }>("/api/auth/me");
      setUser(r.user);
      if (r.user) await loadFavs(); else setFavorites(new Set());
    } finally { setLoaded(true); }
  }, [loadFavs]);
  useEffect(() => { void refreshUser(); }, [refreshUser]);
  useEffect(() => { document.cookie = `amv_locale=${locale}; path=/; max-age=31536000; samesite=lax`; }, [locale]);

  const logout = useCallback(async () => { await api("/api/auth/logout", { method: "POST" }); setUser(null); setFavorites(new Set()); toast(t.ux.toast.loggedOut); }, [toast, t]);
  const openLogin = useCallback((cb?: () => void) => { setAfter(() => cb ?? null); setLoginOpen(true); }, []);
  const toggleFavorite = useCallback(async (id: number) => {
    if (!user) { openLogin(() => void toggleFavorite(id)); return; }
    const had = favorites.has(id);
    setFavorites((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
    toast(had ? t.ux.toast.favRemoved : t.ux.toast.favAdded);
    try { await api("/api/favorites", { method: "POST", json: { listingId: id } }); } catch { void loadFavs(); toast(t.errors.generic, "error"); }
  }, [user, openLogin, loadFavs, favorites, toast, t]);

  return (
    <C.Provider value={{ locale, t, user, userLoaded, refreshUser, logout, openLogin, favorites, toggleFavorite, toast, confirm }}>
      {children}
      {loginOpen && (
        <AuthModal
          onClose={() => setLoginOpen(false)}
          onDone={async () => { setLoginOpen(false); await refreshUser(); toast(t.ux.toast.loggedIn); after?.(); }}
        />
      )}
      {confirmState && (
        <Modal label={confirmState.o.title} placement="sheet" className="max-w-md" onClose={() => { confirmState.resolve(false); setConfirmState(null); }}>
          <div className="rounded-t-xl2 bg-surface p-7 sm:rounded-xl2">
            <h2 className="text-xl font-semibold">{confirmState.o.title}</h2>
            {confirmState.o.body && <p className="mt-2 whitespace-pre-line text-[14px] leading-7 text-muted">{confirmState.o.body}</p>}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button className="btn-outline" onClick={() => { confirmState.resolve(false); setConfirmState(null); }}>{confirmState.o.cancelLabel}</button>
              <button className={confirmState.o.danger ? "btn bg-danger text-white hover:bg-danger/90" : "btn-primary"} onClick={() => { confirmState.resolve(true); setConfirmState(null); }}>{confirmState.o.confirmLabel}</button>
            </div>
          </div>
        </Modal>
      )}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[120] flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite" aria-atomic="false">
        {toasts.map((x) => (
          <div key={x.id} role={x.kind === "error" ? "alert" : "status"} className={`pop pointer-events-auto flex max-w-md items-center gap-3 rounded-full py-3 ps-5 pe-3 text-[14px] shadow-float ${x.kind === "error" ? "bg-danger text-white" : "bg-ink text-white"}`}>
            <span>{x.message}</span>
            <button aria-label={t.common.close} className="grid h-8 w-8 shrink-0 place-items-center rounded-full hover:bg-white/15" onClick={() => setToasts((l) => l.filter((i) => i.id !== x.id))}><X size={15} /></button>
          </div>
        ))}
      </div>
    </C.Provider>
  );
}
