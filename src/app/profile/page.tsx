import { redirect } from 'next/navigation';
import { createClient, isSupabaseServerConfigured } from '@/lib/supabase/server';
import { ProfileManager } from '@/components/profile/ProfileManager';
import type { SavedProfileRecord } from '@/components/results/ResultsExplorer';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  if (!isSupabaseServerConfigured()) {
    redirect('/login?notice=setup_required');
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?next=/profile');
  }

  const { data } = await supabase
    .from('measurement_profiles')
    .select('*')
    .eq('user_id', user.id)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: true });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <ProfileManager
        initialProfiles={(data ?? []) as SavedProfileRecord[]}
        userEmail={user.email ?? 'Authenticated User'}
      />
    </div>
  );
}
