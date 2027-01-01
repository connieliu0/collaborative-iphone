-- Ordered sequences of workshop combos, shown at /stitched/:id.
-- Anyone can read one through get_stitched(); only the site owner can create.
-- The table has no RLS policies on purpose: all access goes through the functions.
CREATE TABLE IF NOT EXISTS public.stitched (
  id integer PRIMARY KEY,
  combo_ids uuid[] NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.stitched ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.can_stitch()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT coalesce(auth.uid() = 'a9498fd7-b4ff-429e-a2be-669b4fffa78c'::uuid, false);
$$;

CREATE OR REPLACE FUNCTION public.create_stitched(p_combo_ids uuid[])
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  new_id integer;
BEGIN
  IF NOT public.can_stitch() THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;
  IF coalesce(cardinality(p_combo_ids), 0) = 0 THEN
    RAISE EXCEPTION 'Pick at least one combo';
  END IF;
  IF EXISTS (
    SELECT 1 FROM unnest(p_combo_ids) AS picked(id)
    WHERE picked.id IS NULL
      OR picked.id NOT IN (SELECT c.id FROM public.get_workshop_combos() c)
  ) THEN
    RAISE EXCEPTION 'Unknown combo';
  END IF;

  -- max + 1 rather than a sequence, so numbers stay 1, 2, 3 with no gaps.
  LOCK TABLE public.stitched IN EXCLUSIVE MODE;
  SELECT coalesce(max(s.id), 0) + 1 INTO new_id FROM public.stitched s;
  INSERT INTO public.stitched (id, combo_ids) VALUES (new_id, p_combo_ids);
  RETURN new_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_stitched(p_id integer)
RETURNS TABLE (id uuid, workshop_at timestamptz, image_url text, phrase_text text)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
  SELECT c.id, c.workshop_at, c.image_url, c.phrase_text
  FROM public.stitched s
  CROSS JOIN LATERAL unnest(s.combo_ids) WITH ORDINALITY AS picked(combo_id, position)
  JOIN public.get_workshop_combos() c ON c.id = picked.combo_id
  WHERE s.id = p_id
  ORDER BY picked.position;
$$;

REVOKE ALL ON FUNCTION public.create_stitched(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_stitched(uuid[]) TO authenticated;
REVOKE ALL ON FUNCTION public.get_stitched(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_stitched(integer) TO anon, authenticated;
