PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS marketplace_listings (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 reference_id TEXT NOT NULL UNIQUE,
 title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 120),
 description TEXT NOT NULL CHECK(length(description) BETWEEN 1 AND 1600),
 seller_name TEXT NOT NULL CHECK(length(seller_name) BETWEEN 1 AND 80),
 mobile TEXT NOT NULL CHECK(length(mobile) BETWEEN 11 AND 16),
 product TEXT NOT NULL CHECK(length(product) BETWEEN 1 AND 100),
 category TEXT NOT NULL CHECK(category IN ('grains','fresh','inputs','machinery','services','livestock','other')),
 district TEXT NOT NULL,
 upazila TEXT NOT NULL DEFAULT '',
 quantity REAL NOT NULL CHECK(quantity>0 AND quantity<=1000000),
 unit TEXT NOT NULL,
 price_bdt REAL NOT NULL CHECK(price_bdt>=0 AND price_bdt<=1000000000),
 image_url TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'pending_review' CHECK(status IN ('pending_review','published','rejected','withdrawn')),
 created_at TEXT NOT NULL,
 reviewed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_marketplace_listings_public ON marketplace_listings(status,created_at);
CREATE INDEX IF NOT EXISTS idx_marketplace_listings_category ON marketplace_listings(category,district,status);
CREATE TABLE IF NOT EXISTS marketplace_listing_audit (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 reference_id TEXT NOT NULL,
 event_type TEXT NOT NULL CHECK(event_type IN ('listing_submitted','listing_approved','listing_rejected','listing_withdrawn')),
 created_at TEXT NOT NULL,
 FOREIGN KEY(reference_id) REFERENCES marketplace_listings(reference_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_marketplace_listing_audit_ref ON marketplace_listing_audit(reference_id,created_at);
