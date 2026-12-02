-- =============================================================================
-- SizeSetu ("One Profile. Multiple Brands.")
-- Migration 0001: Core Database Schema & Indexes
-- All body measurements are stored canonically in centimeters (cm).
-- Weight is stored in kilograms (kg).
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. User Profiles (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    preferred_unit TEXT NOT NULL DEFAULT 'cm' CHECK (preferred_unit IN ('cm', 'in')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Measurement Profiles (multiple profiles per user: Self, Brother, Mom, etc.)
CREATE TABLE IF NOT EXISTS public.measurement_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    profile_name TEXT NOT NULL CHECK (char_length(trim(profile_name)) BETWEEN 1 AND 60),
    gender TEXT NOT NULL CHECK (gender IN ('men', 'women', 'kids')),
    fit_preference TEXT NOT NULL DEFAULT 'regular' CHECK (fit_preference IN ('slim', 'regular', 'relaxed')),
    height_cm NUMERIC(5,1) NOT NULL CHECK (height_cm BETWEEN 50 AND 250),
    weight_kg NUMERIC(5,1) CHECK (weight_kg IS NULL OR (weight_kg BETWEEN 10 AND 300)),
    chest_cm NUMERIC(5,1) NOT NULL CHECK (chest_cm BETWEEN 40 AND 180),
    waist_cm NUMERIC(5,1) NOT NULL CHECK (waist_cm BETWEEN 35 AND 170),
    hips_cm NUMERIC(5,1) NOT NULL CHECK (hips_cm BETWEEN 40 AND 190),
    shoulder_cm NUMERIC(5,1) NOT NULL CHECK (shoulder_cm BETWEEN 20 AND 80),
    sleeve_cm NUMERIC(5,1) NOT NULL CHECK (sleeve_cm BETWEEN 20 AND 100),
    inseam_cm NUMERIC(5,1) NOT NULL CHECK (inseam_cm BETWEEN 25 AND 120),
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Brands
CREATE TABLE IF NOT EXISTS public.brands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 100),
    slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
    description TEXT,
    origin_country TEXT DEFAULT 'India',
    official_chart_url TEXT NOT NULL,
    is_sample_data BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Categories (tops, shirts, t-shirts, jeans, trousers, kurtas, dresses)
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
    slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
    measurement_weights JSONB NOT NULL DEFAULT '{"chest":0.4,"shoulder":0.25,"waist":0.2,"sleeve":0.15}'::jsonb,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Size Charts (ranges in cm)
CREATE TABLE IF NOT EXISTS public.size_charts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
    gender TEXT NOT NULL CHECK (gender IN ('men', 'women', 'kids')),
    size_label TEXT NOT NULL CHECK (char_length(trim(size_label)) BETWEEN 1 AND 24),
    sort_order INT NOT NULL DEFAULT 0,
    chest_min NUMERIC(5,1),
    chest_max NUMERIC(5,1),
    waist_min NUMERIC(5,1),
    waist_max NUMERIC(5,1),
    hips_min NUMERIC(5,1),
    hips_max NUMERIC(5,1),
    shoulder_min NUMERIC(5,1),
    shoulder_max NUMERIC(5,1),
    sleeve_min NUMERIC(5,1),
    sleeve_max NUMERIC(5,1),
    inseam_min NUMERIC(5,1),
    inseam_max NUMERIC(5,1),
    height_min NUMERIC(5,1),
    height_max NUMERIC(5,1),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_brand_cat_gender_size UNIQUE (brand_id, category_id, gender, size_label),
    CONSTRAINT chk_chest_range CHECK (chest_min IS NULL OR chest_max IS NULL OR chest_min <= chest_max),
    CONSTRAINT chk_waist_range CHECK (waist_min IS NULL OR waist_max IS NULL OR waist_min <= waist_max),
    CONSTRAINT chk_hips_range CHECK (hips_min IS NULL OR hips_max IS NULL OR hips_min <= hips_max),
    CONSTRAINT chk_shoulder_range CHECK (shoulder_min IS NULL OR shoulder_max IS NULL OR shoulder_min <= shoulder_max),
    CONSTRAINT chk_sleeve_range CHECK (sleeve_min IS NULL OR sleeve_max IS NULL OR sleeve_min <= sleeve_max),
    CONSTRAINT chk_inseam_range CHECK (inseam_min IS NULL OR inseam_max IS NULL OR inseam_min <= inseam_max),
    CONSTRAINT chk_height_range CHECK (height_min IS NULL OR height_max IS NULL OR height_min <= height_max)
);

-- 6. Brand Search Events (aggregate stats for Admin dashboard)
CREATE TABLE IF NOT EXISTS public.brand_search_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
    category_slug TEXT NOT NULL,
    gender TEXT NOT NULL CHECK (gender IN ('men', 'women', 'kids')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_measurement_profiles_user_id ON public.measurement_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_size_charts_lookup ON public.size_charts(brand_id, category_id, gender, sort_order);
CREATE INDEX IF NOT EXISTS idx_size_charts_cat_gender ON public.size_charts(category_id, gender);
CREATE INDEX IF NOT EXISTS idx_brand_search_events_brand_id ON public.brand_search_events(brand_id);
CREATE INDEX IF NOT EXISTS idx_brand_search_events_created_at ON public.brand_search_events(created_at DESC);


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


-- =============================================================================
-- SizeSetu ("One Profile. Multiple Brands.")
-- Migration 0003: Seed Categories & 12 Popular Indian-Market Brands (SAMPLE DATA)
-- Note: Brand size charts are SAMPLE DATA for demonstration; verify against
-- official brand size charts before purchasing.
-- =============================================================================

INSERT INTO public.categories (name, slug, measurement_weights, sort_order)
VALUES
    ('Tops', 'tops', '{"chest": 0.40, "shoulder": 0.25, "waist": 0.20, "sleeve": 0.15}'::jsonb, 1),
    ('Shirts', 'shirts', '{"chest": 0.40, "shoulder": 0.25, "waist": 0.20, "sleeve": 0.15}'::jsonb, 2),
    ('T-Shirts', 't-shirts', '{"chest": 0.45, "shoulder": 0.25, "waist": 0.20, "sleeve": 0.10}'::jsonb, 3),
    ('Kurtas', 'kurtas', '{"chest": 0.40, "shoulder": 0.25, "waist": 0.20, "sleeve": 0.15}'::jsonb, 4),
    ('Dresses', 'dresses', '{"chest": 0.35, "waist": 0.30, "hips": 0.25, "shoulder": 0.10}'::jsonb, 5),
    ('Jeans', 'jeans', '{"waist": 0.45, "hips": 0.30, "inseam": 0.25}'::jsonb, 6),
    ('Trousers', 'trousers', '{"waist": 0.45, "hips": 0.30, "inseam": 0.25}'::jsonb, 7)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    measurement_weights = EXCLUDED.measurement_weights,
    sort_order = EXCLUDED.sort_order;

INSERT INTO public.brands (name, slug, description, origin_country, official_chart_url, is_sample_data, is_active)
VALUES
    ('Fabindia', 'fabindia', 'Handcrafted Indian ethnic wear, kurtas, tops, and contemporary silhouettes. (Sample chart data)', 'India', 'https://www.fabindia.com/size-guide', TRUE, TRUE),
    ('Manyavar', 'manyavar', 'Traditional Indian menswear, kurtas, and festive silhouettes. (Sample chart data)', 'India', 'https://www.manyavar.com/en-in/size-guide', TRUE, TRUE),
    ('Roadster', 'roadster', 'Contemporary casualwear, denim, shirts, and tees popular on Myntra. (Sample chart data)', 'India', 'https://www.myntra.com/size-chart', TRUE, TRUE),
    ('Allen Solly', 'allen-solly', 'Smart casual and workwear shirts, trousers, tops, and dresses. (Sample chart data)', 'India', 'https://allensolly.abfrl.in/', TRUE, TRUE),
    ('Peter England', 'peter-england', 'Menswear formal shirts, trousers, denim, and everyday tees. (Sample chart data)', 'India', 'https://peterengland.abfrl.in/', TRUE, TRUE),
    ('Zara India', 'zara-india', 'European high-street fashion with tailored, slightly slimmer cuts. (Sample chart data)', 'Spain', 'https://www.zara.com/in/', TRUE, TRUE),
    ('H&M India', 'hm-india', 'Everyday global basics, relaxed tees, shirts, dresses, and denim. (Sample chart data)', 'Sweden', 'https://www2.hm.com/en_in/customer-service/sizeguide.html', TRUE, TRUE),
    ('Levi''s India', 'levis-india', 'Classic denim jeans, casual shirts, and graphic tees. (Sample chart data)', 'USA', 'https://www.levi.in/size-chart.html', TRUE, TRUE),
    ('UNIQLO India', 'uniqlo-india', 'Japanese LifeWear essentials with consistent Asian-friendly grading. (Sample chart data)', 'Japan', 'https://www.uniqlo.com/in/en/', TRUE, TRUE),
    ('W for Woman', 'w-for-woman', 'Modern Indian women''s kurtas, ethnic tops, and bottom wear. (Sample chart data)', 'India', 'https://wforwoman.com/', TRUE, TRUE),
    ('Biba', 'biba', 'Indian ethnic kurtas, salwar suits, and festive dresses for women and kids. (Sample chart data)', 'India', 'https://www.biba.in/', TRUE, TRUE),
    ('Bewakoof', 'bewakoof', 'Youth streetwear, relaxed-fit t-shirts, joggers, and casual denim. (Sample chart data)', 'India', 'https://www.bewakoof.com/', TRUE, TRUE)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    origin_country = EXCLUDED.origin_country,
    official_chart_url = EXCLUDED.official_chart_url,
    is_sample_data = EXCLUDED.is_sample_data,
    is_active = EXCLUDED.is_active;


-- =============================================================================
-- SizeSetu ("One Profile. Multiple Brands.")
-- Migration 0004: Seed SAMPLE Size Charts for 12 Brands
-- IMPORTANT: All values below are SAMPLE DATA in centimeters (cm) for
-- demonstration and testing. Always verify against the official brand chart.
-- =============================================================================

CREATE OR REPLACE FUNCTION pg_temp.seed_size_row(
    p_brand_slug TEXT,
    p_cat_slug TEXT,
    p_gender TEXT,
    p_size_label TEXT,
    p_sort INT,
    p_chest_min NUMERIC, p_chest_max NUMERIC,
    p_waist_min NUMERIC, p_waist_max NUMERIC,
    p_hips_min NUMERIC, p_hips_max NUMERIC,
    p_shoulder_min NUMERIC, p_shoulder_max NUMERIC,
    p_sleeve_min NUMERIC, p_sleeve_max NUMERIC,
    p_inseam_min NUMERIC, p_inseam_max NUMERIC,
    p_height_min NUMERIC, p_height_max NUMERIC
) RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
    v_brand_id UUID;
    v_cat_id UUID;
BEGIN
    SELECT id INTO v_brand_id FROM public.brands WHERE slug = p_brand_slug;
    SELECT id INTO v_cat_id FROM public.categories WHERE slug = p_cat_slug;
    IF v_brand_id IS NULL OR v_cat_id IS NULL THEN
        RETURN;
    END IF;

    INSERT INTO public.size_charts (
        brand_id, category_id, gender, size_label, sort_order,
        chest_min, chest_max, waist_min, waist_max, hips_min, hips_max,
        shoulder_min, shoulder_max, sleeve_min, sleeve_max,
        inseam_min, inseam_max, height_min, height_max
    )
    VALUES (
        v_brand_id, v_cat_id, p_gender, p_size_label, p_sort,
        p_chest_min, p_chest_max, p_waist_min, p_waist_max, p_hips_min, p_hips_max,
        p_shoulder_min, p_shoulder_max, p_sleeve_min, p_sleeve_max,
        p_inseam_min, p_inseam_max, p_height_min, p_height_max
    )
    ON CONFLICT (brand_id, category_id, gender, size_label) DO UPDATE SET
        sort_order = EXCLUDED.sort_order,
        chest_min = EXCLUDED.chest_min, chest_max = EXCLUDED.chest_max,
        waist_min = EXCLUDED.waist_min, waist_max = EXCLUDED.waist_max,
        hips_min = EXCLUDED.hips_min, hips_max = EXCLUDED.hips_max,
        shoulder_min = EXCLUDED.shoulder_min, shoulder_max = EXCLUDED.shoulder_max,
        sleeve_min = EXCLUDED.sleeve_min, sleeve_max = EXCLUDED.sleeve_max,
        inseam_min = EXCLUDED.inseam_min, inseam_max = EXCLUDED.inseam_max,
        height_min = EXCLUDED.height_min, height_max = EXCLUDED.height_max;
END;
$$;

-- Helper block to populate standard alpha upperwear with brand-specific fit offset (cm)
DO $$
DECLARE
    b RECORD;
    c_slug TEXT;
    s RECORD;
BEGIN
    -- MEN UPPERWEAR: Shirts, T-Shirts, Kurtas
    FOR b IN
        SELECT * FROM (VALUES
            ('fabindia',      ARRAY['kurtas','shirts'],            2.0),
            ('manyavar',      ARRAY['kurtas','shirts'],            2.5),
            ('roadster',      ARRAY['shirts','t-shirts'],          0.0),
            ('allen-solly',   ARRAY['shirts','t-shirts'],          0.5),
            ('peter-england', ARRAY['shirts','t-shirts'],          1.0),
            ('zara-india',    ARRAY['shirts','t-shirts'],         -2.0),
            ('hm-india',      ARRAY['shirts','t-shirts'],          1.0),
            ('levis-india',   ARRAY['shirts','t-shirts'],          0.5),
            ('uniqlo-india',  ARRAY['shirts','t-shirts'],         -0.5),
            ('bewakoof',      ARRAY['t-shirts'],                   2.0)
        ) AS t(brand_slug, cats, offset_cm)
    LOOP
        FOREACH c_slug IN ARRAY b.cats LOOP
            FOR s IN
                SELECT * FROM (VALUES
                    ('XS',  1, 86,  91,  71,  76,  86,  91,  40, 42, 58, 60),
                    ('S',   2, 91,  96,  76,  81,  91,  96,  42, 44, 60, 62),
                    ('M',   3, 96,  102, 81,  87,  96,  102, 44, 46, 62, 64),
                    ('L',   4, 102, 108, 87,  93,  102, 108, 46, 48, 64, 66),
                    ('XL',  5, 108, 114, 93,  100, 108, 114, 48, 50, 65, 67),
                    ('XXL', 6, 114, 122, 100, 108, 114, 122, 50, 52, 66, 68)
                ) AS sz(lbl, ord, ch1, ch2, wa1, wa2, hi1, hi2, sh1, sh2, sl1, sl2)
            LOOP
                PERFORM pg_temp.seed_size_row(
                    b.brand_slug, c_slug, 'men', s.lbl, s.ord,
                    s.ch1 + b.offset_cm, s.ch2 + b.offset_cm,
                    s.wa1 + b.offset_cm, s.wa2 + b.offset_cm,
                    s.hi1 + b.offset_cm, s.hi2 + b.offset_cm,
                    s.sh1 + (b.offset_cm * 0.3), s.sh2 + (b.offset_cm * 0.3),
                    s.sl1, s.sl2,
                    NULL, NULL,
                    162, 190
                );
            END LOOP;
        END LOOP;
    END LOOP;

    -- MEN LOWERWEAR: Jeans, Trousers (numeric waist labels)
    FOR b IN
        SELECT * FROM (VALUES
            ('roadster',      ARRAY['jeans','trousers'],  0.0),
            ('allen-solly',   ARRAY['trousers'],          0.5),
            ('peter-england', ARRAY['jeans','trousers'],  1.0),
            ('zara-india',    ARRAY['jeans','trousers'], -1.5),
            ('hm-india',      ARRAY['jeans','trousers'],  0.5),
            ('levis-india',   ARRAY['jeans','trousers'],  0.0),
            ('uniqlo-india',  ARRAY['jeans','trousers'], -0.5),
            ('bewakoof',      ARRAY['jeans','trousers'],  1.5),
            ('fabindia',      ARRAY['trousers'],          1.5)
        ) AS t(brand_slug, cats, offset_cm)
    LOOP
        FOREACH c_slug IN ARRAY b.cats LOOP
            FOR s IN
                SELECT * FROM (VALUES
                    ('28', 1, 70,  74,  88,  92,  76, 80),
                    ('30', 2, 75,  79,  92,  96,  77, 81),
                    ('32', 3, 80,  84,  97,  101, 78, 82),
                    ('34', 4, 85,  89,  102, 106, 79, 83),
                    ('36', 5, 90,  95,  107, 112, 80, 84),
                    ('38', 6, 96,  101, 112, 118, 80, 84)
                ) AS sz(lbl, ord, wa1, wa2, hi1, hi2, in1, in2)
            LOOP
                PERFORM pg_temp.seed_size_row(
                    b.brand_slug, c_slug, 'men', s.lbl, s.ord,
                    NULL, NULL,
                    s.wa1 + b.offset_cm, s.wa2 + b.offset_cm,
                    s.hi1 + b.offset_cm, s.hi2 + b.offset_cm,
                    NULL, NULL,
                    NULL, NULL,
                    s.in1, s.in2,
                    162, 190
                );
            END LOOP;
        END LOOP;
    END LOOP;

    -- WOMEN UPPERWEAR & DRESSES: Tops, Shirts, T-Shirts, Kurtas, Dresses
    FOR b IN
        SELECT * FROM (VALUES
            ('fabindia',     ARRAY['kurtas','tops','dresses'],             2.0),
            ('w-for-woman',  ARRAY['kurtas','tops','dresses'],             1.0),
            ('biba',         ARRAY['kurtas','tops','dresses'],             1.5),
            ('roadster',     ARRAY['tops','shirts','t-shirts','dresses'],  0.0),
            ('allen-solly',  ARRAY['tops','shirts','dresses'],             0.5),
            ('zara-india',   ARRAY['tops','shirts','t-shirts','dresses'], -2.0),
            ('hm-india',     ARRAY['tops','shirts','t-shirts','dresses'],  1.0),
            ('levis-india',  ARRAY['tops','shirts','t-shirts'],            0.0),
            ('uniqlo-india', ARRAY['tops','shirts','t-shirts','dresses'], -0.5),
            ('bewakoof',     ARRAY['tops','t-shirts'],                     2.0)
        ) AS t(brand_slug, cats, offset_cm)
    LOOP
        FOREACH c_slug IN ARRAY b.cats LOOP
            FOR s IN
                SELECT * FROM (VALUES
                    ('XS',  1, 78,  82,  62, 66,  86,  90,  35, 37, 54, 56),
                    ('S',   2, 82,  87,  66, 71,  90,  95,  37, 38, 56, 58),
                    ('M',   3, 87,  92,  71, 76,  95,  100, 38, 40, 58, 60),
                    ('L',   4, 92,  98,  76, 82,  100, 106, 40, 41, 59, 61),
                    ('XL',  5, 98,  104, 82, 89,  106, 112, 41, 43, 60, 62),
                    ('XXL', 6, 104, 112, 89, 97,  112, 120, 43, 45, 61, 63)
                ) AS sz(lbl, ord, ch1, ch2, wa1, wa2, hi1, hi2, sh1, sh2, sl1, sl2)
            LOOP
                PERFORM pg_temp.seed_size_row(
                    b.brand_slug, c_slug, 'women', s.lbl, s.ord,
                    s.ch1 + b.offset_cm, s.ch2 + b.offset_cm,
                    s.wa1 + b.offset_cm, s.wa2 + b.offset_cm,
                    s.hi1 + b.offset_cm, s.hi2 + b.offset_cm,
                    s.sh1 + (b.offset_cm * 0.25), s.sh2 + (b.offset_cm * 0.25),
                    s.sl1, s.sl2,
                    NULL, NULL,
                    150, 178
                );
            END LOOP;
        END LOOP;
    END LOOP;

    -- WOMEN LOWERWEAR: Jeans, Trousers
    FOR b IN
        SELECT * FROM (VALUES
            ('roadster',     ARRAY['jeans','trousers'],  0.0),
            ('allen-solly',  ARRAY['trousers'],          0.5),
            ('zara-india',   ARRAY['jeans','trousers'], -1.5),
            ('hm-india',     ARRAY['jeans','trousers'],  1.0),
            ('levis-india',  ARRAY['jeans','trousers'],  0.0),
            ('uniqlo-india', ARRAY['jeans','trousers'], -0.5),
            ('w-for-woman',  ARRAY['trousers'],          1.0),
            ('biba',         ARRAY['trousers'],          1.5),
            ('fabindia',     ARRAY['trousers'],          1.5)
        ) AS t(brand_slug, cats, offset_cm)
    LOOP
        FOREACH c_slug IN ARRAY b.cats LOOP
            FOR s IN
                SELECT * FROM (VALUES
                    ('26', 1, 63, 67,  87,  91,  72, 76),
                    ('28', 2, 68, 72,  92,  96,  73, 77),
                    ('30', 3, 73, 77,  97,  101, 74, 78),
                    ('32', 4, 78, 83,  102, 107, 75, 79),
                    ('34', 5, 84, 89,  108, 113, 75, 79),
                    ('36', 6, 90, 96,  114, 120, 76, 80)
                ) AS sz(lbl, ord, wa1, wa2, hi1, hi2, in1, in2)
            LOOP
                PERFORM pg_temp.seed_size_row(
                    b.brand_slug, c_slug, 'women', s.lbl, s.ord,
                    NULL, NULL,
                    s.wa1 + b.offset_cm, s.wa2 + b.offset_cm,
                    s.hi1 + b.offset_cm, s.hi2 + b.offset_cm,
                    NULL, NULL,
                    NULL, NULL,
                    s.in1, s.in2,
                    150, 178
                );
            END LOOP;
        END LOOP;
    END LOOP;

    -- KIDS APPAREL: T-Shirts, Shirts, Kurtas, Dresses, Jeans, Trousers
    FOR b IN
        SELECT * FROM (VALUES
            ('fabindia',     ARRAY['kurtas','dresses','shirts'],  1.0),
            ('biba',         ARRAY['kurtas','dresses','tops'],    1.0),
            ('hm-india',     ARRAY['t-shirts','dresses','jeans'], 0.0),
            ('uniqlo-india', ARRAY['t-shirts','jeans','trousers'],-0.5),
            ('zara-india',   ARRAY['t-shirts','dresses','jeans'],-1.0),
            ('allen-solly',  ARRAY['shirts','t-shirts','trousers'],0.0)
        ) AS t(brand_slug, cats, offset_cm)
    LOOP
        FOREACH c_slug IN ARRAY b.cats LOOP
            FOR s IN
                SELECT * FROM (VALUES
                    ('4-5Y',  1, 56, 60, 52, 55, 58, 62, 26, 28, 36, 40, 44, 48, 104, 114),
                    ('6-7Y',  2, 61, 65, 55, 58, 63, 67, 29, 31, 41, 45, 50, 55, 115, 126),
                    ('8-9Y',  3, 66, 70, 58, 62, 68, 73, 31, 33, 46, 50, 56, 62, 127, 138),
                    ('10-11Y',4, 71, 76, 62, 66, 74, 79, 34, 36, 50, 54, 63, 68, 139, 149),
                    ('12-13Y',5, 77, 83, 66, 71, 80, 86, 36, 39, 54, 58, 69, 74, 150, 160)
                ) AS sz(lbl, ord, ch1, ch2, wa1, wa2, hi1, hi2, sh1, sh2, sl1, sl2, in1, in2, ht1, ht2)
            LOOP
                PERFORM pg_temp.seed_size_row(
                    b.brand_slug, c_slug, 'kids', s.lbl, s.ord,
                    s.ch1 + b.offset_cm, s.ch2 + b.offset_cm,
                    s.wa1 + b.offset_cm, s.wa2 + b.offset_cm,
                    s.hi1 + b.offset_cm, s.hi2 + b.offset_cm,
                    s.sh1, s.sh2,
                    s.sl1, s.sl2,
                    s.in1, s.in2,
                    s.ht1, s.ht2
                );
            END LOOP;
        END LOOP;
    END LOOP;
END $$;

