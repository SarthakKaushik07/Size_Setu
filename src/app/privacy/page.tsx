import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-indigo-600">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider">Privacy Policy</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
          Your Body Measurements &amp; Privacy
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Last updated: December 2026
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="text-base font-bold text-slate-900">1. Personal Data We Collect</h2>
            <p className="mt-1">
              When you create a SizeSetu account, we store your email address, display name, and
              the body measurements you choose to save (height, optional weight, chest/bust, waist,
              hips, shoulder width, sleeve length, inseam, fit preference, and category group).
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900">2. Guest Mode</h2>
            <p className="mt-1">
              If you use Guest Mode without signing in, your measurements stay in your browser’s
              local storage and are sent only transiently to our matching API to calculate size
              recommendations. We do not store guest body measurements in our database.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900">
              3. Access Control (Row Level Security)
            </h2>
            <p className="mt-1">
              All saved measurement profiles are protected by Postgres Row Level Security (RLS)
              policies. Only your authenticated account (<code>auth.uid() = user_id</code>) can
              read, edit, or delete your profiles. We never sell or share your measurements with
              third-party advertisers or clothing brands.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900">
              4. Delete Your Account &amp; Data
            </h2>
            <p className="mt-1">
              You have full control over your personal data. You can delete individual profiles or
              permanently delete your entire account and all associated measurement profiles from
              the{' '}
              <Link href="/profile" className="font-semibold text-indigo-600 underline">
                My Profiles
              </Link>{' '}
              page at any time.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
