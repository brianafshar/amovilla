#!/usr/bin/env node
/**
 * Downloads real, commercially-usable photos from Pexels into public/photos/<scene>/.
 *   1. Get a free API key: https://www.pexels.com/api/
 *   2. PowerShell:  $env:PEXELS_API_KEY="your-key"; npm run photos
 *      bash/zsh:    PEXELS_API_KEY=your-key npm run photos
 * Options: --per=12 (photos per scene)   --only=villa,sea   --force (re-download)
 * Pexels license: free for commercial use, attribution not required (credits are still written to CREDITS.md).
 */
import fs from "node:fs/promises";
import path from "node:path";

const KEY = process.env.PEXELS_API_KEY;
const BASE = process.env.PEXELS_API_BASE || "https://api.pexels.com";
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const PER = Number(args.per) || 12;
const ONLY = typeof args.only === "string" ? args.only.split(",") : null;
const OUT = path.resolve("public/photos");

// scene -> search queries (merged until PER photos are collected) + orientation + which Pexels size to keep
const SCENES = {
  hero: { orientation: "landscape", size: "large2x", per: 4, queries: ["wooden cabin forest mist", "villa pool sunset", "mountain cabin lake"] },
  villa: { orientation: "portrait", size: "large", queries: ["luxury villa swimming pool", "modern villa exterior", "villa garden terrace", "private pool house"] },
  forest: { orientation: "portrait", size: "large", queries: ["wooden cabin in forest", "a-frame cabin", "forest cottage", "cabin jacuzzi forest"] },
  sea: { orientation: "portrait", size: "large", queries: ["beach house sea view", "seaside villa", "sea view terrace house", "coastal cottage"] },
  desert: { orientation: "portrait", size: "large", queries: ["traditional persian house courtyard", "historic courtyard house", "adobe house", "iran traditional architecture"] },
  city: { orientation: "portrait", size: "large", queries: ["modern apartment interior", "cozy apartment living room", "city apartment building", "furnished studio apartment"] },
};

if (!KEY) { console.error("Missing PEXELS_API_KEY. Get a free key at https://www.pexels.com/api/"); process.exit(1); }

async function api(q, orientation, page = 1) {
  const url = `${BASE}/v1/search?query=${encodeURIComponent(q)}&orientation=${orientation}&per_page=30&page=${page}`;
  const res = await fetch(url, { headers: { Authorization: KEY } }).catch(() => { throw new Error(`Could not reach ${BASE}. Check your internet connection / VPN / proxy.`); });
  if (res.status === 401) throw new Error("Pexels rejected the API key (401).");
  if (res.status === 429) throw new Error("Pexels rate limit reached (429). Wait an hour and run again; existing files are kept.");
  if (!res.ok) throw new Error(`Pexels error ${res.status} for "${q}"`);
  return (await res.json()).photos ?? [];
}

async function main() {
const credits = [];
let total = 0;
for (const [scene, cfg] of Object.entries(SCENES)) {
  if (ONLY && !ONLY.includes(scene)) continue;
  const want = cfg.per ?? PER;
  const dir = path.join(OUT, scene);
  await fs.mkdir(dir, { recursive: true });
  if (args.force) for (const f of await fs.readdir(dir)) if (/\.(jpe?g|png|webp)$/i.test(f)) await fs.rm(path.join(dir, f));
  const have = (await fs.readdir(dir)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).length;
  if (have >= want) { console.log(`${scene}: ${have} photos already present, skipping`); continue; }

  const seen = new Set();
  const picked = [];
  // round-robin over queries so a scene mixes different looks
  const results = await Promise.all(cfg.queries.map((q) => api(q, cfg.orientation)));
  for (let i = 0; picked.length < want - have && i < 30; i++) {
    for (const list of results) {
      const p = list[i];
      if (p && !seen.has(p.id) && p.src?.[cfg.size]) { seen.add(p.id); picked.push(p); }
      if (picked.length >= want - have) break;
    }
  }
  let n = have;
  for (const p of picked) {
    const file = path.join(dir, `${String(++n).padStart(2, "0")}-pexels-${p.id}.jpg`);
    const img = await fetch(p.src[cfg.size]).catch(() => ({ ok: false, status: "network" }));
    if (!img.ok) { console.warn(`  ! skipped ${p.id} (${img.status})`); n--; continue; }
    await fs.writeFile(file, Buffer.from(await img.arrayBuffer()));
    credits.push(`- ${scene}/${path.basename(file)} — Photo by ${p.photographer} (${p.photographer_url}) on Pexels: ${p.url}`);
    total++;
  }
  console.log(`${scene}: +${picked.length} photos`);
}

if (credits.length) {
  const file = path.join(OUT, "CREDITS.md");
  let prev = ""; try { prev = await fs.readFile(file, "utf8"); } catch { /* first run */ }
  await fs.writeFile(file, (prev || "# Photo credits\n\nPhotos from [Pexels](https://www.pexels.com) (free to use commercially).\n\n") + credits.join("\n") + "\n");
}
console.log(`Done: ${total} new photos. Reload the page to see them.`);
}
main().catch((e) => { console.error(`\nFailed: ${e.message}`); process.exit(1); });
