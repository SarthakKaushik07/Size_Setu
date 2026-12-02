-- =============================================================================
-- SizeSetu ("One Profile. Multiple Brands.")
-- Migration 0002: Row Level Security (RLS), Helper Functions & Triggers
-- =============================================================================

-- Helper: Check if current authenticated user is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.user_profiles
        WHERE id = auth.uid()
          AND role = 'admin'
    );
$$;

-- Trigger function: Keep updated_at current
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER trg_user_profiles_updated_at
    BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_measurement_profiles_updated_at ON public.measurement_profiles;
CREATE TRIGGER trg_measurement_profiles_updated_at
    BEFORE UPDATE ON public.measurement_profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_brands_updated_at ON public.brands;
CREATE TRIGGER trg_brands_updated_at
    BEFORE UPDATE ON public.brands
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_size_charts_updated_at ON public.size_charts;
CREATE TRIGGER trg_size_charts_updated_at
    BEFORE UPDATE ON public.size_charts
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Trigger function: Auto-create user_profiles row when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.user_profiles (id, email, full_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
        'user'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger function: Prevent non-admins from escalating their own role
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
        -- Allow changes from SQL editor / service_role (auth.uid() IS NULL) or existing admin
        IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
            RAISE EXCEPTION 'Permission denied: cannot modify user role';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.user_profiles;
CREATE TRIGGER trg_prevent_role_escalation
    BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- Enable RLS on ALL tables
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.measurement_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.size_charts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_search_events ENABLE ROW LEVEL SECURITY;

-- Policies: user_profiles
DROP POLICY IF EXISTS "Users read own profile or admin reads all" ON public.user_profiles;
CREATE POLICY "Users read own profile or admin reads all"
    ON public.user_profiles FOR SELECT
    USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users insert own profile as standard user" ON public.user_profiles;
CREATE POLICY "Users insert own profile as standard user"
    ON public.user_profiles FOR INSERT
    WITH CHECK (auth.uid() = id AND role = 'user');

DROP POLICY IF EXISTS "Users update own profile" ON public.user_profiles;
CREATE POLICY "Users update own profile"
    ON public.user_profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users delete own profile" ON public.user_profiles;
CREATE POLICY "Users delete own profile"
    ON public.user_profiles FOR DELETE
    USING (auth.uid() = id);

-- Policies: measurement_profiles (strictly private to owner)
DROP POLICY IF EXISTS "Users select own measurement profiles" ON public.measurement_profiles;
CREATE POLICY "Users select own measurement profiles"
    ON public.measurement_profiles FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own measurement profiles" ON public.measurement_profiles;
CREATE POLICY "Users insert own measurement profiles"
    ON public.measurement_profiles FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own measurement profiles" ON public.measurement_profiles;
CREATE POLICY "Users update own measurement profiles"
    ON public.measurement_profiles FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own measurement profiles" ON public.measurement_profiles;
CREATE POLICY "Users delete own measurement profiles"
    ON public.measurement_profiles FOR DELETE
    USING (auth.uid() = user_id);

-- Policies: brands (publicly readable, admin-only writable)
DROP POLICY IF EXISTS "Brands are publicly readable" ON public.brands;
CREATE POLICY "Brands are publicly readable"
    ON public.brands FOR SELECT
    USING (TRUE);

DROP POLICY IF EXISTS "Admins insert brands" ON public.brands;
CREATE POLICY "Admins insert brands"
    ON public.brands FOR INSERT
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins update brands" ON public.brands;
CREATE POLICY "Admins update brands"
    ON public.brands FOR UPDATE
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins delete brands" ON public.brands;
CREATE POLICY "Admins delete brands"
    ON public.brands FOR DELETE
    USING (public.is_admin());

-- Policies: categories (publicly readable, admin-only writable)
DROP POLICY IF EXISTS "Categories are publicly readable" ON public.categories;
CREATE POLICY "Categories are publicly readable"
    ON public.categories FOR SELECT
    USING (TRUE);

DROP POLICY IF EXISTS "Admins insert categories" ON public.categories;
CREATE POLICY "Admins insert categories"
    ON public.categories FOR INSERT
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins update categories" ON public.categories;
CREATE POLICY "Admins update categories"
    ON public.categories FOR UPDATE
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins delete categories" ON public.categories;
CREATE POLICY "Admins delete categories"
    ON public.categories FOR DELETE
    USING (public.is_admin());

-- Policies: size_charts (publicly readable, admin-only writable)
DROP POLICY IF EXISTS "Size charts are publicly readable" ON public.size_charts;
CREATE POLICY "Size charts are publicly readable"
    ON public.size_charts FOR SELECT
    USING (TRUE);

DROP POLICY IF EXISTS "Admins insert size charts" ON public.size_charts;
CREATE POLICY "Admins insert size charts"
    ON public.size_charts FOR INSERT
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins update size charts" ON public.size_charts;
CREATE POLICY "Admins update size charts"
    ON public.size_charts FOR UPDATE
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins delete size charts" ON public.size_charts;
CREATE POLICY "Admins delete size charts"
    ON public.size_charts FOR DELETE
    USING (public.is_admin());

-- Policies: brand_search_events (insert allowed for logging, select restricted to admins)
DROP POLICY IF EXISTS "Allow logging brand search events" ON public.brand_search_events;
CREATE POLICY "Allow logging brand search events"
    ON public.brand_search_events FOR INSERT
    WITH CHECK (brand_id IS NOT NULL);

DROP POLICY IF EXISTS "Admins read brand search events" ON public.brand_search_events;
CREATE POLICY "Admins read brand search events"
    ON public.brand_search_events FOR SELECT
    USING (public.is_admin());
