'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Table2 } from 'lucide-react';
import type { BrandMatchResult, FitPreference, Gender } from '@/lib/matching/engine';
import type { CategoryInfo } from '@/lib/data/catalog';
import type { SavedProfileRecord } from './ResultsExplorer';
import { DEFAULT_GUEST_PROFILE, loadGuestProfile } from '@/components/measure/GuestStorage';

interface CompareMatrixProps {
  categories: CategoryInfo[];
  savedProfiles: SavedProfileRecord[];
}

export function CompareMatrix({ categories, savedProfiles }: CompareMatrixProps) {
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    savedProfiles.find((p) => p.is_default)?.id ?? savedProfiles[0]?.id ?? 'guest'
  );
  const [gender, setGender] = useState<Gender>('men');
  const [fitPreference, setFitPreference] = useState<FitPreference>('regular');
  const [categorySlug, setCategorySlug] = useState<string>(categories[1]?.slug ?? categories[0]?.slug ?? 'shirts');
  const [measurements, setMeasurements] = useState(DEFAULT_GUEST_PROFILE.measurements);
  const [hydrated, setHydrated] = useState(false);

  const [results, setResults] = useState<BrandMatchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedProfileId !== 'guest') {
      const prof = savedProfiles.find((p) => p.id === selectedProfileId);
      if (prof) {
        setGender(prof.gender);
        setFitPreference(prof.fit_preference);
        setMeasurements({
          height_cm: Number(prof.height_cm),
          weight_kg: prof.weight_kg ? Number(prof.weight_kg) : null,
          chest_cm: Number(prof.chest_cm),
          waist_cm: Number(prof.waist_cm),
          hips_cm: Number(prof.hips_cm),
          shoulder_cm: Number(prof.shoulder_cm),
          sleeve_cm: Number(prof.sleeve_cm),
          inseam_cm: Number(prof.inseam_cm),
        });
      }
    } else {
      const guest = loadGuestProfile();
      setGender(guest.gender);
      setFitPreference(guest.fitPreference);
      setMeasurements(guest.measurements);
    }
    setHydrated(true);
  }, [selectedProfileId, savedProfiles]);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    async function fetchMatrix() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gender,
            categorySlug,
            fitPreference,
            measurements,
          }),
        });
        const data = await res.json();
        if (!cancelled) {
          if (!res.ok) {
            setError(data.error ?? 'Failed to load comparison table.');
            setResults([]);
          } else {
            setResults(data.results ?? []);
          }
        }
      } catch {
        if (!cancelled) setError('Network error while loading comparison table.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchMatrix();
    return () => {
      cancelled = true;
    };
  }, [hydrated, gender, categorySlug, fitPreference, measurements]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              <Table2 className="h-7 w-7 text-indigo-600" aria-hidden="true" />
              Compare Size Across Every Brand
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Pick a clothing category to compare your recommended size side by side.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {savedProfiles.length > 0 && (
              <select
                aria-label="Profile to compare"
                value={selectedProfileId}
                onChange={(e) => setSelectedProfileId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800"
              >
                {savedProfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.profile_name}
                  </option>
                ))}
                <option value="guest">Guest Measurements</option>
              </select>
            )}
            <Link
              href="/results"
              className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Edit Measurements
            </Link>
          </div>
        </div>

        <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
          <div>
            <label htmlFor="compare-category" className="block text-xs font-semibold text-slate-500">
              Category
            </label>
            <select
              id="compare-category"
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="compare-gender" className="block text-xs font-semibold text-slate-500">
              Gender / Group
            </label>
            <select
              id="compare-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value as Gender)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold capitalize text-slate-900"
            >
              <option value="men">Men</option>
              <option value="women">Women</option>
              <option value="kids">Kids</option>
            </select>
          </div>

          <div>
            <label htmlFor="compare-fit" className="block text-xs font-semibold text-slate-500">
              Fit Preference
            </label>
            <select
              id="compare-fit"
              value={fitPreference}
              onChange={(e) => setFitPreference(e.target.value as FitPreference)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold capitalize text-slate-900"
            >
              <option value="slim">Slim Fit</option>
              <option value="regular">Regular Fit</option>
              <option value="relaxed">Relaxed Fit</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-4 py-3.5">Brand</th>
                <th className="px-4 py-3.5">Your Size</th>
                <th className="px-4 py-3.5">Confidence</th>
                <th className="px-4 py-3.5">Alternate (If Between)</th>
                <th className="px-4 py-3.5">Fit Summary</th>
                <th className="px-4 py-3.5 text-right">Official Chart</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Calculating side-by-side sizes...
                  </td>
                </tr>
              ) : results.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No brands have size charts for this category and gender combination.
                  </td>
                </tr>
              ) : (
                results.map((r) => (
                  <tr key={r.brandId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-semibold text-slate-900">
                      <div>{r.brandName}</div>
                      <span className="text-[11px] font-normal text-amber-700">Sample data</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex min-w-[2.5rem] justify-center rounded-lg bg-indigo-600 px-2.5 py-1 text-sm font-bold text-white">
                        {r.bestSize}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-800">
                      {r.confidence}%
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {r.betweenSizes && r.alternateSize ? (
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-800">
                          {r.alternateSize} ({r.alternateConfidence}%)
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="max-w-xs px-4 py-3.5 text-xs text-slate-600">
                      {r.reason}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <a
                        href={r.officialChartUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        Verify
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
