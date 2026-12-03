-- License status for the contractors we show, from the state board's own
-- lists. San José's permit data has no license numbers, so we load the state
-- licensee lists for the Bay Area counties (import-cslb-bulk) and match on
-- business name, one license per name or none (_shared/licenseMatch.ts).

-- What the county lists carry beyond the original columns.
ALTER TABLE public.cslb_licenses
  ADD COLUMN IF NOT EXISTS name_key text,
  ADD COLUMN IF NOT EXISTS business_type text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS zip text,
  ADD COLUMN IF NOT EXISTS county text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS bond_company text,
  ADD COLUMN IF NOT EXISTS wc_company text,
  ADD COLUMN IF NOT EXISTS wc_expires date;

CREATE INDEX IF NOT EXISTS idx_cslb_licenses_name_key ON public.cslb_licenses(name_key);

-- One license per contractor, and how we know it. A number they gave us
-- themselves (contractors.claimed_license_number) always wins over this.
CREATE TABLE IF NOT EXISTS public.contractor_license_matches (
  contractor_id uuid PRIMARY KEY REFERENCES public.contractors(id) ON DELETE CASCADE,
  license_number text NOT NULL REFERENCES public.cslb_licenses(license_number) ON DELETE CASCADE,
  method text NOT NULL DEFAULT 'name' CHECK (method IN ('name')),
  matched_name text,
  matched_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_license_matches_number ON public.contractor_license_matches(license_number);

ALTER TABLE public.contractor_license_matches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read license matches" ON public.contractor_license_matches;
CREATE POLICY "Anyone can read license matches" ON public.contractor_license_matches
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins manage license matches" ON public.contractor_license_matches;
CREATE POLICY "Admins manage license matches" ON public.contractor_license_matches
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
