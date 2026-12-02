'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Ruler } from 'lucide-react';
import {
  MEASURE_GUIDES,
  MeasureDiagramSVG,
  type GuideFieldKey,
} from '@/components/measure/MeasureDiagramSVG';

const GUIDE_ORDER: GuideFieldKey[] = [
  'chest',
  'waist',
  'hips',
  'shoulder',
  'sleeve',
  'inseam',
  'height',
  'weight',
];

export default function MeasureGuidePage() {
  const [tipUnit, setTipUnit] = useState<'cm' | 'in'>('cm');

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
            <Ruler className="h-4 w-4" aria-hidden="true" />
            Step-by-Step Measuring Tape Guide
          </span>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">How to Measure Yourself</h1>
          <p className="mt-1 text-sm text-slate-600">
            Grab a flexible tailor’s tape (or a string + scale). Stand naturally without holding
            your breath.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setTipUnit('cm')}
              className={`rounded-md px-3 py-1 text-xs font-semibold ${
                tipUnit === 'cm' ? 'bg-indigo-600 text-white' : 'text-slate-700'
              }`}
            >
              cm reference
            </button>
            <button
              type="button"
              onClick={() => setTipUnit('in')}
              className={`rounded-md px-3 py-1 text-xs font-semibold ${
                tipUnit === 'in' ? 'bg-indigo-600 text-white' : 'text-slate-700'
              }`}
            >
              inch conversion
            </button>
          </div>
          <Link
            href="/results"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Enter Measurements
          </Link>
        </div>
      </div>

      {tipUnit === 'in' && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
          <strong>Quick Tip:</strong> 1 inch = 2.54 cm. You can enter measurements directly in{' '}
          <strong>inches</strong> or <strong>cm</strong> inside SizeSetu — we convert automatically.
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {GUIDE_ORDER.map((key) => {
          const item = MEASURE_GUIDES[key];
          return (
            <article
              key={key}
              className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row"
            >
              <MeasureDiagramSVG field={key} className="mx-auto h-48 w-36 shrink-0" />
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-slate-900">{item.title}</h2>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    {item.typicalRangeCm}
                  </span>
                </div>
                <p className="mt-1 text-sm font-medium text-indigo-700">{item.shortTip}</p>
                <ol className="mt-3 space-y-1.5 text-xs leading-relaxed text-slate-700 sm:text-sm">
                  {item.steps.map((step, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-bold text-indigo-600">{i + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
