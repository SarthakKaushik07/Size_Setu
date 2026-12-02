'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Info } from 'lucide-react';
import type { BrandMatchResult } from '@/lib/matching/engine';
import { formatCmInUnit, type UnitSystem } from '@/lib/validation/schemas';

interface BrandMatchCardProps {
  result: BrandMatchResult;
  unit: UnitSystem;
}

export function BrandMatchCard({ result, unit }: BrandMatchCardProps) {
  const [expanded, setExpanded] = useState(false);

  const confidenceColor =
    result.confidence >= 85
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
      : result.confidence >= 65
        ? 'bg-amber-100 text-amber-800 border-amber-200'
        : 'bg-rose-100 text-rose-800 border-rose-200';

  const barColor =
    result.confidence >= 85
      ? 'bg-emerald-500'
      : result.confidence >= 65
        ? 'bg-amber-500'
        : 'bg-rose-500';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-slate-900">{result.brandName}</h3>
              {result.isSampleData && (
                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
                  Sample data
                </span>
              )}
            </div>
            {result.originCountry && (
              <p className="mt-0.5 text-xs text-slate-500">{result.originCountry}</p>
            )}
          </div>

          <div className="text-right">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Recommended
            </div>
            <div className="mt-0.5 inline-flex min-w-[3rem] items-center justify-center rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xl font-extrabold text-white shadow-sm">
              {result.bestSize}
            </div>
          </div>
        </div>

        {/* Confidence bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">Match Confidence</span>
            <span
              className={`rounded-full border px-2 py-0.5 font-bold ${confidenceColor}`}
            >
              {result.confidence}%
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${barColor}`}
              style={{ width: `${result.confidence}%` }}
            />
          </div>
        </div>

        {/* Between sizes badge */}
        {result.betweenSizes && result.alternateSize && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs text-indigo-900">
            <Info className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
            <span>
              Between sizes: <strong>{result.bestSize}</strong> &amp;{' '}
              <strong>{result.alternateSize}</strong>
              {result.alternateConfidence !== null && ` (${result.alternateConfidence}% alt)`}
            </span>
          </div>
        )}

        {/* Reason */}
        <p className="mt-3 text-sm leading-relaxed text-slate-700">{result.reason}</p>
      </div>

      {/* Expandable breakdown + Official link */}
      <div className="mt-4 border-t border-slate-100 pt-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setExpanded((p) => !p)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-indigo-600"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
                Hide breakdown
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                Fit breakdown
              </>
            )}
          </button>

          <a
            href={result.officialChartUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
          >
            Official Chart
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        {expanded && result.breakdown.length > 0 && (
          <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3 text-xs">
            {result.breakdown.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-slate-800">{item.label}:</span>{' '}
                  <span className="text-slate-600">
                    You {formatCmInUnit(item.userValueCm, unit)} vs{' '}
                    {formatCmInUnit(item.minCm, unit)}–{formatCmInUnit(item.maxCm, unit)}
                  </span>
                </div>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 font-semibold ${
                    item.status === 'exact'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {item.score}%
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
