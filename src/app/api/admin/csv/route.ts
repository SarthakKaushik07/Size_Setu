import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase/require-admin';
import { verifySameOrigin } from '@/lib/security/csrf';
import {
  parseSizeChartCsv,
  serializeSizeChartsToCsv,
  type CsvExportRow,
} from '@/lib/csv/size-charts';

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { supabase } = auth;
  const [brandsRes, categoriesRes, chartsRes] = await Promise.all([
    supabase.from('brands').select('id, slug'),
    supabase.from('categories').select('id, slug'),
    supabase
      .from('size_charts')
      .select('*')
      .order('brand_id')
      .order('category_id')
      .order('gender')
      .order('sort_order'),
  ]);

  const brandSlugById = new Map((brandsRes.data ?? []).map((b) => [b.id, b.slug]));
  const catSlugById = new Map((categoriesRes.data ?? []).map((c) => [c.id, c.slug]));

  const exportRows: CsvExportRow[] = (chartsRes.data ?? []).map((row) => ({
    brand_slug: brandSlugById.get(row.brand_id) ?? 'unknown',
    category_slug: catSlugById.get(row.category_id) ?? 'unknown',
    gender: row.gender,
    size_label: row.size_label,
    sort_order: row.sort_order,
    chest_min: row.chest_min,
    chest_max: row.chest_max,
    waist_min: row.waist_min,
    waist_max: row.waist_max,
    hips_min: row.hips_min,
    hips_max: row.hips_max,
    shoulder_min: row.shoulder_min,
    shoulder_max: row.shoulder_max,
    sleeve_min: row.sleeve_min,
    sleeve_max: row.sleeve_max,
    inseam_min: row.inseam_min,
    inseam_max: row.inseam_max,
    height_min: row.height_min,
    height_max: row.height_max,
  }));

  const csv = serializeSizeChartsToCsv(exportRows);
  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="sizesetu-size-charts.csv"',
    },
  });
}

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: { csv?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body.csv || typeof body.csv !== 'string' || body.csv.length > 500_000) {
    return NextResponse.json(
      { error: 'CSV text is required and must be under 500 KB.' },
      { status: 400 }
    );
  }

  const [brandsRes, categoriesRes] = await Promise.all([
    auth.supabase.from('brands').select('id, slug'),
    auth.supabase.from('categories').select('id, slug'),
  ]);

  const brandIdBySlug = new Map((brandsRes.data ?? []).map((b) => [b.slug, b.id]));
  const categoryIdBySlug = new Map((categoriesRes.data ?? []).map((c) => [c.slug, c.id]));

  const parsed = parseSizeChartCsv({
    csvText: body.csv,
    brandIdBySlug,
    categoryIdBySlug,
  });

  if (parsed.validRows.length === 0) {
    return NextResponse.json(
      { error: 'No valid rows found in CSV.', errors: parsed.errors },
      { status: 400 }
    );
  }

  const { error } = await auth.supabase
    .from('size_charts')
    .upsert(parsed.validRows, { onConflict: 'brand_id,category_id,gender,size_label' });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    importedCount: parsed.validRows.length,
    errors: parsed.errors,
  });
}
