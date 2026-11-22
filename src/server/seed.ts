import type Database from "better-sqlite3";
import { addDays, todayISO } from "@/lib/dates";

/* Demo data. Real photos can later replace the generated placeholders (see /api/img). */

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CITIES: [string, string, string, string, string, string, string][] = [
  // slug, fa, en, provinceFa, provinceEn, region, scene
  ["ramsar", "رامسر", "Ramsar", "مازندران", "Mazandaran", "north", "sea"],
  ["masal", "ماسال", "Masal", "گیلان", "Gilan", "north", "forest"],
  ["nowshahr", "نوشهر", "Nowshahr", "مازندران", "Mazandaran", "north", "sea"],
  ["bandar-anzali", "بندر انزلی", "Bandar Anzali", "گیلان", "Gilan", "north", "sea"],
  ["rasht", "رشت", "Rasht", "گیلان", "Gilan", "north", "city"],
  ["tehran", "تهران", "Tehran", "تهران", "Tehran", "tehran", "city"],
  ["mahmoudabad", "محمودآباد", "Mahmoudabad", "مازندران", "Mazandaran", "north", "sea"],
  ["chalus", "چالوس", "Chalus", "مازندران", "Mazandaran", "north", "sea"],
  ["kish", "کیش", "Kish", "هرمزگان", "Hormozgan", "south", "sea"],
  ["savadkuh", "سوادکوه", "Savadkuh", "مازندران", "Mazandaran", "north", "forest"],
  ["kordan", "کردان", "Kordan", "البرز", "Alborz", "tehran", "villa"],
  ["firoozkooh", "فیروزکوه", "Firuzkuh", "تهران", "Tehran", "tehran", "forest"],
  ["tonekabon", "تنکابن", "Tonekabon", "مازندران", "Mazandaran", "north", "sea"],
  ["lahijan", "لاهیجان", "Lahijan", "گیلان", "Gilan", "north", "forest"],
  ["babolsar", "بابلسر", "Babolsar", "مازندران", "Mazandaran", "north", "sea"],
  ["soomeh-sara", "صومعه‌سرا", "Sowme'eh Sara", "گیلان", "Gilan", "north", "forest"],
  ["kashan", "کاشان", "Kashan", "اصفهان", "Isfahan", "central", "desert"],
  ["isfahan", "اصفهان", "Isfahan", "اصفهان", "Isfahan", "central", "desert"],
  ["shiraz", "شیراز", "Shiraz", "فارس", "Fars", "central", "desert"],
  ["yazd", "یزد", "Yazd", "یزد", "Yazd", "central", "desert"],
  ["mashhad", "مشهد", "Mashhad", "خراسان رضوی", "Razavi Khorasan", "central", "city"],
  ["qeshm", "قشم", "Qeshm", "هرمزگان", "Hormozgan", "south", "sea"],
  ["hormuz", "هرمز", "Hormuz", "هرمزگان", "Hormozgan", "south", "desert"],
  ["bushehr", "بوشهر", "Bushehr", "بوشهر", "Bushehr", "south", "sea"],
];

const CATEGORIES: [string, string, string, string | null, string | null, string, string][] = [
  ["credit", "دریافت اعتبار", "Get credit", "۲۰ میلیون‌تومان", "20M toman", "Wallet", "/soon/credit"],
  ["ai", "هوش مصنوعی", "AI assistant", "جدید", "New", "Sparkles", "/soon/ai"],
  ["villa", "ویلا", "Villas", null, null, "Home", "/search?type=villa"],
  ["apartment", "آپارتمان", "Apartments", null, null, "Building2", "/search?type=apartment"],
  ["cottage", "کلبه", "Cottages", null, null, "TentTree", "/search?type=cottage"],
  ["ecotourism", "بومگردی", "Eco-lodges", null, null, "Leaf", "/search?type=ecotourism"],
  ["private-pool", "استخر خاص", "Private pool", null, null, "Waves", "/search?tag=private-pool"],
  ["a-frame", "مثلثی", "A-frame", null, null, "Triangle", "/search?tag=a-frame"],
  ["event", "ایونت", "Events", "سرگرمی", "Fun", "Ticket", "/soon/event"],
  ["tour", "تور", "Tours", "ایران‌گردی", "Iran tours", "Map", "/soon/tour"],
  ["fund", "جافاند", "Fund", "سرمایه‌گذاری", "Invest", "TrendingUp", "/soon/fund"],
  ["all", "همه دسته‌ها", "All categories", null, null, "LayoutGrid", "/search"],
];

const NAMES_FA = ["مقدم", "آریا", "نیلوفر", "سپیده", "بهار", "ستاره", "دریا", "آرامش", "پارسا", "لاله", "مهتاب", "سروش", "رویا", "کوثر", "نسیم", "آوین", "یگانه", "پاییزان"];
const NAMES_EN = ["Moghadam", "Aria", "Niloofar", "Sepideh", "Bahar", "Setareh", "Darya", "Aramesh", "Parsa", "Laleh", "Mahtab", "Soroush", "Roya", "Kowsar", "Nasim", "Avin", "Yeganeh", "Paeizan"];
const NUM_FA = ["", "یک", "دو", "سه", "چهار"];
const TYPE_FA: Record<string, string> = { villa: "ویلا", cottage: "کلبه", apartment: "آپارتمان", suite: "سوئیت", ecotourism: "بومگردی", complex: "مجتمع" };
const TYPE_EN: Record<string, string> = { villa: "Villa", cottage: "Cottage", apartment: "Apartment", suite: "Suite", ecotourism: "Eco-lodge", complex: "Complex" };

const DESC_FA = (t: string, c: string) =>
  `${t} دلنشین در ${c} با فضای آرام، نورگیر و مناسب برای خانواده و دوستان. ایده‌آل برای سفرهای آخر هفته و تعطیلات. آشپزخانه مجهز، پارکینگ و دسترسی راحت به جاذبه‌های اطراف از امکانات این اقامتگاه است.`;
const DESC_EN = (t: string, c: string) =>
  `A welcoming ${t.toLowerCase()} in ${c}: calm, bright and ideal for families and friends. Perfect for weekend escapes and holidays, with an equipped kitchen, private parking and easy access to nearby attractions.`;

const REVIEWS_FA = ["اقامتگاه تمیز و دقیقا مثل عکس‌ها بود. میزبان خیلی خوب پاسخ می‌داد.", "موقعیت عالی و امکانات کامل. حتما دوباره رزرو می‌کنیم.", "برای سفر خانوادگی عالی بود، فقط مسیر کمی پیچ‌درپیچ بود.", "قیمت منصفانه و محیط آرام. پیشنهاد می‌کنم.", "ویو فوق‌العاده و فضای بسیار دنج."];
const REVIEWS_EN = ["Spotless and exactly like the photos. The host replied right away.", "Great location and full amenities. We'll book again.", "Perfect for a family trip, though the road is a bit winding.", "Fair price and a very peaceful setting. Recommended.", "Fantastic view and a really cozy place."];

export function seed(db: Database.Database) {
  const r = rng(2026);
  const rint = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const pickOne = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];

  const tx = db.transaction(() => {
    const insUser = db.prepare("INSERT INTO users (mobile, name, role, wallet_balance) VALUES (?,?,?,?)");
    const admin = insUser.run("09000000000", "Admin", "admin", 0).lastInsertRowid as number;
    const host1 = insUser.run("09111111111", "مهدی مقدم", "host", 0).lastInsertRowid as number;
    const host2 = insUser.run("09122222222", "سارا رضایی", "host", 0).lastInsertRowid as number;
    insUser.run("09123456789", "مهمان نمونه", "guest", 50_000_000);
    void admin;
    const reviewers = ["علی", "نگار", "Reza", "Mina", "Omid", "Sahar"].map((n, i) => insUser.run(`0935000000${i}`, n, "guest", 0).lastInsertRowid as number);

    const insCity = db.prepare("INSERT INTO cities (slug,name_fa,name_en,province_fa,province_en,region,kind,ord) VALUES (?,?,?,?,?,?,?,?)");
    CITIES.forEach((c, i) => insCity.run(c[0], c[1], c[2], c[3], c[4], c[5], c[6], i));
    const cityKind = Object.fromEntries(CITIES.map((c) => [c[0], c[6]]));

    const insCat = db.prepare("INSERT INTO categories (slug,title_fa,title_en,badge_fa,badge_en,icon,href,ord) VALUES (?,?,?,?,?,?,?,?)");
    CATEGORIES.forEach((c, i) => insCat.run(c[0], c[1], c[2], c[3], c[4], c[5], c[6], i));

    const insListing = db.prepare(`INSERT INTO listings
      (host_id,type,title_fa,title_en,description_fa,description_en,city_slug,brand_slug,brand_fa,brand_en,lat,lng,rooms,area,capacity_std,capacity_max,
       base_price,weekend_price,extra_person_fee,discount_percent,min_nights,instant_book,pets_allowed,parties_allowed,fair_price,cancellation_policy,status,scene,seed,popularity,tags)
      VALUES (@host_id,@type,@title_fa,@title_en,@description_fa,@description_en,@city_slug,@brand_slug,@brand_fa,@brand_en,@lat,@lng,@rooms,@area,@capacity_std,@capacity_max,
       @base_price,@weekend_price,@extra_person_fee,@discount_percent,@min_nights,@instant_book,@pets_allowed,@parties_allowed,@fair_price,@cancellation_policy,'approved',@scene,@seed,@popularity,@tags)`);
    const insAm = db.prepare("INSERT OR IGNORE INTO listing_amenities (listing_id, amenity) VALUES (?,?)");
    const insUnit = db.prepare("INSERT INTO listing_units (listing_id,name_fa,name_en,rooms,capacity_std,capacity_max,base_price,weekend_price,extra_person_fee) VALUES (?,?,?,?,?,?,?,?,?)");

    interface Spec {
      type: string; city: string; rooms?: number; feats?: string[]; tags?: string[]; brand?: [string, string, string]; price?: number; units?: number;
    }
    const FEAT_FA: Record<string, string> = { pool: "استخردار", jacuzzi: "جکوزی‌دار", hotspring: "آبگرم", fireplace: "شومینه‌دار", sea_view: "ویو دریا", forest_view: "جنگلی", barbecue: "باربیکیو" };
    const FEAT_EN: Record<string, string> = { pool: "Pool", jacuzzi: "Jacuzzi", hotspring: "Hot spring", fireplace: "Fireplace", sea_view: "Sea view", forest_view: "Forest", barbecue: "Barbecue" };

    const specs: Spec[] = [];
    // pool villas near Tehran
    for (const c of ["kordan", "kordan", "firoozkooh", "kordan", "tehran", "firoozkooh"]) specs.push({ type: "villa", city: c, rooms: rint(2, 4), feats: ["pool", pickOne(["jacuzzi", "barbecue", "hotspring"])], tags: ["around-tehran-pool", "private-pool"], price: rint(45, 90) * 100000 });
    // forest cottages
    for (const c of ["ramsar", "savadkuh", "masal", "ramsar", "savadkuh", "masal", "lahijan"]) specs.push({ type: "cottage", city: c, rooms: rint(1, 2), feats: [pickOne(["forest_view", "fireplace"]), "jacuzzi"], tags: ["forest-weekend", ...(r() > 0.5 ? ["a-frame"] : [])], price: rint(25, 55) * 100000 });
    // north villas (special north)
    for (const c of ["ramsar", "nowshahr", "chalus", "mahmoudabad", "babolsar", "tonekabon", "bandar-anzali", "nowshahr"]) specs.push({ type: "villa", city: c, rooms: rint(2, 4), feats: [pickOne(["sea_view", "pool"]), pickOne(["barbecue", "jacuzzi"])], tags: ["north-special", ...(r() > 0.6 ? ["private-pool"] : [])], price: rint(40, 120) * 100000 });
    // Tehran apartments & suites
    for (let i = 0; i < 5; i++) specs.push({ type: i % 2 ? "suite" : "apartment", city: "tehran", rooms: rint(1, 3), feats: [], tags: ["tehran-apt"], price: rint(12, 30) * 100000 });
    // apartments in tourist cities
    for (const c of ["kashan", "isfahan", "yazd", "shiraz", "mashhad", "mashhad", "isfahan"]) specs.push({ type: i2(c), city: c, rooms: rint(1, 2), feats: [], tags: ["tourist-city"], price: rint(10, 28) * 100000 });
    function i2(c: string) { return c === "mashhad" ? "apartment" : "suite"; }
    // Kish / south villas
    for (const c of ["kish", "kish", "qeshm", "bushehr"]) specs.push({ type: "villa", city: c, rooms: rint(2, 3), feats: ["sea_view", "pool"], tags: ["south"], price: rint(35, 80) * 100000 });
    // brands: eco-lodges / traditional / cottages
    const brandSpecs: { brand: [string, string, string]; city: string; type: string; n: number; units?: boolean; tag: string }[] = [
      { brand: ["eucalyptus-cottages", "کلبه‌های اکولیپتوس", "Eucalyptus Cottages"], city: "nowshahr", type: "cottage", n: 3, tag: "new-eco" },
      { brand: ["hasti-ecolodge", "بوم‌گردی هستی", "Hasti Eco-lodge"], city: "soomeh-sara", type: "complex", n: 1, units: true, tag: "new-eco" },
      { brand: ["qeshm-palm", "بومگردی نخلستان قشم", "Qeshm Palm Eco-lodge"], city: "qeshm", type: "ecotourism", n: 2, tag: "south-eco" },
      { brand: ["hormuz-rainbow", "بومگردی رنگین‌کمان هرمز", "Hormuz Rainbow Lodge"], city: "hormuz", type: "ecotourism", n: 2, tag: "south-eco" },
      { brand: ["bushehr-sahel", "اقامتگاه ساحل بوشهر", "Bushehr Shore House"], city: "bushehr", type: "ecotourism", n: 2, tag: "south-eco" },
      { brand: ["kashan-saraye", "خانه سنتی سرای کاشان", "Kashan Saraye Historic House"], city: "kashan", type: "complex", n: 1, units: true, tag: "traditional" },
      { brand: ["isfahan-nagsh", "اقامتگاه سنتی نقش جهان", "Naqsh-e Jahan Heritage Inn"], city: "isfahan", type: "ecotourism", n: 2, tag: "traditional" },
      { brand: ["shiraz-hayat", "حیاط سنتی شیراز", "Shiraz Courtyard House"], city: "shiraz", type: "ecotourism", n: 2, tag: "traditional" },
    ];

    let count = 0;
    const created: { id: number; pop: number }[] = [];
    const create = (s: Spec) => {
      count++;
      const idx = count;
      const kind = cityKind[s.city];
      const rooms = s.type === "complex" ? 2 : s.rooms ?? 1;
      const cap = Math.max(2, rooms * 2);
      const nameIdx = (idx * 7) % NAMES_FA.length;
      const feats = (s.feats ?? []).filter((f) => FEAT_FA[f]);
      const cityRow = CITIES.find((c) => c[0] === s.city)!;
      const brandFa = s.brand?.[1], brandEn = s.brand?.[2];
      const title_fa = s.brand ? `${TYPE_FA[s.type]} ${brandFa} ${idx % 2 ? "واحد " + (idx % 5 + 1) : ""}`.trim() : `${TYPE_FA[s.type]} ${NUM_FA[Math.min(rooms, 4)] || ""}${rooms ? "خوابه" : ""} ${feats.map((f) => FEAT_FA[f]).join(" ")} ${NAMES_FA[nameIdx]}`.replace(/\s+/g, " ").trim();
      const title_en = s.brand ? `${TYPE_EN[s.type]} at ${brandEn}${idx % 2 ? " · Unit " + (idx % 5 + 1) : ""}` : `${rooms}-bedroom ${TYPE_EN[s.type]} ${feats.map((f) => FEAT_EN[f]).join(" & ")}${feats.length ? " · " : ""}${NAMES_EN[nameIdx]}`.replace(/\s+/g, " ").trim();
      const base = Math.round((s.price ?? rint(15, 60) * 100000) / 50000) * 50000;
      const disc = r() < 0.35 ? pickOne([10, 15, 20, 25]) : 0;
      const scene = s.type === "cottage" ? "forest" : s.type === "apartment" || s.type === "suite" ? "city" : s.type === "villa" && feats.includes("pool") ? "villa" : kind;
      const info = {
        host_id: idx % 2 ? host1 : host2,
        type: s.type, title_fa, title_en,
        description_fa: DESC_FA(TYPE_FA[s.type], cityRow[1]), description_en: DESC_EN(TYPE_EN[s.type], cityRow[2]),
        city_slug: s.city, brand_slug: s.brand?.[0] ?? null, brand_fa: brandFa ?? null, brand_en: brandEn ?? null,
        lat: 27 + r() * 10, lng: 49 + r() * 8, rooms, area: rint(45, 320),
        capacity_std: cap, capacity_max: cap + rint(2, 6),
        base_price: base, weekend_price: Math.round((base * 1.25) / 50000) * 50000, extra_person_fee: rint(2, 6) * 100000,
        discount_percent: disc, min_nights: r() < 0.15 ? 2 : 1, instant_book: r() < 0.6 ? 1 : 0,
        pets_allowed: r() < 0.3 ? 1 : 0, parties_allowed: r() < 0.15 ? 1 : 0, fair_price: r() < 0.3 ? 1 : 0,
        cancellation_policy: pickOne(["flexible", "moderate", "moderate", "strict"]), scene, seed: `${s.city}-${idx}`,
        popularity: rint(10, 100), tags: (s.tags ?? []).join(","),
      };
      const id = insListing.run(info).lastInsertRowid as number;
      const am = new Set<string>(["wifi", "parking", "kitchen", "tv", "ac", "heating", ...feats]);
      if (s.type === "villa" && r() > 0.5) ["barbecue", "gazebo"].forEach((a) => am.add(a));
      if (info.pets_allowed) am.add("pets");
      if (kind === "forest") am.add("forest_view");
      if (kind === "sea" && s.type !== "apartment") am.add("sea_view");
      am.forEach((a) => insAm.run(id, a));
      created.push({ id, pop: info.popularity });
      return id;
    };

    specs.forEach(create);
    for (const b of brandSpecs) {
      for (let i = 0; i < b.n; i++) {
        const id = create({ type: b.type, city: b.city, rooms: b.type === "complex" ? 2 : rint(1, 2), brand: b.brand, tags: [b.tag], feats: [], price: rint(18, 45) * 100000 });
        if (b.units) {
          const names: [string, string][] = [["واحد دبل اقتصادی", "Economy double unit"], ["واحد خانوادگی", "Family unit"], ["واحد ۳ نفره", "Triple unit"]];
          names.forEach(([fa, en], k) => {
            const base = (12 + k * 6) * 100000;
            insUnit.run(id, fa, en, 1 + (k > 0 ? 1 : 0), 2 + k, 3 + k, base, Math.round(base * 1.2 / 50000) * 50000, 200000);
          });
          const minPrice = (db.prepare("SELECT MIN(base_price) m FROM listing_units WHERE listing_id = ?").get(id) as { m: number }).m;
          db.prepare("UPDATE listings SET base_price = ?, capacity_std = 3, capacity_max = 6 WHERE id = ?").run(minPrice, id);
        }
      }
    }

    // calendars, past stays + reviews, and a few future bookings
    const today = todayISO();
    const insBooking = db.prepare(`INSERT INTO bookings (code,listing_id,unit_id,guest_id,check_in,check_out,guests,nights,breakdown,total,status) VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
    const insReview = db.prepare("INSERT INTO reviews (booking_id,listing_id,user_id,rating,comment) VALUES (?,?,?,?,?)");
    const insBlock = db.prepare("INSERT OR IGNORE INTO calendar_days (listing_id,date,blocked) VALUES (?,?,1)");
    let bn = 1000;
    for (const { id, pop } of created) {
      const l = db.prepare("SELECT id, type, base_price, capacity_std FROM listings WHERE id = ?").get(id) as { id: number; type: string; base_price: number; capacity_std: number };
      const unit = l.type === "complex" ? (db.prepare("SELECT id FROM listing_units WHERE listing_id = ? LIMIT 1").get(id) as { id: number }).id : null;
      const nReviews = pop > 40 ? rint(0, 5) : rint(0, 2);
      for (let i = 0; i < nReviews; i++) {
        const ci = addDays(today, -(20 + i * 12 + rint(0, 5)));
        const co = addDays(ci, rint(1, 3));
        const guestId = reviewers[(id + i) % reviewers.length];
        const bid = insBooking.run(`AMV-D${bn++}`, id, unit, guestId, ci, co, l.capacity_std, 2, "{}", l.base_price * 2, "completed").lastInsertRowid as number;
        const fa = r() > 0.5;
        insReview.run(bid, id, guestId, r() < 0.7 ? 5 : r() < 0.8 ? 4 : 3, pickOne(fa ? REVIEWS_FA : REVIEWS_EN));
      }
      const agg = db.prepare("SELECT AVG(rating) a, COUNT(*) c FROM reviews WHERE listing_id = ?").get(id) as { a: number | null; c: number };
      if (agg.c) db.prepare("UPDATE listings SET rating_avg = ?, review_count = ? WHERE id = ?").run(Math.round((agg.a ?? 0) * 10) / 10, agg.c, id);
      // future confirmed booking + a few blocked days so availability filtering is visible
      if (r() < 0.6) {
        const ci = addDays(today, rint(5, 40));
        insBooking.run(`AMV-D${bn++}`, id, unit, reviewers[0], ci, addDays(ci, rint(2, 4)), 2, 2, "{}", l.base_price * 2, "confirmed");
      }
      if (r() < 0.5) {
        const s = addDays(today, rint(45, 90));
        for (let k = 0; k < rint(2, 5); k++) insBlock.run(id, addDays(s, k));
      }
    }

    // home sections (collections) — order mirrors jabama.com's home page
    const insSec = db.prepare("INSERT INTO home_sections (slug,title_fa,title_en,subtitle_fa,subtitle_en,kind,query,see_all_href,theme,ord) VALUES (?,?,?,?,?,?,?,?,?,?)");
    const S: [string, string, string, string, string, string, object, string | null, string][] = [
      ["popular-cities", "اجاره ویلا در محبوب‌ترین شهرها", "Villas in the most popular cities", "اقامتگاه در شهرهای پرطرفدار با ما", "Stays in the destinations everyone loves", "cities", { slugs: ["ramsar", "masal", "nowshahr", "bandar-anzali", "rasht", "tehran", "mahmoudabad", "chalus", "kish"] }, "/search", "white"],
      ["fair-price", "قیمت منصفانه", "Fair price", "قیمت متناسب با میزان بازدید، تقاضا و امکانات", "Priced in line with views, demand and amenities", "listings", { fair: true, sort: "popular" }, "/search?fair=1", "warm"],
      ["weekend-pool", "آخر هفته تو استخر", "Weekend by the pool", "بهترین ویلاهای استخردار نزدیک تهران", "The best pool villas near Tehran", "listings", { tag: "around-tehran-pool" }, "/search?tag=around-tehran-pool", "white"],
      ["weekend-forest", "آخر هفته تو جنگل", "Weekend in the forest", "بهترین کلبه‌های جنگلی رامسر و سوادکوه", "The best forest cabins in Ramsar and Savadkuh", "listings", { tag: "forest-weekend" }, "/search?tag=forest-weekend", "white"],
      ["new-eco", "جدیدترین بومگردی‌ها و اقامتگاه‌ها", "Newest eco-lodges and stays", "بومگردی و اقامتگاه، اختصاصی با ما", "Eco-lodges and stays, exclusive to us", "brands", { slugs: ["eucalyptus-cottages", "hasti-ecolodge"] }, "/search?type=ecotourism,complex", "white"],
      ["tehran-apt", "اجاره روزانه آپارتمان و خانه مبله تهران", "Furnished apartments in Tehran", "اقامتِ با کیفیت تو پایتخت با ما", "Quality stays in the capital", "listings", { tag: "tehran-apt" }, "/search?city=tehran", "white"],
      ["north-cities", "ویلا، سوئیت و کلبه در شمال زیبا", "Villas, suites and cabins in the beautiful north", "اجاره ویلا و اقامت تو شهرهای شمالی با ما", "Pick a northern town and settle in", "chips", { slugs: ["lahijan", "babolsar", "tonekabon", "masal", "ramsar", "chalus", "nowshahr", "mahmoudabad", "bandar-anzali", "rasht", "savadkuh"] }, null, "white"],
      ["south-brands", "بومگردی‌های اختصاصی جاباما در جنوب", "Our own eco-lodges in the south", "اجاره اقامتگاه بومگردی تو جنوب با ما", "Eco-lodge stays along the southern coast", "brands", { slugs: ["qeshm-palm", "hormuz-rainbow", "bushehr-sahel"] }, "/search?tag=south-eco", "white"],
      ["traditional", "اجاره اقامتگاه‌های سنتی در شهرهای مرکزی", "Traditional stays in central cities", "اقامت خاطره‌انگیز در خانه‌های سنتی با ما", "Unforgettable nights in historic houses", "brands", { slugs: ["kashan-saraye", "isfahan-nagsh", "shiraz-hayat"] }, "/search?tag=traditional", "white"],
      ["north-special", "ویلا، سوئیت و کلبه‌های خاص شمال", "Special villas of the north", "اجاره ویلا و کلبه برای سفری دلنشین", "Villas and cabins for a memorable trip", "listings", { tag: "north-special" }, "/search?tag=north-special", "white"],
      ["tourist-cities", "سوئیت و آپارتمان در شهرهای زیارتی و سیاحتی", "Suites and apartments in pilgrimage and tourist cities", "اقامت نزدیک جاذبه‌های دیدنی با ما", "Stay close to the sights", "cities", { slugs: ["kashan", "isfahan", "yazd", "shiraz", "mashhad"] }, "/search?tag=tourist-city", "white"],
      ["south-cities", "بومگردی، ویلا و اقامتگاه در جنوب زیبا", "Eco-lodges and villas in the south", "تجربه اقامت در کنار مردم خونگرم جنوب با ما", "Stay among the warm people of the south", "cities", { slugs: ["qeshm", "kish", "bushehr", "hormuz"] }, "/search?tag=south", "white"],
    ];
    S.forEach((s, i) => insSec.run(s[0], s[1], s[2], s[3], s[4], s[5], JSON.stringify(s[6]), s[7], s[8], i));
  });
  tx();
}
