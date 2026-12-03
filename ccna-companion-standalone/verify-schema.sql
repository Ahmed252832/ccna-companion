select
  c.relrowsecurity as rls_enabled,
  (select count(*) from pg_policies where schemaname = 'public' and tablename = 'user_progress') as policy_count,
  has_table_privilege('anon', 'public.user_progress', 'select') as anon_can_read,
  has_table_privilege('authenticated', 'public.user_progress', 'select') as signed_in_can_read,
  has_table_privilege('authenticated', 'public.user_progress', 'insert') as signed_in_can_insert,
  has_table_privilege('authenticated', 'public.user_progress', 'update') as signed_in_can_update
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname = 'user_progress';
