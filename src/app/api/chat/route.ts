import { z } from "zod";
import { ok, readJson, route, HttpError } from "@/server/http";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
export const dynamic = "force-dynamic";

/** Guest: ?listingId=ID → my thread with that listing's host. Host: ?inbox=1 → all threads on my listings. */
export const GET = route(async (req: Request) => {
  const u = await requireUser();
  const sp = new URL(req.url).searchParams;
  const db = getDb();
  if (sp.get("inbox")) {
    const threads = db.prepare(`SELECT t.id, t.listing_id, l.title_fa, l.title_en, g.name AS guest_name,
        (SELECT body FROM chat_messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_body
        FROM chat_threads t JOIN listings l ON l.id = t.listing_id JOIN users g ON g.id = t.guest_id
        WHERE l.host_id = ? ORDER BY t.id DESC`).all(u.id);
    return ok({ threads });
  }
  const threadId = sp.get("threadId");
  let thread: { id: number } | undefined;
  if (threadId) {
    thread = db.prepare(`SELECT t.id FROM chat_threads t JOIN listings l ON l.id = t.listing_id WHERE t.id = ? AND (t.guest_id = ? OR l.host_id = ?)`).get(Number(threadId), u.id, u.id) as typeof thread;
  } else {
    thread = db.prepare("SELECT id FROM chat_threads WHERE listing_id = ? AND guest_id = ?").get(Number(sp.get("listingId")), u.id) as typeof thread;
  }
  if (!thread) return ok({ threadId: null, messages: [], me: u.id });
  const messages = db.prepare("SELECT id, sender_id, body, created_at FROM chat_messages WHERE thread_id = ? ORDER BY id").all(thread.id);
  return ok({ threadId: thread.id, messages, me: u.id });
});

/** Guest: {listingId, body}. Host replying: {threadId, body}. */
export const POST = route(async (req: Request) => {
  const u = await requireUser();
  const b = z.object({ listingId: z.number().int().optional(), threadId: z.number().int().optional(), body: z.string().trim().min(1).max(1000) }).parse(await readJson(req));
  const db = getDb();
  let threadId = b.threadId;
  if (threadId) {
    const t = db.prepare(`SELECT t.id FROM chat_threads t JOIN listings l ON l.id = t.listing_id WHERE t.id = ? AND (t.guest_id = ? OR l.host_id = ?)`).get(threadId, u.id, u.id);
    if (!t) throw new HttpError(403, "forbidden");
  } else if (b.listingId) {
    const l = db.prepare("SELECT host_id FROM listings WHERE id = ? AND status='approved'").get(b.listingId) as { host_id: number } | undefined;
    if (!l) throw new HttpError(404, "not_found");
    if (l.host_id === u.id) throw new HttpError(400, "own_listing");
    db.prepare("INSERT OR IGNORE INTO chat_threads (listing_id, guest_id) VALUES (?,?)").run(b.listingId, u.id);
    threadId = (db.prepare("SELECT id FROM chat_threads WHERE listing_id = ? AND guest_id = ?").get(b.listingId, u.id) as { id: number }).id;
  } else throw new HttpError(400, "listing_or_thread_required");
  db.prepare("INSERT INTO chat_messages (thread_id, sender_id, body) VALUES (?,?,?)").run(threadId, u.id, b.body);
  return ok({ threadId }, { status: 201 });
});
