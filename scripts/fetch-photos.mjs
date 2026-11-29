#!/usr/bin/env node
/**
 * Downloads real, commercially-usable photos into public/photos/<scene>/ and records credits.
 *
 * Providers (pick one with --provider=…; otherwise chosen from the env vars you have set):
 *   openverse  – NO key needed. CC0 / public-domain / CC-BY / CC-BY-SA photos (Wikimedia Commons, Flickr…).
 *                Attribution is REQUIRED for BY and BY-SA → the site's /credits page lists it automatically.
 *   pixabay    – free key (PIXABAY_API_KEY, https://pixabay.com/api/docs/). Pixabay license, attribution optional.
 *   pexels     – free key (PEXELS_API_KEY, https://www.pexels.com/api/ – key issuance is sometimes paused).
 *
 *   PowerShell:  npm run photos                              (openverse)
 *                $env:PIXABAY_API_KEY="…"; npm run photos    (pixabay)
 * Options: --per=12  --only=villa,sea  --force  --provider=openverse|pixabay|pexels
 */
import fs from "node:fs/promises";
import path from "node:path";

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const provider = args.provider || (process.env.PIXABAY_API_KEY ? "pixabay" : process.env.PEXELS_API_KEY ? "pexels" : "openverse");
const PER = Number(args.per) || 12;
const ONLY = typeof args.only === "string" ? args.only.split(",") : null;
const OUT = path.resolve("public/photos");
const MAX_HERO_BYTES = 4_000_000;

const SCENES = {
  hero: { orientation: "landscape", per: 4, queries: ["wooden cabin forest", "villa swimming pool sunset", "mountain cabin lake"] },
  villa: { orientation: "portrait", queries: ["luxury villa swimming pool", "modern villa exterior", "villa garden terrace"] },
  forest: { orientation: "portrait", queries: ["wooden cabin in forest", "a-frame cabin", "forest cottage"] },
  sea: { orientation: "portrait", queries: ["beach house sea view", "seaside villa", "coastal cottage"] },
  desert: { orientation: "portrait", queries: ["traditional persian house courtyard", "iran traditional house architecture", "historic courtyard house"] },
  city: { orientation: "portrait", queries: ["modern apartment interior", "cozy apartment living room", "apartment building facade"] },
};

const net = (base) => (url, init) => fetch(url, init).catch(() => { throw new Error(`Could not reach ${base}. Check your internet connection / VPN / proxy.`); });
const need = (res, who) => {
  if (res.status === 401 || res.status === 403) throw new Error(`${who} rejected the request (${res.status}) – check your API key.`);
  if (res.status === 429) throw new Error(`${who} rate limit reached (429). Wait a while and run again; files already downloaded are kept.`);
  if (!res.ok) throw new Error(`${who} error ${res.status}`);
};

/** Each provider returns [{ id, url, author, authorUrl, sourceUrl, license }] */
const PROVIDERS = {
  async pexels(q, orientation, scene) {
    const KEY = process.env.PEXELS_API_KEY; if (!KEY) throw new Error("Set PEXELS_API_KEY (or use --provider=openverse).");
    const base = process.env.PEXELS_API_BASE || "https://api.pexels.com";
    const res = await net(base)(`${base}/v1/search?query=${encodeURIComponent(q)}&orientation=${orientation}&per_page=30`, { headers: { Authorization: KEY } });
    need(res, "Pexels");
    return ((await res.json()).photos ?? []).map((p) => ({ id: p.id, url: p.src[scene === "hero" ? "large2x" : "large"], author: p.photographer, authorUrl: p.photographer_url, sourceUrl: p.url, license: "Pexels License" }));
  },
  async pixabay(q, orientation) {
    const KEY = process.env.PIXABAY_API_KEY; if (!KEY) throw new Error("Set PIXABAY_API_KEY (or use --provider=openverse).");
    const base = process.env.PIXABAY_API_BASE || "https://pixabay.com";
    const res = await net(base)(`${base}/api/?key=${KEY}&q=${encodeURIComponent(q)}&image_type=photo&safesearch=true&per_page=30&orientation=${orientation === "portrait" ? "vertical" : "horizontal"}`);
    need(res, "Pixabay");
    return ((await res.json()).hits ?? []).map((p) => ({ id: p.id, url: p.largeImageURL, author: p.user, authorUrl: `https://pixabay.com/users/${p.user}-${p.user_id}/`, sourceUrl: p.pageURL, license: "Pixabay License" }));
  },
  async openverse(q, orientation, scene) {
    const base = process.env.OPENVERSE_API_BASE || "https://api.openverse.org";
    const res = await net(base)(`${base}/v1/images/?q=${encodeURIComponent(q)}&license=cc0,pdm,by,by-sa&category=photograph&aspect_ratio=${orientation === "portrait" ? "tall" : "wide"}&size=large&mature=false&page_size=20`, { headers: { "User-Agent": "rentamovilla-photo-fetch" } });
    need(res, "Openverse");
    return ((await res.json()).results ?? []).map((p) => ({
      id: String(p.id).slice(0, 8),
      url: scene === "hero" ? p.url : p.thumbnail || p.url, // thumbnails are ~600px: small downloads for cards
      author: p.creator || "Unknown", authorUrl: p.creator_url || "", sourceUrl: p.foreign_landing_url,
      license: `${String(p.license).toUpperCase()}${p.license_version ? " " + p.license_version : ""}`,
    }));
  },
};
if (!PROVIDERS[provider]) { console.error(`Unknown provider "${provider}". Use openverse, pixabay or pexels.`); process.exit(1); }

const IMG = /\.(jpe?g|png|webp|avif)$/i;
async function main() {
  console.log(`Provider: ${provider}`);
  await fs.mkdir(OUT, { recursive: true });
  const creditsFile = path.join(OUT, "credits.json");
  let credits = []; try { credits = JSON.parse(await fs.readFile(creditsFile, "utf8")); } catch { /* first run */ }
  let total = 0;

  for (const [scene, cfg] of Object.entries(SCENES)) {
    if (ONLY && !ONLY.includes(scene)) continue;
    const want = cfg.per ?? PER;
    const dir = path.join(OUT, scene);
    await fs.mkdir(dir, { recursive: true });
    if (args.force) { for (const f of await fs.readdir(dir)) if (IMG.test(f)) await fs.rm(path.join(dir, f)); credits = credits.filter((c) => c.scene !== scene); }
    let n = (await fs.readdir(dir)).filter((f) => IMG.test(f)).length;
    if (n >= want) { console.log(`${scene}: ${n} photos already present, skipping`); continue; }

    const queries = provider === "openverse" ? cfg.queries.slice(0, 2) : cfg.queries; // be gentle with anonymous rate limits
    const lists = [];
    for (const q of queries) lists.push(await PROVIDERS[provider](q, cfg.orientation, scene));
    const seen = new Set(credits.map((c) => c.sourceUrl));
    let added = 0;
    for (let i = 0; i < 30 && n < want; i++) {
      for (const list of lists) {
        const p = list[i];
        if (!p || !p.url || seen.has(p.sourceUrl) || n >= want) continue;
        seen.add(p.sourceUrl);
        const img = await fetch(p.url).catch(() => null);
        if (!img || !img.ok) { console.warn(`  ! skipped ${p.id}`); continue; }
        const buf = Buffer.from(await img.arrayBuffer());
        if (scene === "hero" && buf.length > MAX_HERO_BYTES) { console.warn(`  ! skipped ${p.id} (too large for a hero image)`); continue; }
        const ext = (img.headers.get("content-type") || "").includes("png") ? "png" : (img.headers.get("content-type") || "").includes("webp") ? "webp" : "jpg";
        const name = `${String(++n).padStart(2, "0")}-${provider}-${p.id}.${ext}`;
        await fs.writeFile(path.join(dir, name), buf);
        credits.push({ scene, file: `${scene}/${name}`, author: p.author, authorUrl: p.authorUrl, sourceUrl: p.sourceUrl, license: p.license, provider });
        added++; total++;
      }
    }
    console.log(`${scene}: +${added} photos`);
  }

  await fs.writeFile(creditsFile, JSON.stringify(credits, null, 2));
  const md = ["# Photo credits", "", "Also shown on the site at /credits (required for CC BY / BY-SA licenses).", "",
    ...credits.map((c) => `- ${c.file} — ${c.author}${c.authorUrl ? ` (${c.authorUrl})` : ""}, ${c.license}, ${c.sourceUrl}`)];
  await fs.writeFile(path.join(OUT, "CREDITS.md"), md.join("\n") + "\n");
  console.log(`Done: ${total} new photos. Reload the page to see them. Credits: public/photos/credits.json`);
}
main().catch((e) => { console.error(`\nFailed: ${e.message}`); process.exit(1); });
