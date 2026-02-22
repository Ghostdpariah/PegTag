-- Buyer–merchant contact after payment: optional WhatsApp number or wa.me link for delivery/handoff
ALTER TABLE merchants
  ADD COLUMN IF NOT EXISTS contact_whatsapp text;

COMMENT ON COLUMN merchants.contact_whatsapp IS 'Optional: WhatsApp number (e.g. 2348012345678) or full wa.me URL. Shown to buyers after payment so they can contact for delivery.';
