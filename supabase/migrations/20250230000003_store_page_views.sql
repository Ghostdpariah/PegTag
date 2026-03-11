-- Phase 5: Store page visits for FX-exposed cohort metrics.
-- Track when /s/[slug] is viewed (link-in-bio traffic).
CREATE TABLE IF NOT EXISTS store_page_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  viewed_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_store_page_views_merchant ON store_page_views(merchant_id);
CREATE INDEX IF NOT EXISTS idx_store_page_views_viewed_at ON store_page_views(viewed_at DESC);

COMMENT ON TABLE store_page_views IS 'Phase 5: Store page (/s/[slug]) visits for cohort analytics.';

ALTER TABLE store_page_views ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role only store_page_views" ON store_page_views FOR ALL USING (false);
