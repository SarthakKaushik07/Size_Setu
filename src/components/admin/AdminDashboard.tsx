'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Download,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { BrandFull, CategoryInfo } from '@/lib/data/catalog';
import type { Gender, SizeChartRow } from '@/lib/matching/engine';

interface OverviewStats {
  totalUsers: number;
  totalBrands: number;
  totalCategories: number;
  totalSizeChartRows: number;
  totalSearchEvents: number;
  topBrands: Array<{ brandId: string; name: string; count: number }>;
}

export function AdminDashboard() {
  const [tab, setTab] = useState<'overview' | 'brands' | 'categories' | 'charts' | 'csv'>('overview');
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [brands, setBrands] = useState<BrandFull[]>([]);
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [chartRows, setChartRows] = useState<SizeChartRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Brand form
  const [brandName, setBrandName] = useState('');
  const [brandSlug, setBrandSlug] = useState('');
  const [brandUrl, setBrandUrl] = useState('https://');
  const [brandOrigin, setBrandOrigin] = useState('India');
  const [brandDesc, setBrandDesc] = useState('');

  // Category form
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catWeights, setCatWeights] = useState(
    '{"chest":0.4,"shoulder":0.25,"waist":0.2,"sleeve":0.15}'
  );

  // Size chart filter & add form
  const [filterBrandId, setFilterBrandId] = useState('');
  const [filterCategoryId, setFilterCategoryId] = useState('');
  const [filterGender, setFilterGender] = useState<Gender>('men');
  const [newSizeLabel, setNewSizeLabel] = useState('M');
  const [newSortOrder, setNewSortOrder] = useState('3');
  const [chestMin, setChestMin] = useState('96');
  const [chestMax, setChestMax] = useState('102');
  const [waistMin, setWaistMin] = useState('81');
  const [waistMax, setWaistMax] = useState('87');
  const [hipsMin, setHipsMin] = useState('');
  const [hipsMax, setHipsMax] = useState('');
  const [shoulderMin, setShoulderMin] = useState('44');
  const [shoulderMax, setShoulderMax] = useState('46');

  // CSV
  const [csvText, setCsvText] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview');
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Failed to load admin overview.');
      } else {
        setStats(data.stats);
        setBrands(data.brands ?? []);
        setCategories(data.categories ?? []);
        if (data.brands?.length && !filterBrandId) setFilterBrandId(data.brands[0].id);
        if (data.categories?.length && !filterCategoryId) setFilterCategoryId(data.categories[0].id);
      }
    } catch {
      setError('Network error loading admin data.');
    } finally {
      setLoading(false);
    }
  }, [filterBrandId, filterCategoryId]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const loadCharts = useCallback(async () => {
    if (!filterBrandId || !filterCategoryId) return;
    const qs = new URLSearchParams({
      brandId: filterBrandId,
      categoryId: filterCategoryId,
      gender: filterGender,
    });
    const res = await fetch(`/api/admin/size-charts?${qs.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setChartRows(data.rows ?? []);
    }
  }, [filterBrandId, filterCategoryId, filterGender]);

  useEffect(() => {
    if (tab === 'charts') {
      loadCharts();
    }
  }, [tab, loadCharts]);

  async function handleCreateBrand(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const res = await fetch('/api/admin/brands', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: brandName,
        slug: brandSlug,
        official_chart_url: brandUrl,
        origin_country: brandOrigin,
        description: brandDesc,
        is_sample_data: true,
        is_active: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? 'Failed to add brand.');
    } else {
      setMessage(`Brand "${data.brand.name}" added.`);
      setBrandName('');
      setBrandSlug('');
      setBrandDesc('');
      await loadOverview();
    }
  }

  async function handleDeleteBrand(id: string) {
    setError(null);
    const res = await fetch(`/api/admin/brands?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const d = await res.json();
      setError(d.error ?? 'Failed to delete brand.');
    } else {
      setMessage('Brand deleted.');
      await loadOverview();
    }
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    let weightsObj: Record<string, number> = {};
    try {
      weightsObj = JSON.parse(catWeights);
    } catch {
      setError('Measurement weights must be valid JSON.');
      return;
    }

    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: catName,
        slug: catSlug,
        measurement_weights: weightsObj,
        sort_order: categories.length + 1,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? 'Failed to add category.');
    } else {
      setMessage(`Category "${data.category.name}" added.`);
      setCatName('');
      setCatSlug('');
      await loadOverview();
    }
  }

  async function handleDeleteCategory(id: string) {
    setError(null);
    const res = await fetch(`/api/admin/categories?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const d = await res.json();
      setError(d.error ?? 'Failed to delete category.');
    } else {
      setMessage('Category deleted.');
      await loadOverview();
    }
  }

  async function handleUpsertChartRow(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const res = await fetch('/api/admin/size-charts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brand_id: filterBrandId,
        category_id: filterCategoryId,
        gender: filterGender,
        size_label: newSizeLabel,
        sort_order: Number(newSortOrder) || 0,
        chest_min: chestMin,
        chest_max: chestMax,
        waist_min: waistMin,
        waist_max: waistMax,
        hips_min: hipsMin,
        hips_max: hipsMax,
        shoulder_min: shoulderMin,
        shoulder_max: shoulderMax,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? 'Failed to save size chart row.');
    } else {
      setMessage(`Saved size ${data.row.size_label}.`);
      await loadCharts();
      await loadOverview();
    }
  }

  async function handleDeleteChartRow(id: string) {
    setError(null);
    const res = await fetch(`/api/admin/size-charts?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setChartRows((prev) => prev.filter((r) => r.id !== id));
      setMessage('Size chart row deleted.');
    }
  }

  async function handleCsvImport(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const res = await fetch('/api/admin/csv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv: csvText }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? 'CSV import failed.');
    } else {
      const errNote =
        data.errors?.length > 0 ? ` (${data.errors.length} rows skipped due to errors)` : '';
      setMessage(`Imported ${data.importedCount} size chart rows${errNote}.`);
      await loadOverview();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Admin Role Verified
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-600">
            Manage brands, categories, size charts, CSV bulk imports, and usage stats.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['overview', 'Stats & Overview'],
              ['brands', 'Brands'],
              ['categories', 'Categories'],
              ['charts', 'Size Charts'],
              ['csv', 'CSV Import / Export'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                tab === id
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading && !stats ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading admin dashboard...
        </div>
      ) : (
        <>
          {tab === 'overview' && stats && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-semibold text-slate-500">Registered Users</div>
                  <div className="mt-1 text-3xl font-extrabold text-slate-900">
                    {stats.totalUsers}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-semibold text-slate-500">Brands</div>
                  <div className="mt-1 text-3xl font-extrabold text-slate-900">
                    {stats.totalBrands}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-semibold text-slate-500">Size Chart Rows</div>
                  <div className="mt-1 text-3xl font-extrabold text-slate-900">
                    {stats.totalSizeChartRows}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-semibold text-slate-500">Brand Matches Logged</div>
                  <div className="mt-1 text-3xl font-extrabold text-slate-900">
                    {stats.totalSearchEvents}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <BarChart3 className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                  Most-Searched Brands
                </h2>
                {stats.topBrands.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">
                    No search events recorded yet. Run matches on the Find My Size page to populate
                    analytics.
                  </p>
                ) : (
                  <div className="mt-4 space-y-2">
                    {stats.topBrands.map((b) => (
                      <div
                        key={b.brandId}
                        className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-sm"
                      >
                        <span className="font-semibold text-slate-800">{b.name}</span>
                        <span className="rounded-full bg-indigo-100 px-3 py-0.5 text-xs font-bold text-indigo-800">
                          {b.count} searches
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'brands' && (
            <div className="grid gap-6 lg:grid-cols-3">
              <form
                onSubmit={handleCreateBrand}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
              >
                <h2 className="text-base font-bold text-slate-900">Add Brand</h2>
                <input
                  required
                  value={brandName}
                  onChange={(e) => {
                    setBrandName(e.target.value);
                    setBrandSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/(^-|-$)/g, '')
                    );
                  }}
                  placeholder="Brand Name (e.g., Snitch)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  value={brandSlug}
                  onChange={(e) => setBrandSlug(e.target.value)}
                  placeholder="Slug (e.g., snitch)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  value={brandUrl}
                  onChange={(e) => setBrandUrl(e.target.value)}
                  placeholder="Official size chart URL"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  value={brandOrigin}
                  onChange={(e) => setBrandOrigin(e.target.value)}
                  placeholder="Country (e.g., India)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <textarea
                  value={brandDesc}
                  onChange={(e) => setBrandDesc(e.target.value)}
                  placeholder="Short description"
                  rows={2}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Save Brand
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
                <h2 className="mb-3 text-base font-bold text-slate-900">
                  Existing Brands ({brands.length})
                </h2>
                <div className="divide-y divide-slate-100">
                  {brands.map((b) => (
                    <div key={b.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div>
                        <div className="font-semibold text-slate-900">
                          {b.name}{' '}
                          <span className="text-xs font-normal text-slate-500">({b.slug})</span>
                        </div>
                        <div className="text-xs text-slate-500">{b.official_chart_url}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteBrand(b.id)}
                        aria-label={`Delete ${b.name}`}
                        className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'categories' && (
            <div className="grid gap-6 lg:grid-cols-3">
              <form
                onSubmit={handleCreateCategory}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
              >
                <h2 className="text-base font-bold text-slate-900">Add Category</h2>
                <input
                  required
                  value={catName}
                  onChange={(e) => {
                    setCatName(e.target.value);
                    setCatSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/(^-|-$)/g, '')
                    );
                  }}
                  placeholder="Category Name (e.g., Jackets)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  value={catSlug}
                  onChange={(e) => setCatSlug(e.target.value)}
                  placeholder="Slug (e.g., jackets)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <textarea
                  value={catWeights}
                  onChange={(e) => setCatWeights(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Save Category
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
                <h2 className="mb-3 text-base font-bold text-slate-900">Categories</h2>
                <div className="divide-y divide-slate-100">
                  {categories.map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div>
                        <div className="font-semibold text-slate-900">
                          {c.name}{' '}
                          <span className="text-xs font-normal text-slate-500">({c.slug})</span>
                        </div>
                        <div className="font-mono text-xs text-slate-500">
                          {JSON.stringify(c.measurement_weights)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(c.id)}
                        aria-label={`Delete ${c.name}`}
                        className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'charts' && (
            <div className="space-y-4">
              <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
                <select
                  aria-label="Filter by brand"
                  value={filterBrandId}
                  onChange={(e) => setFilterBrandId(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter by category"
                  value={filterCategoryId}
                  onChange={(e) => setFilterCategoryId(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter by gender"
                  value={filterGender}
                  onChange={(e) => setFilterGender(e.target.value as Gender)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm capitalize"
                >
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                  <option value="kids">Kids</option>
                </select>
              </div>

              <form
                onSubmit={handleUpsertChartRow}
                className="grid gap-2 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-6"
              >
                <input
                  required
                  value={newSizeLabel}
                  onChange={(e) => setNewSizeLabel(e.target.value)}
                  placeholder="Size (e.g., M)"
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  value={newSortOrder}
                  onChange={(e) => setNewSortOrder(e.target.value)}
                  placeholder="Order"
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
                <input
                  value={chestMin}
                  onChange={(e) => setChestMin(e.target.value)}
                  placeholder="Chest min"
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
                <input
                  value={chestMax}
                  onChange={(e) => setChestMax(e.target.value)}
                  placeholder="Chest max"
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
                <input
                  value={waistMin}
                  onChange={(e) => setWaistMin(e.target.value)}
                  placeholder="Waist min"
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
                <input
                  value={waistMax}
                  onChange={(e) => setWaistMax(e.target.value)}
                  placeholder="Waist max"
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
                <input
                  value={hipsMin}
                  onChange={(e) => setHipsMin(e.target.value)}
                  placeholder="Hips min"
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
                <input
                  value={hipsMax}
                  onChange={(e) => setHipsMax(e.target.value)}
                  placeholder="Hips max"
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
                <input
                  value={shoulderMin}
                  onChange={(e) => setShoulderMin(e.target.value)}
                  placeholder="Shoulder min"
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
                <input
                  value={shoulderMax}
                  onChange={(e) => setShoulderMax(e.target.value)}
                  placeholder="Shoulder max"
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 sm:col-span-2"
                >
                  Add / Update Size Row
                </button>
              </form>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 font-bold text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5">Size</th>
                      <th className="px-3 py-2.5">Chest (cm)</th>
                      <th className="px-3 py-2.5">Waist (cm)</th>
                      <th className="px-3 py-2.5">Hips (cm)</th>
                      <th className="px-3 py-2.5">Shoulder (cm)</th>
                      <th className="px-3 py-2.5">Inseam (cm)</th>
                      <th className="px-3 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {chartRows.map((row) => (
                      <tr key={row.id}>
                        <td className="px-3 py-2 font-bold text-slate-900">{row.size_label}</td>
                        <td className="px-3 py-2">
                          {row.chest_min ?? '—'}–{row.chest_max ?? '—'}
                        </td>
                        <td className="px-3 py-2">
                          {row.waist_min ?? '—'}–{row.waist_max ?? '—'}
                        </td>
                        <td className="px-3 py-2">
                          {row.hips_min ?? '—'}–{row.hips_max ?? '—'}
                        </td>
                        <td className="px-3 py-2">
                          {row.shoulder_min ?? '—'}–{row.shoulder_max ?? '—'}
                        </td>
                        <td className="px-3 py-2">
                          {row.inseam_min ?? '—'}–{row.inseam_max ?? '—'}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteChartRow(row.id)}
                            className="text-rose-600 hover:underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {chartRows.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                          No size chart rows for this brand/category/gender yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'csv' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-base font-bold text-slate-900">Export All Size Charts</h2>
                <p className="mt-1 text-xs text-slate-600">
                  Download all brand size charts in cm as a CSV file for editing in Excel or Google
                  Sheets.
                </p>
                <a
                  href="/api/admin/csv"
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download sizesetu-size-charts.csv
                </a>
              </div>

              <form
                onSubmit={handleCsvImport}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6"
              >
                <h2 className="text-base font-bold text-slate-900">Import Size Charts CSV</h2>
                <p className="text-xs text-slate-600">
                  Required columns: <code>brand_slug,category_slug,gender,size_label</code>
                </p>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) setCsvText(await file.text());
                  }}
                  className="block w-full text-xs text-slate-600"
                />
                <textarea
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  rows={6}
                  placeholder="Paste CSV contents here..."
                  className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Validate &amp; Import CSV
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </div>
  );
}
