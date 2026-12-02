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
