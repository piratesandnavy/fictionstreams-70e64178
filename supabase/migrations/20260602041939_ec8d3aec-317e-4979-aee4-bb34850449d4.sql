
-- Set search_path on the trigger function (was missing)
ALTER FUNCTION public.validate_handle() SET search_path = public;

-- Revoke public EXECUTE on SECURITY DEFINER functions (they're called via triggers / policies)
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.validate_handle() FROM PUBLIC, anon, authenticated;
