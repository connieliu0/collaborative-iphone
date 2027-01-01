-- /stitched shows the most recent sequence, so lookup by number is no longer needed.
CREATE OR REPLACE FUNCTION public.get_latest_stitched()
RETURNS TABLE (id uuid, workshop_at timestamptz, image_url text, phrase_text text)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
  SELECT c.id, c.workshop_at, c.image_url, c.phrase_text
  FROM (SELECT s.combo_ids FROM public.stitched s ORDER BY s.id DESC LIMIT 1) latest
  CROSS JOIN LATERAL unnest(latest.combo_ids) WITH ORDINALITY AS picked(combo_id, position)
  JOIN public.get_workshop_combos() c ON c.id = picked.combo_id
  ORDER BY picked.position;
$$;

REVOKE ALL ON FUNCTION public.get_latest_stitched() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_latest_stitched() TO anon, authenticated;

DROP FUNCTION IF EXISTS public.get_stitched(integer);
