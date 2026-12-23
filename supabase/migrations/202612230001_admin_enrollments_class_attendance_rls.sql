-- Admin access for the new enrollment and class attendance screens.
-- Run this migration in the Supabase SQL Editor for project amztgtcwjxeomluqpqmk.
-- Access remains restricted to active admin profiles through is_active_admin().

ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_attendance ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_manage_enrollments_app" ON public.enrollments;
CREATE POLICY "admins_manage_enrollments_app"
ON public.enrollments
FOR ALL
TO authenticated
USING (public.is_active_admin())
WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "admins_manage_class_sessions_app" ON public.class_sessions;
CREATE POLICY "admins_manage_class_sessions_app"
ON public.class_sessions
FOR ALL
TO authenticated
USING (public.is_active_admin())
WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "admins_manage_class_attendance_app" ON public.class_attendance;
CREATE POLICY "admins_manage_class_attendance_app"
ON public.class_attendance
FOR ALL
TO authenticated
USING (public.is_active_admin())
WITH CHECK (public.is_active_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.enrollments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.class_sessions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.class_attendance TO authenticated;
