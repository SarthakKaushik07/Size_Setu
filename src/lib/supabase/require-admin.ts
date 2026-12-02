import { createClient, isSupabaseServerConfigured } from '@/lib/supabase/server';

export async function requireAdmin() {
  if (!isSupabaseServerConfigured()) {
    return { ok: false as const, status: 503, error: 'Supabase not configured' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false as const, status: 401, error: 'Unauthorized' };
  }

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return { ok: false as const, status: 403, error: 'Admin role required' };
  }

  return { ok: true as const, supabase, user };
}
