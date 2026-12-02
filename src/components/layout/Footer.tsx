import Link from 'next/link';
import { Ruler } from 'lucide-react';
import { getDictionary } from '@/lib/i18n';

export function Footer() {
  const t = getDictionary('en');

  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 font-bold text-slate-900">
            <Ruler className="h-5 w-5 text-indigo-600" aria-hidden="true" />
            <span>{t.appName}</span>
          </Link>
          <p className="mt-1 text-xs text-slate-600">{t.footer.copyright}</p>
          <p className="mt-0.5 text-xs text-amber-700">
            All seeded brand size charts are sample data — verify against official brand charts.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap gap-4 text-sm text-slate-600">
          <Link href="/measure-guide" className="hover:text-indigo-600">
            {t.footer.measureGuide}
          </Link>
          <Link href="/brands" className="hover:text-indigo-600">
            {t.nav.brands}
          </Link>
          <Link href="/data-accuracy" className="hover:text-indigo-600">
            {t.footer.dataAccuracy}
          </Link>
          <Link href="/privacy" className="hover:text-indigo-600">
            {t.footer.privacy}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
