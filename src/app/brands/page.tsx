import Link from 'next/link';
import { ExternalLink, ShieldAlert } from 'lucide-react';
import { getAllSizeCharts, getCatalogData } from '@/lib/data/catalog';

export const dynamic = 'force-dynamic';

export default async function BrandsPage() {
  const [{ brands, categories }, sizeCharts] = await Promise.all([
    getCatalogData(),
    getAllSizeCharts(),
  ]);

  const categoryById = new Map(categories.map((c) => [c.id, c]));

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-extrabold text-slate-900">Brand Size Charts</h1>
        <p className="mt-2 text-sm text-slate-600">
          Browse sample size charts (in centimeters) for popular apparel brands available in India.
        </p>
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 sm:text-sm">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>
            <strong>Sample Data Notice:</strong> All charts below are sample data for
            demonstration and comparison. Always click “Official Chart” to verify on the brand’s
            official website before buying.
          </span>
        </div>
      </div>

      <div className="space-y-6">
        {brands.map((brand) => {
          const brandRows = sizeCharts.filter((r) => r.brand_id === brand.id);
          // Group by category + gender for concise preview
          const groups = new Map<string, typeof brandRows>();
          for (const row of brandRows) {
            const key = `${row.category_id}::${row.gender}`;
            const arr = groups.get(key) ?? [];
            arr.push(row);
            groups.set(key, arr);
          }

          return (
            <section
              key={brand.id}
              id={brand.slug}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-slate-900">{brand.name}</h2>
                    {brand.is_sample_data && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        Sample data
                      </span>
                    )}
                    {brand.origin_country && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        {brand.origin_country}
                      </span>
                    )}
                  </div>
                  {brand.description && (
                    <p className="mt-1 text-sm text-slate-600">{brand.description}</p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href="/results"
                    className="rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    Match My Size
                  </Link>
                  <a
                    href={brand.official_chart_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Official Chart
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {groups.size === 0 ? (
                <p className="mt-4 text-xs text-slate-500">No sample charts seeded yet.</p>
              ) : (
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {Array.from(groups.entries())
                    .slice(0, 4)
                    .map(([key, rows]) => {
                      const [catId, gender] = key.split('::');
                      const cat = categoryById.get(catId);
                      const sorted = [...rows].sort((a, b) => a.sort_order - b.sort_order);

                      return (
                        <div key={key} className="overflow-x-auto rounded-xl border border-slate-200">
                          <div className="bg-slate-50 px-3 py-2 text-xs font-bold capitalize text-slate-700">
                            {gender} · {cat?.name ?? 'Category'} (cm)
                          </div>
                          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                            <thead>
                              <tr className="bg-white text-slate-500">
                                <th className="px-2.5 py-1.5">Size</th>
                                <th className="px-2.5 py-1.5">Chest</th>
                                <th className="px-2.5 py-1.5">Waist</th>
                                <th className="px-2.5 py-1.5">Hips</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {sorted.map((r) => (
                                <tr key={r.id}>
                                  <td className="px-2.5 py-1.5 font-bold text-slate-900">
                                    {r.size_label}
                                  </td>
                                  <td className="px-2.5 py-1.5 text-slate-600">
                                    {r.chest_min !== null ? `${r.chest_min}–${r.chest_max}` : '—'}
                                  </td>
                                  <td className="px-2.5 py-1.5 text-slate-600">
                                    {r.waist_min !== null ? `${r.waist_min}–${r.waist_max}` : '—'}
                                  </td>
                                  <td className="px-2.5 py-1.5 text-slate-600">
                                    {r.hips_min !== null ? `${r.hips_min}–${r.hips_max}` : '—'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
