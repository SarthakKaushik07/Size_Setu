import { createClient, isSupabaseServerConfigured } from '@/lib/supabase/server';
import type { BrandInfo, CategoryWeights, Gender, SizeChartRow } from '@/lib/matching/engine';

export interface CategoryInfo {
  id: string;
  name: string;
  slug: string;
  measurement_weights: CategoryWeights;
  sort_order: number;
}

export interface BrandFull extends BrandInfo {
  description: string | null;
  is_active: boolean;
}

const FALLBACK_CATEGORIES: CategoryInfo[] = [
  {
    id: '00000000-0000-0000-0000-000000000101',
    name: 'Tops',
    slug: 'tops',
    measurement_weights: { chest: 0.4, shoulder: 0.25, waist: 0.2, sleeve: 0.15 },
    sort_order: 1,
  },
  {
    id: '00000000-0000-0000-0000-000000000102',
    name: 'Shirts',
    slug: 'shirts',
    measurement_weights: { chest: 0.4, shoulder: 0.25, waist: 0.2, sleeve: 0.15 },
    sort_order: 2,
  },
  {
    id: '00000000-0000-0000-0000-000000000103',
    name: 'T-Shirts',
    slug: 't-shirts',
    measurement_weights: { chest: 0.45, shoulder: 0.25, waist: 0.2, sleeve: 0.1 },
    sort_order: 3,
  },
  {
    id: '00000000-0000-0000-0000-000000000104',
    name: 'Kurtas',
    slug: 'kurtas',
    measurement_weights: { chest: 0.4, shoulder: 0.25, waist: 0.2, sleeve: 0.15 },
    sort_order: 4,
  },
  {
    id: '00000000-0000-0000-0000-000000000105',
    name: 'Dresses',
    slug: 'dresses',
    measurement_weights: { chest: 0.35, waist: 0.3, hips: 0.25, shoulder: 0.1 },
    sort_order: 5,
  },
  {
    id: '00000000-0000-0000-0000-000000000106',
    name: 'Jeans',
    slug: 'jeans',
    measurement_weights: { waist: 0.45, hips: 0.3, inseam: 0.25 },
    sort_order: 6,
  },
  {
    id: '00000000-0000-0000-0000-000000000107',
    name: 'Trousers',
    slug: 'trousers',
    measurement_weights: { waist: 0.45, hips: 0.3, inseam: 0.25 },
    sort_order: 7,
  },
];

const FALLBACK_BRANDS: BrandFull[] = [
  {
    id: '00000000-0000-0000-0000-000000000201',
    name: 'Fabindia',
    slug: 'fabindia',
    description: 'Handcrafted Indian ethnic wear, kurtas, tops, and contemporary silhouettes. (Sample chart data)',
    origin_country: 'India',
    official_chart_url: 'https://www.fabindia.com/size-guide',
    is_sample_data: true,
    is_active: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000202',
    name: 'Manyavar',
    slug: 'manyavar',
    description: 'Traditional Indian menswear, kurtas, and festive silhouettes. (Sample chart data)',
    origin_country: 'India',
    official_chart_url: 'https://www.manyavar.com/en-in/size-guide',
    is_sample_data: true,
    is_active: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000203',
    name: 'Roadster',
    slug: 'roadster',
    description: 'Contemporary casualwear, denim, shirts, and tees popular on Myntra. (Sample chart data)',
    origin_country: 'India',
    official_chart_url: 'https://www.myntra.com/size-chart',
    is_sample_data: true,
    is_active: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000204',
    name: 'Allen Solly',
    slug: 'allen-solly',
    description: 'Smart casual and workwear shirts, trousers, tops, and dresses. (Sample chart data)',
    origin_country: 'India',
    official_chart_url: 'https://allensolly.abfrl.in/',
    is_sample_data: true,
    is_active: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000205',
    name: 'Peter England',
    slug: 'peter-england',
    description: 'Menswear formal shirts, trousers, denim, and everyday tees. (Sample chart data)',
    origin_country: 'India',
    official_chart_url: 'https://peterengland.abfrl.in/',
    is_sample_data: true,
    is_active: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000206',
    name: 'Zara India',
    slug: 'zara-india',
    description: 'European high-street fashion with tailored, slightly slimmer cuts. (Sample chart data)',
    origin_country: 'Spain',
    official_chart_url: 'https://www.zara.com/in/',
    is_sample_data: true,
    is_active: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000207',
    name: 'H&M India',
    slug: 'hm-india',
    description: 'Everyday global basics, relaxed tees, shirts, dresses, and denim. (Sample chart data)',
    origin_country: 'Sweden',
    official_chart_url: 'https://www2.hm.com/en_in/customer-service/sizeguide.html',
    is_sample_data: true,
    is_active: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000208',
    name: "Levi's India",
    slug: 'levis-india',
    description: 'Classic denim jeans, casual shirts, and graphic tees. (Sample chart data)',
    origin_country: 'USA',
    official_chart_url: 'https://www.levi.in/size-chart.html',
    is_sample_data: true,
    is_active: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000209',
    name: 'UNIQLO India',
    slug: 'uniqlo-india',
    description: 'Japanese LifeWear essentials with consistent Asian-friendly grading. (Sample chart data)',
    origin_country: 'Japan',
    official_chart_url: 'https://www.uniqlo.com/in/en/',
    is_sample_data: true,
    is_active: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000210',
    name: 'W for Woman',
    slug: 'w-for-woman',
    description: "Modern Indian women's kurtas, ethnic tops, and bottom wear. (Sample chart data)",
    origin_country: 'India',
    official_chart_url: 'https://wforwoman.com/',
    is_sample_data: true,
    is_active: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000211',
    name: 'Biba',
    slug: 'biba',
    description: "Indian ethnic kurtas, salwar suits, and festive dresses for women and kids. (Sample chart data)",
    origin_country: 'India',
    official_chart_url: 'https://www.biba.in/',
    is_sample_data: true,
    is_active: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000212',
    name: 'Bewakoof',
    slug: 'bewakoof',
    description: 'Youth streetwear, relaxed-fit t-shirts, joggers, and casual denim. (Sample chart data)',
    origin_country: 'India',
    official_chart_url: 'https://www.bewakoof.com/',
    is_sample_data: true,
    is_active: true,
  },
];

function buildFallbackCharts(): SizeChartRow[] {
  const rows: SizeChartRow[] = [];
  const catBySlug = new Map(FALLBACK_CATEGORIES.map((c) => [c.slug, c.id]));
  const brandBySlug = new Map(FALLBACK_BRANDS.map((b) => [b.slug, b.id]));
  let idx = 1;

  const pushAlpha = (
    brandSlug: string,
    catSlugs: string[],
    gender: Gender,
    offset: number,
    table: Array<[string, number, number, number, number, number, number, number, number, number, number, number]>
  ) => {
    const brandId = brandBySlug.get(brandSlug);
    if (!brandId) return;
    for (const cSlug of catSlugs) {
      const catId = catBySlug.get(cSlug);
      if (!catId) continue;
      for (const [label, ord, ch1, ch2, wa1, wa2, hi1, hi2, sh1, sh2, sl1, sl2] of table) {
        rows.push({
          id: `fallback-${idx++}`,
          brand_id: brandId,
          category_id: catId,
          gender,
          size_label: label,
          sort_order: ord,
          chest_min: ch1 + offset,
          chest_max: ch2 + offset,
          waist_min: wa1 + offset,
          waist_max: wa2 + offset,
          hips_min: hi1 + offset,
          hips_max: hi2 + offset,
          shoulder_min: Math.round((sh1 + offset * 0.3) * 10) / 10,
          shoulder_max: Math.round((sh2 + offset * 0.3) * 10) / 10,
          sleeve_min: sl1,
          sleeve_max: sl2,
          inseam_min: null,
          inseam_max: null,
          height_min: gender === 'women' ? 150 : 162,
          height_max: gender === 'women' ? 178 : 190,
        });
      }
    }
  };

  const menUpper: Array<[string, number, number, number, number, number, number, number, number, number, number, number]> = [
    ['XS', 1, 86, 91, 71, 76, 86, 91, 40, 42, 58, 60],
    ['S', 2, 91, 96, 76, 81, 91, 96, 42, 44, 60, 62],
    ['M', 3, 96, 102, 81, 87, 96, 102, 44, 46, 62, 64],
    ['L', 4, 102, 108, 87, 93, 102, 108, 46, 48, 64, 66],
    ['XL', 5, 108, 114, 93, 100, 108, 114, 48, 50, 65, 67],
    ['XXL', 6, 114, 122, 100, 108, 114, 122, 50, 52, 66, 68],
  ];

  pushAlpha('fabindia', ['kurtas', 'shirts'], 'men', 2.0, menUpper);
  pushAlpha('manyavar', ['kurtas', 'shirts'], 'men', 2.5, menUpper);
  pushAlpha('roadster', ['shirts', 't-shirts'], 'men', 0, menUpper);
  pushAlpha('allen-solly', ['shirts', 't-shirts'], 'men', 0.5, menUpper);
  pushAlpha('peter-england', ['shirts', 't-shirts'], 'men', 1.0, menUpper);
  pushAlpha('zara-india', ['shirts', 't-shirts'], 'men', -2.0, menUpper);
  pushAlpha('hm-india', ['shirts', 't-shirts'], 'men', 1.0, menUpper);
  pushAlpha('levis-india', ['shirts', 't-shirts'], 'men', 0.5, menUpper);
  pushAlpha('uniqlo-india', ['shirts', 't-shirts'], 'men', -0.5, menUpper);
  pushAlpha('bewakoof', ['t-shirts'], 'men', 2.0, menUpper);

  const womenUpper: Array<[string, number, number, number, number, number, number, number, number, number, number, number]> = [
    ['XS', 1, 78, 82, 62, 66, 86, 90, 35, 37, 54, 56],
    ['S', 2, 82, 87, 66, 71, 90, 95, 37, 38, 56, 58],
    ['M', 3, 87, 92, 71, 76, 95, 100, 38, 40, 58, 60],
    ['L', 4, 92, 98, 76, 82, 100, 106, 40, 41, 59, 61],
    ['XL', 5, 98, 104, 82, 89, 106, 112, 41, 43, 60, 62],
    ['XXL', 6, 104, 112, 89, 97, 112, 120, 43, 45, 61, 63],
  ];

  pushAlpha('fabindia', ['kurtas', 'tops', 'dresses'], 'women', 2.0, womenUpper);
  pushAlpha('w-for-woman', ['kurtas', 'tops', 'dresses'], 'women', 1.0, womenUpper);
  pushAlpha('biba', ['kurtas', 'tops', 'dresses'], 'women', 1.5, womenUpper);
  pushAlpha('roadster', ['tops', 'shirts', 't-shirts', 'dresses'], 'women', 0, womenUpper);
  pushAlpha('allen-solly', ['tops', 'shirts', 'dresses'], 'women', 0.5, womenUpper);
  pushAlpha('zara-india', ['tops', 'shirts', 't-shirts', 'dresses'], 'women', -2.0, womenUpper);
  pushAlpha('hm-india', ['tops', 'shirts', 't-shirts', 'dresses'], 'women', 1.0, womenUpper);
  pushAlpha('levis-india', ['tops', 'shirts', 't-shirts'], 'women', 0, womenUpper);
  pushAlpha('uniqlo-india', ['tops', 'shirts', 't-shirts', 'dresses'], 'women', -0.5, womenUpper);
  pushAlpha('bewakoof', ['tops', 't-shirts'], 'women', 2.0, womenUpper);

  // Lowerwear fallback (men + women)
  const pushLower = (
    brandSlug: string,
    catSlugs: string[],
    gender: Gender,
    offset: number,
    table: Array<[string, number, number, number, number, number, number, number]>
  ) => {
    const brandId = brandBySlug.get(brandSlug);
    if (!brandId) return;
    for (const cSlug of catSlugs) {
      const catId = catBySlug.get(cSlug);
      if (!catId) continue;
      for (const [label, ord, wa1, wa2, hi1, hi2, in1, in2] of table) {
        rows.push({
          id: `fallback-${idx++}`,
          brand_id: brandId,
          category_id: catId,
          gender,
          size_label: label,
          sort_order: ord,
          chest_min: null,
          chest_max: null,
          waist_min: wa1 + offset,
          waist_max: wa2 + offset,
          hips_min: hi1 + offset,
          hips_max: hi2 + offset,
          shoulder_min: null,
          shoulder_max: null,
          sleeve_min: null,
          sleeve_max: null,
          inseam_min: in1,
          inseam_max: in2,
          height_min: gender === 'women' ? 150 : 162,
          height_max: gender === 'women' ? 178 : 190,
        });
      }
    }
  };

  const menLower: Array<[string, number, number, number, number, number, number, number]> = [
    ['28', 1, 70, 74, 88, 92, 76, 80],
    ['30', 2, 75, 79, 92, 96, 77, 81],
    ['32', 3, 80, 84, 97, 101, 78, 82],
    ['34', 4, 85, 89, 102, 106, 79, 83],
    ['36', 5, 90, 95, 107, 112, 80, 84],
    ['38', 6, 96, 101, 112, 118, 80, 84],
  ];
  pushLower('roadster', ['jeans', 'trousers'], 'men', 0, menLower);
  pushLower('levis-india', ['jeans', 'trousers'], 'men', 0, menLower);
  pushLower('zara-india', ['jeans', 'trousers'], 'men', -1.5, menLower);
  pushLower('hm-india', ['jeans', 'trousers'], 'men', 0.5, menLower);
  pushLower('uniqlo-india', ['jeans', 'trousers'], 'men', -0.5, menLower);
  pushLower('peter-england', ['jeans', 'trousers'], 'men', 1.0, menLower);
  pushLower('allen-solly', ['trousers'], 'men', 0.5, menLower);

  const womenLower: Array<[string, number, number, number, number, number, number, number]> = [
    ['26', 1, 63, 67, 87, 91, 72, 76],
    ['28', 2, 68, 72, 92, 96, 73, 77],
    ['30', 3, 73, 77, 97, 101, 74, 78],
    ['32', 4, 78, 83, 102, 107, 75, 79],
    ['34', 5, 84, 89, 108, 113, 75, 79],
  ];
  pushLower('roadster', ['jeans', 'trousers'], 'women', 0, womenLower);
  pushLower('levis-india', ['jeans', 'trousers'], 'women', 0, womenLower);
  pushLower('zara-india', ['jeans', 'trousers'], 'women', -1.5, womenLower);
  pushLower('hm-india', ['jeans', 'trousers'], 'women', 1.0, womenLower);
  pushLower('w-for-woman', ['trousers'], 'women', 1.0, womenLower);

  // Kids fallback
  const kidsTable: Array<[string, number, number, number, number, number, number, number, number, number, number, number]> = [
    ['4-5Y', 1, 56, 60, 52, 55, 58, 62, 26, 28, 36, 40],
    ['6-7Y', 2, 61, 65, 55, 58, 63, 67, 29, 31, 41, 45],
    ['8-9Y', 3, 66, 70, 58, 62, 68, 73, 31, 33, 46, 50],
    ['10-11Y', 4, 71, 76, 62, 66, 74, 79, 34, 36, 50, 54],
    ['12-13Y', 5, 77, 83, 66, 71, 80, 86, 36, 39, 54, 58],
  ];
  pushAlpha('fabindia', ['kurtas', 'dresses', 'shirts'], 'kids', 1.0, kidsTable);
  pushAlpha('biba', ['kurtas', 'dresses', 'tops'], 'kids', 1.0, kidsTable);
  pushAlpha('hm-india', ['t-shirts', 'dresses', 'jeans'], 'kids', 0, kidsTable);
  pushAlpha('uniqlo-india', ['t-shirts', 'jeans', 'trousers'], 'kids', -0.5, kidsTable);

  return rows;
}

const FALLBACK_CHARTS = buildFallbackCharts();

export async function getCatalogData(options?: { includeInactive?: boolean }) {
  if (!isSupabaseServerConfigured()) {
    return {
      source: 'demo_fallback' as const,
      brands: FALLBACK_BRANDS,
      categories: FALLBACK_CATEGORIES,
      sizeCharts: FALLBACK_CHARTS,
    };
  }

  const supabase = await createClient();
  let brandsQuery = supabase.from('brands').select('*').order('name', { ascending: true });
  if (!options?.includeInactive) {
    brandsQuery = brandsQuery.eq('is_active', true);
  }

  const [brandsRes, categoriesRes] = await Promise.all([
    brandsQuery,
    supabase.from('categories').select('*').order('sort_order', { ascending: true }),
  ]);

  return {
    source: 'supabase' as const,
    brands: (brandsRes.data ?? []) as BrandFull[],
    categories: (categoriesRes.data ?? []) as CategoryInfo[],
    sizeCharts: [] as SizeChartRow[],
  };
}

export async function getSizeChartsForQuery(params: {
  categoryId: string;
  gender: Gender;
  brandId?: string;
}): Promise<SizeChartRow[]> {
  if (!isSupabaseServerConfigured()) {
    return FALLBACK_CHARTS.filter(
      (r) =>
        r.category_id === params.categoryId &&
        r.gender === params.gender &&
        (!params.brandId || r.brand_id === params.brandId)
    );
  }

  const supabase = await createClient();
  let query = supabase
    .from('size_charts')
    .select('*')
    .eq('category_id', params.categoryId)
    .eq('gender', params.gender)
    .order('sort_order', { ascending: true });

  if (params.brandId) {
    query = query.eq('brand_id', params.brandId);
  }

  const { data } = await query;
  return (data ?? []) as SizeChartRow[];
}

export async function getAllSizeCharts(): Promise<SizeChartRow[]> {
  if (!isSupabaseServerConfigured()) {
    return FALLBACK_CHARTS;
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from('size_charts')
    .select('*')
    .order('sort_order', { ascending: true });
  return (data ?? []) as SizeChartRow[];
}
