ALTER TABLE marketplace_listings ADD COLUMN published_at TEXT;
CREATE INDEX IF NOT EXISTS idx_marketplace_listings_expiry ON marketplace_listings(status,published_at);
