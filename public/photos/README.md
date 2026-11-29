# Real photos

The site shows generated illustrations until real photos exist here. Put image files in these folders and they are used automatically (no code change, no restart):

```
public/photos/
  hero/    landscape, ~1880px wide  → home page hero
  villa/   portrait 3:4             → pool villas
  forest/  portrait 3:4             → cottages and cabins
  sea/     portrait 3:4             → seaside stays
  desert/  portrait 3:4             → traditional / eco-lodges (central & south)
  city/    portrait 3:4             → apartments and suites
```
Accepted: `.jpg .jpeg .png .webp .avif`. Each listing deterministically gets the same photo; a stay's gallery never repeats a photo while the folder has ≥ 5 images.

**Auto-download:** `npm run photos` (provider is chosen from what you have set):

| provider | key | notes |
|---|---|---|
| `openverse` (default) | none | CC0 / public domain / CC BY / CC BY-SA photos (Wikimedia Commons, Flickr…). Attribution is **required** for BY / BY-SA and is shown automatically at `/credits`. Anonymous rate limits are low: if you see a 429, wait and run again. |
| `pixabay` | `$env:PIXABAY_API_KEY="…"` (https://pixabay.com/api/docs/) | Pixabay license, attribution optional |
| `pexels` | `$env:PEXELS_API_KEY="…"` (https://www.pexels.com/api/) | key issuance is sometimes paused |

```powershell
npm run photos                                   # openverse
npm run photos -- --provider=pixabay --per=15    # pixabay
npm run photos -- --only=desert --force          # redo one scene
```
Credits are saved to `credits.json` / `CREDITS.md` and listed on the site at `/credits`.

**By hand:** download photos from pexels.com, unsplash.com or pixabay.com (no API key needed), put them in the folders above, and keep the license terms. For anything that needs attribution, add it to `credits.json`.

Use only photos you have the right to use. For real listings, replace stock photos with the hosts' own photos.
