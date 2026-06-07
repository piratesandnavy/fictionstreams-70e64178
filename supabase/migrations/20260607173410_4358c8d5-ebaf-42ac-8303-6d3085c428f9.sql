
-- Drop overly broad UPDATE policies; mutations happen via service role (cron / server fns using supabaseAdmin).
DROP POLICY IF EXISTS "branches: story author manages canon" ON public.branches;
DROP POLICY IF EXISTS "stakes: own update" ON public.stakes;

-- Make user_roles write intent unambiguous with explicit per-command admin-only policies.
DROP POLICY IF EXISTS "user_roles: admin write" ON public.user_roles;

CREATE POLICY "user_roles: admin insert"
  ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "user_roles: admin update"
  ON public.user_roles FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "user_roles: admin delete"
  ON public.user_roles FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
