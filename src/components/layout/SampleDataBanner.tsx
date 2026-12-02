import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { getDictionary } from '@/lib/i18n';

export function SampleDataBanner() {
  const t = getDictionary('en');

  return (
    <div
      role="note"
      aria-label="Sample data notice"
      className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 sm:text-sm"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-medium">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>{t.sampleBanner}</span>
        </p>
        <Link
          href="/data-accuracy"
          className="shrink-0 font-semibold text-amber-950 underline underline-offset-2 hover:text-amber-700"
        >
          Read disclaimer
        </Link>
      </div>
    </div>
  );
}
