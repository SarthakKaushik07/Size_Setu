import { getCatalogData } from '@/lib/data/catalog';
import { createClient, isSupabaseServerConfigured } from '@/lib/supabase/server';
import { ResultsExplorer, type SavedProfileRecord } from '@/components/results/ResultsExplorer';

export const dynamic = 'force-dynamic';

export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ profileId?: string }>;
}) {
  const sp = await searchParams;
  const { categories } = await getCatalogData();

  let savedProfiles: SavedProfileRecord[] = [];
  let isLoggedIn = false;

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        isLoggedIn = true;
        const { data } = await supabase
          .from('measurement_profiles')
          .select('*')
          .eq('user_id', user.id)
          .order('is_default', { ascending: false })
          .order('created_at', { ascending: true });
        savedProfiles = (data ?? []) as SavedProfileRecord[];
      }
    } catch {
      // Fallback gracefully to guest mode
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <ResultsExplorer
        categories={categories}
        savedProfiles={savedProfiles}
        isLoggedIn={isLoggedIn}
        initialProfileId={sp.profileId}
      />
    </div>
  );
}
