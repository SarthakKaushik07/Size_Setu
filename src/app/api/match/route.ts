import { NextResponse } from 'next/server';
import { createClient, isSupabaseServerConfigured } from '@/lib/supabase/server';
import { getCatalogData, getSizeChartsForQuery } from '@/lib/data/catalog';
import { matchAcrossBrands } from '@/lib/matching/engine';
import { MatchRequestSchema } from '@/lib/validation/schemas';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { verifySameOrigin } from '@/lib/security/csrf';

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit({
    key: `match:${ip}`,
    limit: 60,
    windowMs: 60_000,
  });

  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many size match requests. Please wait a moment and try again.' },
      {
        status: 429,
        headers: { 'Retry-After': String(rl.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  const parsed = MatchRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Validation failed',
        issues: parsed.error.issues.map((i) => ({
          field: i.path.join('.'),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  const { gender, categorySlug, fitPreference, measurements, brandSlug } = parsed.data;
  const catalog = await getCatalogData();

  const category = catalog.categories.find((c) => c.slug === categorySlug);
  if (!category) {
    return NextResponse.json({ error: 'Category not found' }, { status: 404 });
  }

  let targetBrands = catalog.brands.filter((b) => b.is_active);
  if (brandSlug) {
    targetBrands = targetBrands.filter((b) => b.slug === brandSlug);
  }

  const charts = await getSizeChartsForQuery({
    categoryId: category.id,
    gender,
    brandId: targetBrands.length === 1 && brandSlug ? targetBrands[0].id : undefined,
  });

  const results = matchAcrossBrands({
    brands: targetBrands,
    sizeCharts: charts,
    measurements,
    categoryWeights: category.measurement_weights,
    fitPreference,
  });

  // Log search analytics for matched brands when Supabase is configured (fire-and-forget)
  if (isSupabaseServerConfigured() && results.length > 0) {
    try {
      const supabase = await createClient();
      const events = results.slice(0, 12).map((r) => ({
        brand_id: r.brandId,
        category_slug: category.slug,
        gender,
      }));
      await supabase.from('brand_search_events').insert(events);
    } catch {
      // Non-critical analytics insert should never break matching
    }
  }

  return NextResponse.json({
    source: catalog.source,
    category: {
      id: category.id,
      name: category.name,
      slug: category.slug,
      weights: category.measurement_weights,
    },
    gender,
    fitPreference,
    disclaimer:
      'Sample data — verify against the official brand size chart before purchasing.',
    results,
  });
}
