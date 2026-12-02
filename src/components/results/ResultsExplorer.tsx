'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { SlidersHorizontal, Sparkles, UserPlus } from 'lucide-react';
import type {
  BodyMeasurementsCm,
  BrandMatchResult,
  FitPreference,
  Gender,
} from '@/lib/matching/engine';
import type { CategoryInfo } from '@/lib/data/catalog';
import type { UnitSystem } from '@/lib/validation/schemas';
import {
  DEFAULT_GUEST_PROFILE,
  loadGuestProfile,
  saveGuestProfile,
} from '@/components/measure/GuestStorage';
import { MeasurementForm, type MeasurementFormValues } from '@/components/measure/MeasurementForm';
import { BrandMatchCard } from './BrandMatchCard';

export interface SavedProfileRecord {
  id: string;
  profile_name: string;
  gender: Gender;
  fit_preference: FitPreference;
  height_cm: number;
  weight_kg: number | null;
  chest_cm: number;
  waist_cm: number;
  hips_cm: number;
  shoulder_cm: number;
  sleeve_cm: number;
  inseam_cm: number;
  is_default: boolean;
}

interface ResultsExplorerProps {
  categories: CategoryInfo[];
  savedProfiles: SavedProfileRecord[];
  isLoggedIn: boolean;
  initialProfileId?: string;
}

export function ResultsExplorer({
  categories,
  savedProfiles,
  isLoggedIn,
  initialProfileId,
}: ResultsExplorerProps) {
  const [selectedProfileId, setSelectedProfileId] = useState<string>(() => {
    if (initialProfileId && savedProfiles.some((p) => p.id === initialProfileId)) {
      return initialProfileId;
    }
    const def = savedProfiles.find((p) => p.is_default) ?? savedProfiles[0];
    return def ? def.id : 'guest';
  });

  const [guestState, setGuestState] = useState(DEFAULT_GUEST_PROFILE);
  const [unit, setUnit] = useState<UnitSystem>('cm');
  const [gender, setGender] = useState<Gender>('men');
  const [fitPreference, setFitPreference] = useState<FitPreference>('regular');
  const [categorySlug, setCategorySlug] = useState<string>(categories[1]?.slug ?? categories[0]?.slug ?? 'shirts');
  const [showEditor, setShowEditor] = useState<boolean>(savedProfiles.length === 0);

  const [results, setResults] = useState<BrandMatchResult[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState<boolean>(false);

  // Hydrate initial profile or guest localStorage
  useEffect(() => {
    if (selectedProfileId !== 'guest') {
      const prof = savedProfiles.find((p) => p.id === selectedProfileId);
      if (prof) {
        setGender(prof.gender);
        setFitPreference(prof.fit_preference);
        setGuestState({
          gender: prof.gender,
          fitPreference: prof.fit_preference,
          unit: 'cm',
          measurements: {
            height_cm: Number(prof.height_cm),
            weight_kg: prof.weight_kg ? Number(prof.weight_kg) : null,
            chest_cm: Number(prof.chest_cm),
            waist_cm: Number(prof.waist_cm),
            hips_cm: Number(prof.hips_cm),
            shoulder_cm: Number(prof.shoulder_cm),
            sleeve_cm: Number(prof.sleeve_cm),
            inseam_cm: Number(prof.inseam_cm),
          },
        });
      }
    } else {
      const loaded = loadGuestProfile();
      setGuestState(loaded);
      setGender(loaded.gender);
      setFitPreference(loaded.fitPreference);
      setUnit(loaded.unit);
    }
    setHydrated(true);
  }, [selectedProfileId, savedProfiles]);

  const runMatch = useCallback(
    async (params: {
      g: Gender;
      cat: string;
      fit: FitPreference;
      measurements: BodyMeasurementsCm;
    }) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gender: params.g,
            categorySlug: params.cat,
            fitPreference: params.fit,
            measurements: params.measurements,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? 'Unable to compute size matches.');
          setResults([]);
        } else {
          setResults(data.results ?? []);
        }
      } catch {
        setError('Network error while fetching size matches.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!hydrated) return;
    runMatch({
      g: gender,
      cat: categorySlug,
      fit: fitPreference,
      measurements: guestState.measurements,
    });
  }, [hydrated, gender, categorySlug, fitPreference, guestState.measurements, runMatch]);

  function handleGuestFormSubmit(values: MeasurementFormValues, chosenUnit: UnitSystem) {
    const nextState = {
      gender: values.gender,
      fitPreference: values.fit_preference,
      unit: chosenUnit,
      measurements: values.measurements,
    };
    setGuestState(nextState);
    setGender(values.gender);
    setFitPreference(values.fit_preference);
    setUnit(chosenUnit);
    saveGuestProfile(nextState);
    setShowEditor(false);
  }

  return (
    <div className="space-y-6">
      {/* Profile & Guest Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Size Across Brands
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Select a category and compare your matched size across popular brands in India.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {savedProfiles.length > 0 && (
              <select
                aria-label="Select measurement profile"
                value={selectedProfileId}
                onChange={(e) => {
                  setSelectedProfileId(e.target.value);
                  if (e.target.value !== 'guest') setShowEditor(false);
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800"
              >
                {savedProfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.profile_name} ({p.gender}, {p.fit_preference})
                  </option>
                ))}
                <option value="guest">Quick Guest Measurements</option>
              </select>
            )}

            <button
              type="button"
              onClick={() => setShowEditor((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              <SlidersHorizontal className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              {showEditor ? 'Hide Measurements' : 'Edit Measurements'}
            </button>
          </div>
        </div>

        {/* Guest prompt (only to save profile, never blocks matching) */}
        {!isLoggedIn && (
          <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 sm:flex-row sm:items-center">
            <p className="text-xs text-indigo-950 sm:text-sm">
              <strong>Guest Mode Active:</strong> Match sizes freely without an account. Sign in
              only if you want to save profiles (Self, Brother, Mom) across devices.
            </p>
            <Link
              href="/login?next=/profile"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Sign In to Save Profile
            </Link>
          </div>
        )}

        {/* Inline Measurement Editor */}
        {showEditor && (
          <div className="mt-6 border-t border-slate-200 pt-6">
            <MeasurementForm
              mode="guest"
              initialUnit={unit}
              initialValues={{
                gender,
                fit_preference: fitPreference,
                measurements: guestState.measurements,
              }}
              submitLabel="Update & Match Sizes"
              onSubmit={handleGuestFormSubmit}
            />
          </div>
        )}
      </div>

      {/* Filters: Gender + Category + Fit */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              For:
            </span>
            {(['men', 'women', 'kids'] as Gender[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  gender === g
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Fit:
            </span>
            {(['slim', 'regular', 'relaxed'] as FitPreference[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFitPreference(f)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  fitPreference === f
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategorySlug(cat.slug)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                categorySlug === cat.slug
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Results Grid */}
      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="h-5 w-32 rounded bg-slate-200" />
              <div className="mt-4 h-3 w-full rounded bg-slate-100" />
              <div className="mt-6 h-12 w-full rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h2 className="mt-2 text-lg font-bold text-slate-900">
            No size charts available for this combination yet
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Try switching the category (e.g., Shirts, T-Shirts, Kurtas, or Jeans) or gender.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((res) => (
            <BrandMatchCard key={res.brandId} result={res} unit={unit} />
          ))}
        </div>
      )}
    </div>
  );
}
