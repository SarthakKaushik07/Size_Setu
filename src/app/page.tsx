import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Ruler,
  ShieldCheck,
  Sparkles,
  Table2,
  Users,
} from 'lucide-react';
import { getDictionary } from '@/lib/i18n';
import { getCatalogData } from '@/lib/data/catalog';

export default async function HomePage() {
  const t = getDictionary('en');
  const { brands } = await getCatalogData();

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-indigo-50/70 via-white to-slate-50 px-4 py-14 sm:py-20">
        <div className="mx-auto max-w-5xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-800">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {t.hero.badge}
          </span>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            {t.hero.title}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            {t.hero.subtitle}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/results"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 sm:w-auto"
            >
              {t.hero.ctaGuest}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/login?mode=signup"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 shadow-sm transition hover:bg-slate-50 sm:w-auto"
            >
              {t.hero.ctaProfile}
            </Link>
            <Link
              href="/measure-guide"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-indigo-700 hover:underline"
            >
              <Ruler className="h-4 w-4" aria-hidden="true" />
              {t.hero.ctaGuide}
            </Link>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
              <Ruler className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Measure Once (cm or inches)</h2>
            <p className="mt-2 text-sm text-slate-600">
              Enter height, chest, waist, hips, shoulder, sleeve, and inseam once with visual step-by-step
              diagrams. Switch units anytime.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Table2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Weighted Size Matching</h2>
            <p className="mt-2 text-sm text-slate-600">
              Category-aware scoring prioritizes chest &amp; shoulder for shirts/kurtas and waist &amp;
              hips for jeans, factoring in your slim, regular, or relaxed fit preference.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Profiles for Whole Family</h2>
            <p className="mt-2 text-sm text-slate-600">
              Try as a guest without signing up, or create a free account to save profiles for Self,
              Brother, Mom, or Kids with strict Row Level Security.
            </p>
          </div>
        </div>
      </section>

      {/* Brands Preview */}
      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Supported Indian &amp; Global Brands ({brands.length})
              </h2>
              <p className="mt-1 text-xs text-amber-800 sm:text-sm">
                Includes sample size charts for demonstration — always verify against each brand’s
                official chart.
              </p>
            </div>
            <Link
              href="/brands"
              className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:underline"
            >
              Browse all charts
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {brands.slice(0, 12).map((b) => (
              <Link
                key={b.id}
                href={`/brands#${b.slug}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-indigo-300 hover:bg-indigo-50/50"
              >
                <span className="truncate">{b.name}</span>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy & Security Strip */}
      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold sm:text-lg">
                Your body measurements stay private
              </h2>
              <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                Protected with Supabase Row Level Security. Only you can access your saved profiles,
                and you can delete your account and all data with one click.
              </p>
            </div>
          </div>
          <Link
            href="/privacy"
            className="shrink-0 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-900 hover:bg-slate-100"
          >
            Read Privacy Policy
          </Link>
        </div>
      </section>
    </div>
  );
}
