import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import crypto from "node:crypto";
import { getDb } from "./db";
import { HttpError } from "./http";

export type Role = "guest" | "host" | "admin";
export interface SessionUser {
  id: number;
  mobile: string;
  name: string | null;
  role: Role;
  wallet_balance: number;
}

const COOKIE = "amv_session";
const MAX_AGE = 60 * 60 * 24 * 30;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET must be set (min 32 chars) in production");
    return new TextEncoder().encode("dev-only-secret-dev-only-secret-dev-only!!");
  }
  return new TextEncoder().encode(s);
}

/** Accepts 09xxxxxxxxx, +989…, 00989…, Persian/Arabic digits. Returns 09xxxxxxxxx or null. */
export function normalizeMobile(input: string): string | null {
  const digits = input
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[\s\-()]/g, "");
  let m = digits;
  if (m.startsWith("+98")) m = "0" + m.slice(3);
  else if (m.startsWith("0098")) m = "0" + m.slice(4);
  else if (m.startsWith("98") && m.length === 12) m = "0" + m.slice(2);
  return /^09\d{9}$/.test(m) ? m : null;
}

const hash = (mobile: string, code: string) =>
  crypto.createHash("sha256").update(`${mobile}:${code}:${process.env.AUTH_SECRET ?? "dev"}`).digest("hex");

export function issueOtp(mobile: string): { code: string; devMode: boolean } {
  const db = getDb();
  const now = Date.now();
  const prev = db.prepare("SELECT last_sent_at FROM otp_codes WHERE mobile = ?").get(mobile) as { last_sent_at: number } | undefined;
  if (prev && now - prev.last_sent_at < 30_000) throw new HttpError(429, "too_many_requests", "Please wait before requesting another code");
  const code = String(crypto.randomInt(10000, 100000));
  db.prepare(
    `INSERT INTO otp_codes (mobile, code_hash, expires_at, attempts, last_sent_at) VALUES (?,?,?,0,?)
     ON CONFLICT(mobile) DO UPDATE SET code_hash=excluded.code_hash, expires_at=excluded.expires_at, attempts=0, last_sent_at=excluded.last_sent_at`,
  ).run(mobile, hash(mobile, code), now + 120_000, now);
  // TODO: plug a real SMS provider here (e.g. Kavenegar / Ghasedak) and never return the code in production.
  const devMode = process.env.OTP_DEV_MODE === "1" && process.env.NODE_ENV !== "production";
  if (devMode) console.log(`[otp] ${mobile} -> ${code}`);
  return { code, devMode };
}

export function verifyOtp(mobile: string, code: string, name?: string): SessionUser {
  const db = getDb();
  const row = db.prepare("SELECT * FROM otp_codes WHERE mobile = ?").get(mobile) as
    | { code_hash: string; expires_at: number; attempts: number }
    | undefined;
  if (!row || row.expires_at < Date.now() || row.attempts >= 5) throw new HttpError(400, "invalid_code");
  const good = crypto.timingSafeEqual(Buffer.from(row.code_hash), Buffer.from(hash(mobile, code)));
  if (!good) {
    db.prepare("UPDATE otp_codes SET attempts = attempts + 1 WHERE mobile = ?").run(mobile);
    throw new HttpError(400, "invalid_code");
  }
  db.prepare("DELETE FROM otp_codes WHERE mobile = ?").run(mobile);
  let user = db.prepare("SELECT id, mobile, name, role, wallet_balance FROM users WHERE mobile = ?").get(mobile) as SessionUser | undefined;
  if (!user) {
    const r = db.prepare("INSERT INTO users (mobile, name) VALUES (?, ?)").run(mobile, name?.trim() || null);
    user = db.prepare("SELECT id, mobile, name, role, wallet_balance FROM users WHERE id = ?").get(r.lastInsertRowid) as SessionUser;
  } else if (name?.trim() && !user.name) {
    db.prepare("UPDATE users SET name = ? WHERE id = ?").run(name.trim(), user.id);
    user.name = name.trim();
  }
  return user;
}

export async function setSession(userId: number) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  cookies().set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}
export function clearSession() {
  cookies().set(COOKIE, "", { path: "/", maxAge: 0 });
}

/** Current user or null. Role is always read fresh from the DB. */
export async function getUser(): Promise<SessionUser | null> {
  const token = cookies().get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const row = getDb().prepare("SELECT id, mobile, name, role, wallet_balance FROM users WHERE id = ?").get(Number(payload.uid)) as SessionUser | undefined;
    return row ?? null;
  } catch {
    return null;
  }
}

export async function requireUser(roles?: Role[]): Promise<SessionUser> {
  const u = await getUser();
  if (!u) throw new HttpError(401, "unauthorized");
  if (roles && !roles.includes(u.role) && u.role !== "admin") throw new HttpError(403, "forbidden");
  return u;
}
