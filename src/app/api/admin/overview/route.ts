import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase/require-admin';

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { supabase } = auth;

  const [usersCountRes, brandsRes, categoriesRes, chartsCountRes, eventsRes] =
    await Promise.all([
      supabase.from('user_profiles').select('*', { count: 'exact', head: true }),
      supabase.from('brands').select('*').order('name', { ascending: true }),
      supabase.from('categories').select('*').order('sort_order', { ascending: true }),
      supabase.from('size_charts').select('*', { count: 'exact', head: true }),
      supabase
        .from('brand_search_events')
        .select('brand_id, brands(name, slug)')
        .order('created_at', { ascending: false })
        .limit(1000),
    ]);

  // Aggregate most-searched brands
  const countsMap = new Map<string, { brandId: string; name: string; count: number }>();
  for (const ev of eventsRes.data ?? []) {
    const brandId = ev.brand_id as string;
    const brandObj = ev.brands as unknown as { name?: string } | null;
    const prev = countsMap.get(brandId) ?? {
      brandId,
      name: brandObj?.name ?? 'Unknown',
      count: 0,
    };
    prev.count += 1;
    countsMap.set(brandId, prev);
  }

  const topBrands = Array.from(countsMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return NextResponse.json({
    stats: {
      totalUsers: usersCountRes.count ?? 0,
      totalBrands: brandsRes.data?.length ?? 0,
      totalCategories: categoriesRes.data?.length ?? 0,
      totalSizeChartRows: chartsCountRes.count ?? 0,
      totalSearchEvents: eventsRes.data?.length ?? 0,
      topBrands,
    },
    brands: brandsRes.data ?? [],
    categories: categoriesRes.data ?? [],
  });
}
