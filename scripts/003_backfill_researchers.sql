-- Backfill researchers table for existing auth users who don't have researcher records
INSERT INTO public.researchers (id, name, organization, created_at)
SELECT 
  au.id,
  COALESCE(au.raw_user_meta_data ->> 'name', 'Researcher') as name,
  COALESCE(au.raw_user_meta_data ->> 'organization', NULL) as organization,
  au.created_at
FROM auth.users au
LEFT JOIN public.researchers r ON au.id = r.id
WHERE r.id IS NULL
ON CONFLICT (id) DO NOTHING;
