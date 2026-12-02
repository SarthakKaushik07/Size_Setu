'use client';

import React, { useState } from 'react';
import { HelpCircle, Ruler } from 'lucide-react';
import {
  cmToInches,
  inchesToCm,
  MeasurementProfileSchema,
  MeasurementsCmSchema,
  type UnitSystem,
} from '@/lib/validation/schemas';
import type { BodyMeasurementsCm, FitPreference, Gender } from '@/lib/matching/engine';
import {
  MEASURE_GUIDES,
  MeasureDiagramSVG,
  type GuideFieldKey,
} from './MeasureDiagramSVG';

export interface MeasurementFormValues {
  profile_name?: string;
  gender: Gender;
  fit_preference: FitPreference;
  is_default?: boolean;
  measurements: BodyMeasurementsCm;
}

interface MeasurementFormProps {
  initialValues: MeasurementFormValues;
  initialUnit?: UnitSystem;
  mode: 'guest' | 'profile';
  submitLabel: string;
  onSubmit: (values: MeasurementFormValues, unit: UnitSystem) => Promise<void> | void;
  onCancel?: () => void;
  loading?: boolean;
}

type NumericFieldKey =
  | 'height_cm'
  | 'weight_kg'
  | 'chest_cm'
  | 'waist_cm'
  | 'hips_cm'
  | 'shoulder_cm'
  | 'sleeve_cm'
  | 'inseam_cm';

const FIELD_META: Array<{
  key: NumericFieldKey;
  guideKey: GuideFieldKey;
  label: string;
  isLength: boolean;
  required: boolean;
  placeholderCm: string;
}> = [
  { key: 'height_cm', guideKey: 'height', label: 'Height', isLength: true, required: true, placeholderCm: '175' },
  { key: 'weight_kg', guideKey: 'weight', label: 'Weight (optional, kg)', isLength: false, required: false, placeholderCm: '72' },
  { key: 'chest_cm', guideKey: 'chest', label: 'Chest / Bust', isLength: true, required: true, placeholderCm: '99' },
  { key: 'waist_cm', guideKey: 'waist', label: 'Waist', isLength: true, required: true, placeholderCm: '84' },
  { key: 'hips_cm', guideKey: 'hips', label: 'Hips', isLength: true, required: true, placeholderCm: '98' },
  { key: 'shoulder_cm', guideKey: 'shoulder', label: 'Shoulder Width', isLength: true, required: true, placeholderCm: '45' },
  { key: 'sleeve_cm', guideKey: 'sleeve', label: 'Sleeve Length', isLength: true, required: true, placeholderCm: '63' },
  { key: 'inseam_cm', guideKey: 'inseam', label: 'Inseam', isLength: true, required: true, placeholderCm: '79' },
];

function toDisplayString(valCm: number | null | undefined, unit: UnitSystem, isLength: boolean): string {
  if (valCm === null || valCm === undefined || Number.isNaN(valCm)) return '';
  if (!isLength || unit === 'cm') return String(Math.round(valCm * 10) / 10);
  return String(cmToInches(valCm));
}

export function MeasurementForm({
  initialValues,
  initialUnit = 'cm',
  mode,
  submitLabel,
  onSubmit,
  onCancel,
  loading = false,
}: MeasurementFormProps) {
  const [unit, setUnit] = useState<UnitSystem>(initialUnit);
  const [profileName, setProfileName] = useState(initialValues.profile_name ?? 'Self');
  const [gender, setGender] = useState<Gender>(initialValues.gender);
  const [fitPreference, setFitPreference] = useState<FitPreference>(initialValues.fit_preference);
  const [isDefault, setIsDefault] = useState(Boolean(initialValues.is_default));

  const [inputs, setInputs] = useState<Record<NumericFieldKey, string>>(() => ({
    height_cm: toDisplayString(initialValues.measurements.height_cm, initialUnit, true),
    weight_kg: toDisplayString(initialValues.measurements.weight_kg, initialUnit, false),
    chest_cm: toDisplayString(initialValues.measurements.chest_cm, initialUnit, true),
    waist_cm: toDisplayString(initialValues.measurements.waist_cm, initialUnit, true),
    hips_cm: toDisplayString(initialValues.measurements.hips_cm, initialUnit, true),
    shoulder_cm: toDisplayString(initialValues.measurements.shoulder_cm, initialUnit, true),
    sleeve_cm: toDisplayString(initialValues.measurements.sleeve_cm, initialUnit, true),
    inseam_cm: toDisplayString(initialValues.measurements.inseam_cm, initialUnit, true),
  }));

  const [activeGuide, setActiveGuide] = useState<GuideFieldKey | null>('chest');
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleUnitSwitch(nextUnit: UnitSystem) {
    if (nextUnit === unit) return;
    const updated = { ...inputs };
    for (const meta of FIELD_META) {
      if (!meta.isLength) continue;
      const num = Number(updated[meta.key]);
      if (!updated[meta.key] || Number.isNaN(num)) continue;
      const cm = unit === 'in' ? inchesToCm(num) : num;
      updated[meta.key] = nextUnit === 'in' ? String(cmToInches(cm)) : String(Math.round(cm * 10) / 10);
    }
    setInputs(updated);
    setUnit(nextUnit);
  }

  function applyPreset(presetGender: Gender) {
    setGender(presetGender);
    if (mode === 'guest') {
      const presetCm: Record<Gender, BodyMeasurementsCm> = {
        men: { height_cm: 175, weight_kg: 72, chest_cm: 99, waist_cm: 84, hips_cm: 98, shoulder_cm: 45, sleeve_cm: 63, inseam_cm: 79 },
        women: { height_cm: 162, weight_kg: 58, chest_cm: 89, waist_cm: 73, hips_cm: 97, shoulder_cm: 39, sleeve_cm: 58, inseam_cm: 74 },
        kids: { height_cm: 132, weight_kg: 29, chest_cm: 68, waist_cm: 60, hips_cm: 70, shoulder_cm: 32, sleeve_cm: 48, inseam_cm: 58 },
      };
      const p = presetCm[presetGender];
      setInputs({
        height_cm: toDisplayString(p.height_cm, unit, true),
        weight_kg: toDisplayString(p.weight_kg, unit, false),
        chest_cm: toDisplayString(p.chest_cm, unit, true),
        waist_cm: toDisplayString(p.waist_cm, unit, true),
        hips_cm: toDisplayString(p.hips_cm, unit, true),
        shoulder_cm: toDisplayString(p.shoulder_cm, unit, true),
        sleeve_cm: toDisplayString(p.sleeve_cm, unit, true),
        inseam_cm: toDisplayString(p.inseam_cm, unit, true),
      });
    }
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});

    const convertToCm = (raw: string, isLength: boolean) => {
      if (raw.trim() === '') return undefined;
      const num = Number(raw);
      if (Number.isNaN(num)) return raw;
      if (!isLength || unit === 'cm') return num;
      return inchesToCm(num);
    };

    const payloadMeasurements = {
      height_cm: convertToCm(inputs.height_cm, true),
      weight_kg: inputs.weight_kg.trim() === '' ? null : Number(inputs.weight_kg),
      chest_cm: convertToCm(inputs.chest_cm, true),
      waist_cm: convertToCm(inputs.waist_cm, true),
      hips_cm: convertToCm(inputs.hips_cm, true),
      shoulder_cm: convertToCm(inputs.shoulder_cm, true),
      sleeve_cm: convertToCm(inputs.sleeve_cm, true),
      inseam_cm: convertToCm(inputs.inseam_cm, true),
    };

    if (mode === 'profile') {
      const parsed = MeasurementProfileSchema.safeParse({
        profile_name: profileName,
        gender,
        fit_preference: fitPreference,
        is_default: isDefault,
        ...payloadMeasurements,
      });
      if (!parsed.success) {
        const nextErrors: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? 'form');
          nextErrors[key] = issue.message;
        }
        setErrors(nextErrors);
        return;
      }
      await onSubmit(
        {
          profile_name: parsed.data.profile_name,
          gender: parsed.data.gender,
          fit_preference: parsed.data.fit_preference,
          is_default: parsed.data.is_default,
          measurements: {
            height_cm: parsed.data.height_cm,
            weight_kg: parsed.data.weight_kg,
            chest_cm: parsed.data.chest_cm,
            waist_cm: parsed.data.waist_cm,
            hips_cm: parsed.data.hips_cm,
            shoulder_cm: parsed.data.shoulder_cm,
            sleeve_cm: parsed.data.sleeve_cm,
            inseam_cm: parsed.data.inseam_cm,
          },
        },
        unit
      );
      return;
    }

    const parsed = MeasurementsCmSchema.safeParse(payloadMeasurements);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    await onSubmit(
      {
        gender,
        fit_preference: fitPreference,
        measurements: parsed.data,
      },
      unit
    );
  }

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6" noValidate>
      {/* Top Bar: Unit Toggle + Profile Name */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Ruler className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          <span className="text-sm font-semibold text-slate-800">Measurement Units:</span>
          <div
            role="group"
            aria-label="Measurement unit toggle"
            className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5"
          >
            <button
              type="button"
              onClick={() => handleUnitSwitch('cm')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                unit === 'cm'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              cm
            </button>
            <button
              type="button"
              onClick={() => handleUnitSwitch('in')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                unit === 'in'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              inches
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-600">Category Group:</span>
          {(['men', 'women', 'kids'] as Gender[]).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => applyPreset(g)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize transition ${
                gender === g
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {mode === 'profile' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile_name" className="block text-sm font-semibold text-slate-800">
              Profile Name
            </label>
            <input
              id="profile_name"
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              placeholder="e.g., Self, Brother, Mom"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500"
            />
            {errors.profile_name && (
              <p className="mt-1 text-xs text-rose-600">{errors.profile_name}</p>
            )}
          </div>

          <div className="flex items-end pb-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              <span>Set as default profile</span>
            </label>
          </div>
        </div>
      )}

      {/* Fit Preference */}
      <div>
        <span className="block text-sm font-semibold text-slate-800">Fit Preference</span>
        <p className="text-xs text-slate-500">
          Used when your measurements fall between two sizes.
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {(
            [
              { id: 'slim', title: 'Slim Fit', desc: 'Closer cut (prefers smaller)' },
              { id: 'regular', title: 'Regular Fit', desc: 'Balanced everyday fit' },
              { id: 'relaxed', title: 'Relaxed Fit', desc: 'Roomy comfort (prefers larger)' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFitPreference(f.id)}
              className={`rounded-xl border p-3 text-left transition ${
                fitPreference === f.id
                  ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="text-sm font-semibold text-slate-900">{f.title}</div>
              <div className="mt-0.5 text-xs text-slate-500">{f.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Measurement Inputs + Live Inline Guide */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          {FIELD_META.map((field) => {
            const unitLabel = field.isLength ? unit : 'kg';
            const rawVal = inputs[field.key];
            const numericVal = Number(rawVal);
            const helperConversion =
              field.isLength && rawVal && !Number.isNaN(numericVal)
                ? unit === 'cm'
                  ? `≈ ${cmToInches(numericVal)} in`
                  : `≈ ${inchesToCm(numericVal)} cm`
                : null;

            return (
              <div key={field.key} className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={field.key}
                    className="text-sm font-semibold text-slate-800"
                  >
                    {field.label}
                    {field.required && <span className="text-rose-500"> *</span>}
                  </label>
                  <button
                    type="button"
                    onClick={() => setActiveGuide(field.guideKey)}
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
                    aria-label={`How to measure ${field.label}`}
                  >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Guide
                  </button>
                </div>

                <div className="mt-1.5 flex items-center rounded-lg border border-slate-300 bg-slate-50 focus-within:border-indigo-500 focus-within:bg-white">
                  <input
                    id={field.key}
                    type="number"
                    step="0.1"
                    value={rawVal}
                    onFocus={() => setActiveGuide(field.guideKey)}
                    onChange={(e) =>
                      setInputs((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    placeholder={field.placeholderCm}
                    className="w-full bg-transparent px-3 py-2 text-sm text-slate-900 focus:outline-none"
                  />
                  <span className="pr-3 text-xs font-semibold text-slate-500">{unitLabel}</span>
                </div>

                <div className="mt-1 flex items-center justify-between text-xs">
                  <span className="text-rose-600">{errors[field.key] ?? ''}</span>
                  {helperConversion && (
                    <span className="text-slate-500">{helperConversion}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Inline Diagram Card */}
        <aside className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
          {activeGuide ? (
            <div className="flex flex-col items-center text-center sm:flex-row sm:text-left lg:flex-col lg:text-center">
              <MeasureDiagramSVG field={activeGuide} className="h-44 w-32 shrink-0" />
              <div className="mt-3 sm:ml-4 sm:mt-0 lg:ml-0 lg:mt-3">
                <h3 className="text-sm font-bold text-slate-900">
                  How to measure: {MEASURE_GUIDES[activeGuide].title}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {MEASURE_GUIDES[activeGuide].shortTip}
                </p>
                <ul className="mt-2 space-y-1 text-left text-xs text-slate-700">
                  {MEASURE_GUIDES[activeGuide].steps.map((s, idx) => (
                    <li key={idx} className="flex gap-1.5">
                      <span className="font-bold text-indigo-600">{idx + 1}.</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}
        </aside>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
