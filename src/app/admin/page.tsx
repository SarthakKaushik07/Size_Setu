import { redirect } from 'next/navigation';
import { createClient, isSupabaseServerConfigured } from '@/lib/supabase/server';
import { AdminDashboard } from '@/components/admin/AdminDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  if (!isSupabaseServerConfigured()) {
    redirect('/login?notice=setup_required');
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?next=/admin');
  }

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    redirect('/profile?error=admin_required');
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <AdminDashboard />
    </div>
  );
}
