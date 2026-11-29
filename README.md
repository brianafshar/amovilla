# Rentamovilla (amovilla)

وب‌سایت اجاره ویلا و اقامتگاه — **فیچرها و ساختار از [جاباما](https://www.jabama.com)، ظاهر و تم از «Terra Homes»**.
A bilingual (fa/en, RTL/LTR) villa-rental marketplace: Jabama's feature set, Terra's visual design.

مرجع‌ها / source specs: [`docs/jabama-feature-spec.md`](docs/jabama-feature-spec.md) · [`docs/design-system-terra.md`](docs/design-system-terra.md)

## Stack
Next.js 14 (App Router) · TypeScript · Tailwind CSS · SQLite (`better-sqlite3`) · `jose` (JWT session) · `zod` · `jalaali-js` (Jalali calendar) · `lucide-react`.
Fonts are bundled via npm (Vazirmatn + Manrope), no external requests.

## Run
```bash
npm install
cp .env.example .env.local      # set AUTH_SECRET (>=32 chars) for anything beyond local dev
npm run dev                     # http://localhost:3000  (redirects to /fa or /en)
```
The SQLite DB (`data/amovilla.db`) is created and filled with demo data (52 listings, cities, collections, reviews) on first run. `npm run db:reset` wipes it.

**Demo logins** (the OTP is returned in the API response/UI only while `OTP_DEV_MODE=1` and `NODE_ENV != production`, so use `npm run dev`):

| mobile | role |
|---|---|
| `09123456789` | guest (wallet 50,000,000 toman) |
| `09111111111` / `09122222222` | hosts (own the demo listings) |
| `09000000000` | admin |

## What's implemented
- **Home** (Jabama's section order): floating pill navbar (compact search appears on scroll), hero with the 4-field search bar (destination autocomplete + recents, **Jalali/Gregorian date-range picker**, guests), 12-category grid, admin-managed collection sections (sliders of listings / cities / brands / chips), how-it-works, host CTA, app CTA, SEO text, link cloud, newsletter, 4-column footer.
- **Search / city pages**: filters with live result count before applying, sorting, date-aware availability + total price, pagination.
- **Stay page**: gallery, specs, amenities, complex units, rules, cancellation policy, reviews (completed stays only), chat with host, sticky booking widget (blocked nights, min-nights, extra-guest fee, discount, service fee shown up front).
- **Booking**: instant-book and request-to-book (host approves), 15-min payment hold, demo gateway + wallet, cancellation with policy-based refund to wallet, double-booking protection (IMMEDIATE transactions).
- **Accounts**: mobile OTP login, favorites, bookings, reviews, wallet.
- **Host panel**: become a host, add listing (moderated), calendar (block/open/custom price), incoming bookings, chat inbox.
- **Admin**: stats + listing approval.
- **i18n**: `/fa` and `/en`, Persian digits, Toman, bilingual DB content.

## Not yet / placeholders
Real SMS provider (see `issueOtp`), real payment gateway (see `payBooking`), real photos (images are generated SVG scenes from `/api/img/[seed]`), map view, flexible-date search, host smart pricing, AI assistant / tours / events / fund / business pages (`/soon/*`), automated tests.

## Structure
```
src/app/[locale]/…     pages (home, search, city, stay, checkout, account, host, admin)
src/app/api/…          REST API (auth, listings, bookings, chat, host, admin, img)
src/server/            db, schema.sql, seed, auth, listing queries, booking logic
src/lib/               pricing (single source of truth), dates, client helpers
src/i18n/              fa / en dictionaries
src/components/        UI (SearchBar, DateRangePicker, cards, panels)
```

## Real photos
Until real photos exist the site shows generated illustrations. To use real ones, drop files into `public/photos/<scene>/` or run `npm run photos` (works without a key via Openverse; credits appear at `/credits`). Details: [`public/photos/README.md`](public/photos/README.md).
