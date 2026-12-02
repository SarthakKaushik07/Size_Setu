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
