-- Phase 2: Optional product image for tags (shown on store page).
-- Create storage bucket 'product-images' (public) in Supabase Dashboard for uploads.
ALTER TABLE tags
  ADD COLUMN IF NOT EXISTS product_image_url text;

COMMENT ON COLUMN tags.product_image_url IS 'Optional product image path in product-images bucket. Uploads are resized (max 1200px) and stored as WebP. Shown on /s/[slug] when present.';
