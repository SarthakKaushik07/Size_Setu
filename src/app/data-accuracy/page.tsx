import Link from 'next/link';
import { AlertTriangle, ExternalLink } from 'lucide-react';

export default function DataAccuracyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-amber-700">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider">Data Accuracy Disclaimer</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
          About SizeSetu Brand Size Charts
        </h1>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
            <strong>Important:</strong> The brand size charts pre-loaded in SizeSetu are{' '}
            <strong>sample approximations</strong> created for demonstration and educational
            purposes. They are <strong>not</strong> scraped from brand websites and are{' '}
            <strong>not official brand specifications</strong>.
          </div>

          <section>
            <h2 className="text-base font-bold text-slate-900">Why Fit Can Vary</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                Brands frequently update garment blocks across collections, fabrics (stretch vs
                100% cotton), and seasonal drops.
              </li>
              <li>
                Garment measurements (ease/allowance) differ from raw body measurements depending on
                slim, regular, or oversized silhouettes.
              </li>
              <li>
                Ethnic wear (such as kurtas) and international fast-fashion brands follow different
                grading standards in India.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900">How to Verify Before Buying</h2>
            <p className="mt-1">
              Every recommendation card and comparison row includes a direct{' '}
              <span className="inline-flex items-center gap-1 font-semibold text-indigo-600">
                Official Chart <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </span>{' '}
              link so you can cross-check your cm/inch measurements on the brand’s official website
              before placing an order.
            </p>
          </section>

          <div className="pt-2">
            <Link
              href="/brands"
              className="inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Browse Sample Brand Charts
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
