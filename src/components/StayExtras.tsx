"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Heart, MessageCircle, Send, Share2 } from "lucide-react";
import { useApp } from "./Providers";
import { api, errorText } from "@/lib/client";

export function StayActions({ id }: { id: number }) {
  const { t, favorites, toggleFavorite, toast } = useApp();
  const [copied, setCopied] = useState(false);
  const fav = favorites.has(id);
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={async () => {
        const url = window.location.href;
        try { if (navigator.share) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); setCopied(true); toast(t.ux.toast.copied); setTimeout(() => setCopied(false), 1800); } } catch { /* cancelled */ }
      }} className="btn-outline !px-4 !py-2.5"><Share2 size={16} />{copied ? t.stay.copied : t.stay.share}</button>
      <button type="button" aria-pressed={fav} onClick={() => toggleFavorite(id)} className="btn-outline !px-4 !py-2.5"><Heart size={16} className={fav ? "fill-danger text-danger" : ""} />{fav ? t.card.unfavorite : t.card.favorite}</button>
    </div>
  );
}

interface Msg { id: number; sender_id: number; body: string; created_at: string }
export function HostChat({ listingId, hostName, isOwner }: { listingId: number; hostName: string; isOwner: boolean }) {
  const { t, user, openLogin, toast } = useApp();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [me, setMe] = useState<number | null>(null);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try { const r = await api<{ messages: Msg[]; me: number }>(`/api/chat?listingId=${listingId}`); setMsgs(r.messages); setMe(r.me); } catch { /* not logged in */ }
  }, [listingId]);
  useEffect(() => { if (!open || !user) return; void load(); const h = setInterval(load, 8000); return () => clearInterval(h); }, [open, user, load]);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [msgs.length]);

  async function send() {
    const body = text.trim(); if (!body) return;
    setText("");
    try { await api("/api/chat", { method: "POST", json: { listingId, body } }); await load(); } catch (e) { setText(body); toast(errorText(e, t), "error"); }
  }
  if (isOwner) return null;
  return (
    <div id="chat" className="card-xl scroll-mt-28 p-6">
      <div className="flex items-center justify-between gap-4">
        <div><h2 className="text-xl font-semibold">{t.stay.chatWithHost}</h2><p className="text-sm text-muted">{t.stay.hostedBy(hostName)}</p></div>
        <button className="btn-dark !py-2.5" onClick={() => (user ? setOpen(!open) : openLogin(() => setOpen(true)))}><MessageCircle size={16} />{t.stay.chatWithHost}</button>
      </div>
      {open && user && (
        <div className="mt-5">
          <div className="max-h-72 min-h-32 space-y-2 overflow-y-auto rounded-lg2 bg-surface-alt p-4" aria-live="polite">
            {msgs.length === 0 && <p className="text-sm text-muted">{t.stay.chatEmpty}</p>}
            {msgs.map((m) => (
              <div key={m.id} className={`flex ${m.sender_id === me ? "justify-end" : "justify-start"}`}>
                <span className={`max-w-[80%] rounded-2xl px-4 py-2 text-[14px] ${m.sender_id === me ? "bg-ink text-white" : "bg-white"}`}>{m.body}</span>
              </div>
            ))}
            <div ref={end} />
          </div>
          <div className="mt-3 flex gap-2">
            <input className="input" value={text} placeholder={t.stay.chatPlaceholder} maxLength={1000} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} />
            <button className="btn-primary !px-5" onClick={send} aria-label={t.stay.send}><Send size={16} className="flip-rtl" /></button>
          </div>
        </div>
      )}
    </div>
  );
}
