-- ============================================================================
-- Eqawings Business Management Platform — Phase 3
-- Migration 002: Zero-Trust Row Level Security (RLS) & Auth Profile Trigger
-- ============================================================================

-- Helper: Safely read a user's RBAC role without recursive RLS issues
CREATE OR REPLACE FUNCTION public.get_user_role(uid UUID DEFAULT auth.uid())
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = uid LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('super_admin', 'manager', 'employee')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_manager_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('super_admin', 'manager')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'super_admin'
  );
$$;

-- Auto-create profile row when a Supabase Auth user is created
-- NOTE: Does NOT auto-assign any admin role (roles must be explicitly granted).
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- Enable RLS on ALL 12 tables
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- 1. profiles
CREATE POLICY "profiles_select_self_or_staff" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_staff());

CREATE POLICY "profiles_update_self_or_super_admin" ON public.profiles
  FOR UPDATE USING (id = auth.uid() OR public.is_super_admin())
  WITH CHECK (id = auth.uid() OR public.is_super_admin());

-- 2. user_roles (Strict: only Super Admin can mutate roles)
CREATE POLICY "user_roles_select_self_or_super_admin" ON public.user_roles
  FOR SELECT USING (user_id = auth.uid() OR public.is_super_admin());

CREATE POLICY "user_roles_manage_super_admin_only" ON public.user_roles
  FOR ALL USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- 3. customers
CREATE POLICY "customers_select_staff" ON public.customers
  FOR SELECT USING (public.is_staff());

CREATE POLICY "customers_insert_manager_admin" ON public.customers
  FOR INSERT WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "customers_update_manager_admin" ON public.customers
  FOR UPDATE USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "customers_delete_manager_admin" ON public.customers
  FOR DELETE USING (public.is_manager_or_admin());

-- 4. leads (Public website Connect forms can INSERT; only staff can read/manage)
CREATE POLICY "leads_public_insert" ON public.leads
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND assigned_to IS NULL
    AND converted_customer_id IS NULL
  );

CREATE POLICY "leads_select_staff" ON public.leads
  FOR SELECT USING (public.is_staff());

CREATE POLICY "leads_update_staff" ON public.leads
  FOR UPDATE USING (public.is_staff())
  WITH CHECK (public.is_staff());

CREATE POLICY "leads_delete_manager_admin" ON public.leads
  FOR DELETE USING (public.is_manager_or_admin());

-- 5. projects
CREATE POLICY "projects_select_staff" ON public.projects
  FOR SELECT USING (public.is_staff());

CREATE POLICY "projects_manage_manager_admin" ON public.projects
  FOR ALL USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

-- 6. tasks
CREATE POLICY "tasks_select_staff" ON public.tasks
  FOR SELECT USING (public.is_staff());

CREATE POLICY "tasks_insert_manager_admin" ON public.tasks
  FOR INSERT WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "tasks_update_assignee_or_manager" ON public.tasks
  FOR UPDATE USING (assigned_to = auth.uid() OR public.is_manager_or_admin())
  WITH CHECK (assigned_to = auth.uid() OR public.is_manager_or_admin());

CREATE POLICY "tasks_delete_manager_admin" ON public.tasks
  FOR DELETE USING (public.is_manager_or_admin());

-- 7. employees
CREATE POLICY "employees_select_staff" ON public.employees
  FOR SELECT USING (public.is_staff());

CREATE POLICY "employees_manage_super_admin" ON public.employees
  FOR ALL USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- 8. transactions (Strictly Finance-authorized roles; ZERO employee/public access)
CREATE POLICY "transactions_select_manager_admin" ON public.transactions
  FOR SELECT USING (public.is_manager_or_admin());

CREATE POLICY "transactions_insert_manager_admin" ON public.transactions
  FOR INSERT WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "transactions_update_super_admin" ON public.transactions
  FOR UPDATE USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "transactions_delete_super_admin" ON public.transactions
  FOR DELETE USING (public.is_super_admin());

-- 9. invoices
CREATE POLICY "invoices_select_manager_admin" ON public.invoices
  FOR SELECT USING (public.is_manager_or_admin());

CREATE POLICY "invoices_insert_manager_admin" ON public.invoices
  FOR INSERT WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "invoices_update_manager_admin" ON public.invoices
  FOR UPDATE USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "invoices_delete_super_admin" ON public.invoices
  FOR DELETE USING (public.is_super_admin());

-- 10. services (Public read for published services; Manager/Admin CMS edit)
CREATE POLICY "services_public_read" ON public.services
  FOR SELECT TO anon, authenticated
  USING (is_published = TRUE OR public.is_staff());

CREATE POLICY "services_manage_manager_admin" ON public.services
  FOR ALL USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

-- 11. website_content (Public read for published CMS blocks; Manager/Admin edit)
CREATE POLICY "website_content_public_read" ON public.website_content
  FOR SELECT TO anon, authenticated
  USING (is_published = TRUE OR public.is_staff());

CREATE POLICY "website_content_manage_manager_admin" ON public.website_content
  FOR ALL USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

-- 12. activity_logs (Append-only: staff can insert own logs, Super Admin can read, NO update/delete)
CREATE POLICY "activity_logs_insert_staff" ON public.activity_logs
  FOR INSERT WITH CHECK (public.is_staff() AND (actor_id IS NULL OR actor_id = auth.uid()));

CREATE POLICY "activity_logs_select_super_admin" ON public.activity_logs
  FOR SELECT USING (public.is_super_admin());
