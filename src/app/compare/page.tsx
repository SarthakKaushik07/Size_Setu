import { getCatalogData } from '@/lib/data/catalog';
import { createClient, isSupabaseServerConfigured } from '@/lib/supabase/server';
import { CompareMatrix } from '@/components/results/CompareMatrix';
import type { SavedProfileRecord } from '@/components/results/ResultsExplorer';

export const dynamic = 'force-dynamic';

export default async function ComparePage() {
  const { categories } = await getCatalogData();
  let savedProfiles: SavedProfileRecord[] = [];

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from('measurement_profiles')
          .select('*')
          .eq('user_id', user.id)
          .order('is_default', { ascending: false });
        savedProfiles = (data ?? []) as SavedProfileRecord[];
      }
    } catch {
      // Guest fallback
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <CompareMatrix categories={categories} savedProfiles={savedProfiles} />
    </div>
  );
}
