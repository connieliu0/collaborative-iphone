-- Public, read-only feed for /workshop.
-- session_pairings stays members-only; this exposes just the photo, phrase and
-- workshop date for the workshops listed below. To publish another workshop,
-- add its session code to the list.
CREATE OR REPLACE FUNCTION public.get_workshop_combos()
RETURNS TABLE (id uuid, workshop_at timestamptz, image_url text, phrase_text text)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
  SELECT p.id, s.created_at, p.image_url, p.phrase_text
  FROM public.session_pairings p
  JOIN public.sessions s ON s.id = p.session_id
  WHERE s.code IN ('9RY55N', 'A9P9DQ', 'JNFXR4')
  ORDER BY s.created_at DESC, p.created_at, p.id;
$$;

REVOKE ALL ON FUNCTION public.get_workshop_combos() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_workshop_combos() TO anon, authenticated;
