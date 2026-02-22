-- Link-in-bio: one public URL per merchant that lists their active tags (e.g. pegtag.io/s/janeshop)
ALTER TABLE merchants
  ADD COLUMN IF NOT EXISTS profile_slug text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_merchants_profile_slug
  ON merchants (lower(profile_slug))
  WHERE profile_slug IS NOT NULL AND profile_slug != '';

COMMENT ON COLUMN merchants.profile_slug IS 'Unique slug for link-in-bio page (pegtag.io/s/[slug]). Lowercase, alphanumeric + hyphen.';
