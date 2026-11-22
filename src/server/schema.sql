PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mobile TEXT NOT NULL UNIQUE,
  name TEXT,
  role TEXT NOT NULL DEFAULT 'guest' CHECK (role IN ('guest','host','admin')),
  wallet_balance INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS otp_codes (
  mobile TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_sent_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS cities (
  slug TEXT PRIMARY KEY,
  name_fa TEXT NOT NULL, name_en TEXT NOT NULL,
  province_fa TEXT NOT NULL, province_en TEXT NOT NULL,
  region TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'scene',
  ord INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title_fa TEXT NOT NULL, title_en TEXT NOT NULL,
  badge_fa TEXT, badge_en TEXT,
  icon TEXT NOT NULL,
  href TEXT NOT NULL,
  ord INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS listings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  host_id INTEGER NOT NULL REFERENCES users(id),
  type TEXT NOT NULL CHECK (type IN ('villa','cottage','apartment','suite','ecotourism','complex')),
  title_fa TEXT NOT NULL, title_en TEXT NOT NULL,
  description_fa TEXT NOT NULL DEFAULT '', description_en TEXT NOT NULL DEFAULT '',
  city_slug TEXT NOT NULL REFERENCES cities(slug),
  brand_slug TEXT,
  brand_fa TEXT, brand_en TEXT,
  lat REAL, lng REAL,
  rooms INTEGER NOT NULL DEFAULT 1,
  area INTEGER,
  capacity_std INTEGER NOT NULL DEFAULT 2,
  capacity_max INTEGER NOT NULL DEFAULT 4,
  base_price INTEGER NOT NULL,
  weekend_price INTEGER,
  extra_person_fee INTEGER NOT NULL DEFAULT 0,
  discount_percent INTEGER NOT NULL DEFAULT 0,
  min_nights INTEGER NOT NULL DEFAULT 1,
  instant_book INTEGER NOT NULL DEFAULT 0,
  pets_allowed INTEGER NOT NULL DEFAULT 0,
  parties_allowed INTEGER NOT NULL DEFAULT 0,
  fair_price INTEGER NOT NULL DEFAULT 0,
  cancellation_policy TEXT NOT NULL DEFAULT 'moderate' CHECK (cancellation_policy IN ('flexible','moderate','strict')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  scene TEXT NOT NULL DEFAULT 'villa',
  seed TEXT NOT NULL DEFAULT '',
  rating_avg REAL NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  popularity INTEGER NOT NULL DEFAULT 0,
  tags TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_listings_city ON listings(city_slug, status);
CREATE INDEX IF NOT EXISTS idx_listings_type ON listings(type, status);
CREATE INDEX IF NOT EXISTS idx_listings_brand ON listings(brand_slug);

CREATE TABLE IF NOT EXISTS listing_amenities (
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  amenity TEXT NOT NULL,
  PRIMARY KEY (listing_id, amenity)
);

CREATE TABLE IF NOT EXISTS listing_units (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  name_fa TEXT NOT NULL, name_en TEXT NOT NULL,
  rooms INTEGER NOT NULL DEFAULT 1,
  capacity_std INTEGER NOT NULL,
  capacity_max INTEGER NOT NULL,
  base_price INTEGER NOT NULL,
  weekend_price INTEGER,
  extra_person_fee INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS calendar_days (
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  blocked INTEGER NOT NULL DEFAULT 0,
  price_override INTEGER,
  PRIMARY KEY (listing_id, date)
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  listing_id INTEGER NOT NULL REFERENCES listings(id),
  unit_id INTEGER REFERENCES listing_units(id),
  guest_id INTEGER NOT NULL REFERENCES users(id),
  check_in TEXT NOT NULL,
  check_out TEXT NOT NULL,
  guests INTEGER NOT NULL,
  nights INTEGER NOT NULL,
  breakdown TEXT NOT NULL,
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_payment' CHECK (status IN ('pending_host','pending_payment','confirmed','cancelled','completed','expired')),
  refund_amount INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_bookings_listing ON bookings(listing_id, status, check_in, check_out);
CREATE INDEX IF NOT EXISTS idx_bookings_guest ON bookings(guest_id);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  amount INTEGER NOT NULL,
  method TEXT NOT NULL CHECK (method IN ('gateway','wallet')),
  status TEXT NOT NULL DEFAULT 'paid',
  ref TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS wallet_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  booking_id INTEGER REFERENCES bookings(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL UNIQUE REFERENCES bookings(id),
  listing_id INTEGER NOT NULL REFERENCES listings(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id INTEGER NOT NULL REFERENCES users(id),
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, listing_id)
);

CREATE TABLE IF NOT EXISTS chat_threads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES listings(id),
  guest_id INTEGER NOT NULL REFERENCES users(id),
  UNIQUE (listing_id, guest_id)
);
CREATE TABLE IF NOT EXISTS chat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  thread_id INTEGER NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Home page is a list of admin-managed "collections".
CREATE TABLE IF NOT EXISTS home_sections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title_fa TEXT NOT NULL, title_en TEXT NOT NULL,
  subtitle_fa TEXT NOT NULL DEFAULT '', subtitle_en TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL CHECK (kind IN ('listings','cities','brands','chips')),
  query TEXT NOT NULL DEFAULT '{}',
  see_all_href TEXT,
  theme TEXT NOT NULL DEFAULT 'white' CHECK (theme IN ('white','warm')),
  ord INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS newsletter (
  email TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
