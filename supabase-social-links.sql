-- Migration : Ajout des liens réseaux sociaux et site internet (optionnels) sur les commerces
ALTER TABLE public.merchants
  ADD COLUMN IF NOT EXISTS tiktok_url text,
  ADD COLUMN IF NOT EXISTS facebook_url text,
  ADD COLUMN IF NOT EXISTS instagram_url text,
  ADD COLUMN IF NOT EXISTS website_url text;

