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

**Auto-download (free, commercial use allowed):** get a key at https://www.pexels.com/api/ then

```powershell
$env:PEXELS_API_KEY="your-key"; npm run photos
```

Use only photos you have the right to use. For real listings, replace these stock photos with the hosts' own photos.
