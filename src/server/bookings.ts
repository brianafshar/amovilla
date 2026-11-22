import crypto from "node:crypto";
import { getDb } from "./db";
import { HttpError } from "./http";
import { isAvailable, quoteFor } from "./listings";
import { todayISO } from "@/lib/dates";
import { refundFraction } from "@/lib/pricing";

export interface BookingRow {
  id: number; code: string; listing_id: number; unit_id: number | null; guest_id: number;
  check_in: string; check_out: string; guests: number; nights: number; breakdown: string; total: number;
  status: string; refund_amount: number; expires_at: number | null; created_at: string;
}

const PAY_WINDOW_MS = 15 * 60 * 1000;
const HOST_APPROVAL_PAY_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Lazy state sync: expire unpaid bookings, complete past stays. Called before any booking read. */
export function syncBookingStatuses() {
  const db = getDb();
  db.prepare("UPDATE bookings SET status='expired' WHERE status='pending_payment' AND expires_at IS NOT NULL AND expires_at < ?").run(Date.now());
  db.prepare("UPDATE bookings SET status='completed' WHERE status='confirmed' AND check_out < ?").run(todayISO());
}

const newCode = () => "AMV-" + crypto.randomBytes(4).toString("hex").toUpperCase();

export function createBooking(userId: number, input: { listingId: number; unitId?: number | null; checkIn: string; checkOut: string; guests: number }): BookingRow {
  const db = getDb();
  const tx = db.transaction(() => {
    syncBookingStatuses();
    const l = db.prepare("SELECT id, type, host_id, status, instant_book FROM listings WHERE id = ?").get(input.listingId) as
      | { id: number; type: string; host_id: number; status: string; instant_book: number }
      | undefined;
    if (!l || l.status !== "approved") throw new HttpError(404, "listing_not_found");
    if (l.host_id === userId) throw new HttpError(400, "own_listing", "You can't book your own listing");
    if (input.checkIn < todayISO()) throw new HttpError(400, "past_date");
    const unitId = l.type === "complex" ? input.unitId ?? null : null;
    if (l.type === "complex" && !unitId) throw new HttpError(400, "unit_required");
    const q = quoteFor(db, l.id, unitId, input.checkIn, input.checkOut, input.guests);
    if (!q) throw new HttpError(404, "listing_not_found");
    if (!q.ok) throw new HttpError(400, q.reason ?? "invalid_quote");
    if (!isAvailable(db, l.id, unitId, input.checkIn, input.checkOut)) throw new HttpError(409, "unavailable", "Dates are no longer available");
    const status = l.instant_book ? "pending_payment" : "pending_host";
    const expires = l.instant_book ? Date.now() + PAY_WINDOW_MS : null;
    const code = newCode();
    const r = db
      .prepare(
        `INSERT INTO bookings (code, listing_id, unit_id, guest_id, check_in, check_out, guests, nights, breakdown, total, status, expires_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(code, l.id, unitId, userId, input.checkIn, input.checkOut, input.guests, q.nights, JSON.stringify(q), q.total, status, expires);
    return db.prepare("SELECT * FROM bookings WHERE id = ?").get(r.lastInsertRowid) as BookingRow;
  });
  return tx.immediate();
}

export function getBookingForUser(code: string, userId: number): BookingRow {
  syncBookingStatuses();
  const b = getDb().prepare("SELECT * FROM bookings WHERE code = ?").get(code) as BookingRow | undefined;
  if (!b) throw new HttpError(404, "booking_not_found");
  const host = getDb().prepare("SELECT host_id FROM listings WHERE id = ?").get(b.listing_id) as { host_id: number };
  if (b.guest_id !== userId && host.host_id !== userId) throw new HttpError(403, "forbidden");
  return b;
}

export function payBooking(userId: number, code: string, method: "gateway" | "wallet") {
  const db = getDb();
  const tx = db.transaction(() => {
    syncBookingStatuses();
    const b = db.prepare("SELECT * FROM bookings WHERE code = ? AND guest_id = ?").get(code, userId) as BookingRow | undefined;
    if (!b) throw new HttpError(404, "booking_not_found");
    if (b.status === "confirmed") return b; // idempotent
    if (b.status !== "pending_payment") throw new HttpError(409, "not_payable", `Booking is ${b.status}`);
    if (method === "wallet") {
      const u = db.prepare("SELECT wallet_balance FROM users WHERE id = ?").get(userId) as { wallet_balance: number };
      if (u.wallet_balance < b.total) throw new HttpError(402, "insufficient_wallet");
      db.prepare("UPDATE users SET wallet_balance = wallet_balance - ? WHERE id = ?").run(b.total, userId);
      db.prepare("INSERT INTO wallet_transactions (user_id, amount, reason, booking_id) VALUES (?,?,?,?)").run(userId, -b.total, "booking_payment", b.id);
    }
    // TODO: replace with a real gateway (Zarinpal / IDPay / Shaparak): create payment → redirect → verify callback.
    db.prepare("INSERT INTO payments (booking_id, amount, method, status, ref) VALUES (?,?,?,'paid',?)").run(b.id, b.total, method, "DEMO-" + crypto.randomBytes(5).toString("hex"));
    db.prepare("UPDATE bookings SET status='confirmed', expires_at=NULL WHERE id = ?").run(b.id);
    return db.prepare("SELECT * FROM bookings WHERE id = ?").get(b.id) as BookingRow;
  });
  return tx.immediate();
}

export function cancelBooking(userId: number, code: string) {
  const db = getDb();
  const tx = db.transaction(() => {
    syncBookingStatuses();
    const b = db.prepare("SELECT * FROM bookings WHERE code = ? AND guest_id = ?").get(code, userId) as BookingRow | undefined;
    if (!b) throw new HttpError(404, "booking_not_found");
    if (!["pending_host", "pending_payment", "confirmed"].includes(b.status)) throw new HttpError(409, "not_cancellable");
    let refund = 0;
    if (b.status === "confirmed") {
      const l = db.prepare("SELECT cancellation_policy FROM listings WHERE id = ?").get(b.listing_id) as { cancellation_policy: string };
      refund = Math.round(b.total * refundFraction(l.cancellation_policy, b.check_in));
      if (refund > 0) {
        db.prepare("UPDATE users SET wallet_balance = wallet_balance + ? WHERE id = ?").run(refund, userId);
        db.prepare("INSERT INTO wallet_transactions (user_id, amount, reason, booking_id) VALUES (?,?,?,?)").run(userId, refund, "booking_refund", b.id);
      }
    }
    db.prepare("UPDATE bookings SET status='cancelled', refund_amount=?, expires_at=NULL WHERE id=?").run(refund, b.id);
    return db.prepare("SELECT * FROM bookings WHERE id = ?").get(b.id) as BookingRow;
  });
  return tx.immediate();
}

/** Host accepts or declines a request-to-book. */
export function hostDecision(hostId: number, code: string, accept: boolean) {
  const db = getDb();
  const tx = db.transaction(() => {
    syncBookingStatuses();
    const b = db.prepare(`SELECT b.* FROM bookings b JOIN listings l ON l.id = b.listing_id WHERE b.code = ? AND l.host_id = ?`).get(code, hostId) as BookingRow | undefined;
    if (!b) throw new HttpError(404, "booking_not_found");
    if (b.status !== "pending_host") throw new HttpError(409, "not_pending");
    if (accept) db.prepare("UPDATE bookings SET status='pending_payment', expires_at=? WHERE id=?").run(Date.now() + HOST_APPROVAL_PAY_WINDOW_MS, b.id);
    else db.prepare("UPDATE bookings SET status='cancelled' WHERE id=?").run(b.id);
    return db.prepare("SELECT * FROM bookings WHERE id = ?").get(b.id) as BookingRow;
  });
  return tx.immediate();
}

export function listBookingsForGuest(userId: number) {
  syncBookingStatuses();
  return getDb()
    .prepare(
      `SELECT b.*, l.title_fa, l.title_en, l.seed, l.scene, l.type, l.cancellation_policy, l.id AS lid,
              c.name_fa AS city_fa, c.name_en AS city_en,
              EXISTS(SELECT 1 FROM reviews r WHERE r.booking_id = b.id) AS reviewed
       FROM bookings b JOIN listings l ON l.id = b.listing_id JOIN cities c ON c.slug = l.city_slug
       WHERE b.guest_id = ? ORDER BY b.id DESC`,
    )
    .all(userId) as (BookingRow & { title_fa: string; title_en: string; seed: string; scene: string; type: string; cancellation_policy: string; lid: number; city_fa: string; city_en: string; reviewed: number })[];
}

export function listBookingsForHost(hostId: number) {
  syncBookingStatuses();
  return getDb()
    .prepare(
      `SELECT b.*, l.title_fa, l.title_en, u.name AS guest_name, u.mobile AS guest_mobile
       FROM bookings b JOIN listings l ON l.id = b.listing_id JOIN users u ON u.id = b.guest_id
       WHERE l.host_id = ? ORDER BY b.id DESC`,
    )
    .all(hostId) as (BookingRow & { title_fa: string; title_en: string; guest_name: string | null; guest_mobile: string })[];
}

export function addReview(userId: number, code: string, rating: number, comment: string) {
  const db = getDb();
  const tx = db.transaction(() => {
    syncBookingStatuses();
    const b = db.prepare("SELECT * FROM bookings WHERE code = ? AND guest_id = ?").get(code, userId) as BookingRow | undefined;
    if (!b) throw new HttpError(404, "booking_not_found");
    if (b.status !== "completed") throw new HttpError(409, "stay_not_completed", "Only guests with a completed stay can review");
    if (db.prepare("SELECT 1 FROM reviews WHERE booking_id = ?").get(b.id)) throw new HttpError(409, "already_reviewed");
    db.prepare("INSERT INTO reviews (booking_id, listing_id, user_id, rating, comment) VALUES (?,?,?,?,?)").run(b.id, b.listing_id, userId, rating, comment);
    const agg = db.prepare("SELECT AVG(rating) a, COUNT(*) c FROM reviews WHERE listing_id = ?").get(b.listing_id) as { a: number; c: number };
    db.prepare("UPDATE listings SET rating_avg = ?, review_count = ? WHERE id = ?").run(Math.round(agg.a * 10) / 10, agg.c, b.listing_id);
  });
  tx.immediate();
}
