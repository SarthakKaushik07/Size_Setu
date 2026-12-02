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
