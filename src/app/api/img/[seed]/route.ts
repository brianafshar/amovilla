/**
 * Generated placeholder scenes (no external image hosts needed).
 * GET /api/img/{seed}?k=villa|forest|sea|desert|city  → deterministic SVG illustration.
 * Replace `listings.seed` usage with real photo URLs when you have them.
 */
import fs from "node:fs";
import path from "node:path";

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed: number) {
  let a = seed;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const SKIES = [
  ["#8EC5F0", "#E8F4FC"], // clear day
  ["#9FD0F5", "#F6EBD3"], // warm day
  ["#F4B98A", "#FBE7C6"], // golden hour
  ["#7FA7D9", "#DCE9F5"], // soft overcast
];
const f = (n: number) => n.toFixed(1);

function hills(r: () => number, y: number, amp: number, color: string, op = 1) {
  let d = `M0 ${y}`;
  for (let x = 0; x <= 800; x += 100) d += ` Q${x + 50} ${f(y - amp * (0.3 + r()))} ${x + 100} ${f(y - amp * 0.2 * r())}`;
  return `<path d="${d} V600 H0Z" fill="${color}" opacity="${op}"/>`;
}
function window(x: number, y: number, w: number, h: number, lit: boolean) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${lit ? "#FFE9A8" : "#2B3A44"}" opacity="${lit ? 0.95 : 0.8}"/>`;
}

function villa(r: () => number) {
  const hx = 190 + r() * 120;
  return `
  ${hills(r, 330, 60, "#9CC58B")}
  <rect y="360" width="800" height="240" fill="#7DB36A"/>
  <rect y="420" width="800" height="180" fill="#6AA85B"/>
  <rect x="${f(hx)}" y="250" width="320" height="130" fill="#F3EFE8"/>
  <rect x="${f(hx + 40)}" y="215" width="190" height="40" fill="#D9D2C4"/>
  <rect x="${f(hx - 14)}" y="240" width="348" height="14" rx="3" fill="#2A2A2A"/>
  <rect x="${f(hx + 230)}" y="250" width="90" height="130" fill="#A9794A"/>
  ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${f(hx + 236 + i * 14)}" y="250" width="5" height="130" fill="#8A5F36"/>`).join("")}
  ${window(hx + 24, 275, 80, 70, r() > 0.3)}${window(hx + 118, 275, 80, 70, true)}
  <rect x="${f(hx - 60)}" y="400" width="440" height="70" rx="22" fill="#4FB6D8"/>
  <rect x="${f(hx - 46)}" y="410" width="412" height="50" rx="16" fill="#8FE0F2"/>
  <path d="M${f(hx - 20)} 430 q40 -8 80 0 t80 0 t80 0 t80 0" stroke="#fff" stroke-width="3" fill="none" opacity=".6"/>
  <ellipse cx="90" cy="372" rx="46" ry="60" fill="#3D7F3A"/><rect x="86" y="410" width="8" height="40" fill="#5B3A22"/>
  <ellipse cx="720" cy="380" rx="40" ry="52" fill="#3D7F3A"/><rect x="716" y="415" width="8" height="40" fill="#5B3A22"/>`;
}
function forest(r: () => number) {
  const tree = (x: number, y: number, s: number, c: string) =>
    `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})"><polygon points="0,-120 36,-50 18,-50 48,10 -48,10 -18,-50 -36,-50" fill="${c}"/><rect x="-5" y="10" width="10" height="26" fill="#4A3320"/></g>`;
  let back = "", front = "";
  for (let i = 0; i < 16; i++) back += tree(i * 52 + r() * 20, 380 + r() * 30, 0.9 + r() * 0.5, i % 2 ? "#2F6B4B" : "#3A7C58");
  for (let i = 0; i < 9; i++) front += tree(i * 100 - 20 + r() * 40, 520 + r() * 40, 1.4 + r() * 0.8, i % 2 ? "#1F5236" : "#25603F");
  const cx = 300 + r() * 160;
  return `
  ${hills(r, 300, 70, "#5E9A78")}${hills(r, 350, 50, "#3F7C5B")}
  <rect y="400" width="800" height="200" fill="#2E6A47"/>
  ${back}
  <polygon points="${f(cx - 110)},470 ${f(cx)},300 ${f(cx + 110)},470" fill="#B9835A"/>
  <polygon points="${f(cx - 110)},470 ${f(cx)},300 ${f(cx + 110)},470" fill="none" stroke="#6E4527" stroke-width="8" stroke-linejoin="round"/>
  <polygon points="${f(cx - 36)},470 ${f(cx)},385 ${f(cx + 36)},470" fill="#FFE29A"/>
  <rect x="${f(cx - 4)}" y="385" width="8" height="85" fill="#6E4527"/>
  ${front}
  <rect y="500" width="800" height="100" fill="#fff" opacity=".07"/>`;
}
function sea(r: () => number) {
  const sx = 520 + r() * 160;
  return `
  <rect y="330" width="800" height="270" fill="#2E9CC6"/>
  <rect y="330" width="800" height="90" fill="#58BBDF"/>
  <rect x="${f(sx - 30)}" y="330" width="60" height="150" fill="#FFF3C4" opacity=".35"/>
  ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${f(r() * 300)} ${360 + i * 28} q40 -10 80 0 t80 0 t80 0 t80 0" stroke="#fff" stroke-width="2.5" fill="none" opacity=".55"/>`).join("")}
  <path d="M0 500 Q200 470 420 505 T800 490 V600 H0Z" fill="#F1DDB0"/>
  <path d="M0 540 Q250 520 480 548 T800 535 V600 H0Z" fill="#E6CB93"/>
  <g transform="translate(150 470)"><rect x="-3" y="0" width="6" height="90" fill="#6B4A2B" transform="rotate(8)"/><path d="M-70 -4 Q0 -70 70 -4Z" fill="#E5484D"/><path d="M-70 -4 Q-35 -40 0 -4Z" fill="#fff" opacity=".85"/></g>
  <g transform="translate(640 400)"><rect x="-4" y="-10" width="8" height="120" fill="#7A5232" transform="rotate(-6)"/>
    <path d="M0 -10 q-50 -10 -70 30 M0 -10 q50 -10 70 30 M0 -10 q-20 -50 -60 -40 M0 -10 q20 -50 60 -40" stroke="#2F7A3A" stroke-width="9" fill="none" stroke-linecap="round"/></g>`;
}
function desert(r: () => number) {
  const cx = 250 + r() * 200;
  return `
  <path d="M0 380 Q180 310 380 370 T800 350 V600 H0Z" fill="#E8C48E"/>
  <path d="M0 450 Q220 390 450 450 T800 430 V600 H0Z" fill="#D9AE72"/>
  <rect y="500" width="800" height="100" fill="#C99B5F"/>
  <rect x="${f(cx - 150)}" y="330" width="300" height="170" fill="#D8A66A"/>
  <path d="M${f(cx - 150)} 330 q150 -110 300 0Z" fill="#C98B4C"/>
  <rect x="${f(cx - 8)}" y="248" width="16" height="30" fill="#C98B4C"/>
  ${[-100, 0, 100].map((dx) => `<path d="M${f(cx + dx - 32)} 500 V400 a32 32 0 0 1 64 0 V500Z" fill="#6E3F1F"/>
     <path d="M${f(cx + dx - 22)} 500 V404 a22 22 0 0 1 44 0 V500Z" fill="#FFE29A"/>`).join("")}
  <rect x="${f(cx - 190)}" y="440" width="40" height="60" fill="#C98B4C"/><rect x="${f(cx + 150)}" y="440" width="40" height="60" fill="#C98B4C"/>
  <g transform="translate(${f(cx + 280)} 420)"><rect x="-3" y="0" width="6" height="80" fill="#6B4A2B"/><ellipse cx="0" cy="-8" rx="26" ry="44" fill="#4C8B3C"/></g>`;
}
function city(r: () => number) {
  let b = "";
  let x = -10;
  while (x < 800) {
    const w = 50 + r() * 60, h = 120 + r() * 240;
    const c = ["#3B4A5A", "#4B5D70", "#2F3D4C", "#566B80"][Math.floor(r() * 4)];
    b += `<rect x="${f(x)}" y="${f(520 - h)}" width="${f(w)}" height="${f(h)}" fill="${c}"/>`;
    for (let yy = 520 - h + 14; yy < 500; yy += 22) for (let xx = x + 8; xx < x + w - 12; xx += 18) b += `<rect x="${f(xx)}" y="${f(yy)}" width="8" height="11" fill="${r() > 0.55 ? "#FFE9A8" : "#1E2A36"}" opacity=".9"/>`;
    x += w + 6 + r() * 8;
  }
  return `<rect y="480" width="800" height="120" fill="#2A3440"/><rect y="520" width="800" height="80" fill="#1F2933"/>${b}
  <g transform="translate(${f(560 + r() * 100)} 150)"><rect x="-4" width="8" height="190" fill="#C8D3DD"/><circle cy="0" r="14" fill="#E5484D"/><rect x="-26" y="110" width="52" height="18" fill="#C8D3DD"/></g>`;
}

const SCENES: Record<string, (r: () => number) => string> = { villa, forest, sea, desert, city };

/* ── real photos: drop files into public/photos/<scene>/ (see public/photos/README.md) ── */
const PHOTO_ROOT = path.join(process.cwd(), "public", "photos");
const MIME: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif" };
const PHOTO_SCENES = ["hero", "villa", "forest", "sea", "desert", "city"];
const listCache = new Map<string, { at: number; files: string[] }>();
function photosFor(scene: string): string[] {
  const hit = listCache.get(scene);
  if (hit && Date.now() - hit.at < 10_000) return hit.files;
  let files: string[] = [];
  try { files = fs.readdirSync(path.join(PHOTO_ROOT, scene)).filter((f) => MIME[path.extname(f).toLowerCase()]).sort(); } catch { /* no folder yet */ }
  listCache.set(scene, { at: Date.now(), files });
  return files;
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** Same listing → same photos. Gallery seeds look like "<seed>~<n>"; a coprime step keeps a gallery free of repeats. */
function pickPhoto(files: string[], seed: string) {
  const [base, n] = seed.split("~");
  let step = 3; while (gcd(step, files.length) !== 1) step++;
  return files[(hash(base) + Number(n || 0) * step) % files.length];
}

export async function GET(req: Request, { params }: { params: { seed: string } }) {
  const url = new URL(req.url);
  const asked = url.searchParams.get("k") ?? "";
  const photoScene = PHOTO_SCENES.includes(asked) ? asked : ""; // allow-list: no user input reaches the filesystem path
  const photos = photoScene ? photosFor(photoScene) : [];
  if (photos.length) {
    const file = pickPhoto(photos, params.seed);
    try {
      const buf = fs.readFileSync(path.join(PHOTO_ROOT, photoScene, file));
      return new Response(buf, { headers: { "Content-Type": MIME[path.extname(file).toLowerCase()], "Cache-Control": "public, max-age=3600" } });
    } catch { /* fall through to the generated scene */ }
  }
  const kind = SCENES[asked] ? asked : asked === "hero" ? "forest" : "villa";
  const h = hash(params.seed.split("~").join("-") + kind);
  const r = rng(h);
  const sky = kind === "city" ? ["#35506F", "#F0A97B"] : SKIES[h % SKIES.length];
  const sunX = 100 + r() * 600;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
  <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
  <rect width="800" height="600" fill="url(#s)"/>
  <circle cx="${f(sunX)}" cy="${f(90 + r() * 60)}" r="${f(26 + r() * 14)}" fill="#FFF6D6" opacity=".9"/>
  <ellipse cx="${f(r() * 700)}" cy="${f(70 + r() * 80)}" rx="70" ry="14" fill="#fff" opacity=".55"/>
  <ellipse cx="${f(r() * 700)}" cy="${f(110 + r() * 80)}" rx="90" ry="16" fill="#fff" opacity=".4"/>
  ${SCENES[kind](r)}
  </svg>`;
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=31536000, immutable" } });
}
