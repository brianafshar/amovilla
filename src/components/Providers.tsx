"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getDict, type Dict, type Locale } from "@/i18n";
import { api } from "@/lib/client";
import AuthModal from "./AuthModal";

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
}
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

  const logout = useCallback(async () => { await api("/api/auth/logout", { method: "POST" }); setUser(null); setFavorites(new Set()); }, []);
  const openLogin = useCallback((cb?: () => void) => { setAfter(() => cb ?? null); setLoginOpen(true); }, []);
  const toggleFavorite = useCallback(async (id: number) => {
    if (!user) { openLogin(() => void toggleFavorite(id)); return; }
    setFavorites((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
    try { await api("/api/favorites", { method: "POST", json: { listingId: id } }); } catch { void loadFavs(); }
  }, [user, openLogin, loadFavs]);

  return (
    <C.Provider value={{ locale, t, user, userLoaded, refreshUser, logout, openLogin, favorites, toggleFavorite }}>
      {children}
      {loginOpen && (
        <AuthModal
          onClose={() => setLoginOpen(false)}
          onDone={async () => { setLoginOpen(false); await refreshUser(); after?.(); }}
        />
      )}
    </C.Provider>
  );
}
