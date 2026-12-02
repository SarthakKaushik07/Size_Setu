import { NextResponse } from 'next/server';
import { createClient, isSupabaseServerConfigured } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { verifySameOrigin } from '@/lib/security/csrf';

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Delete user's personal measurement and account records first via RLS
  await supabase.from('measurement_profiles').delete().eq('user_id', user.id);
  await supabase.from('user_profiles').delete().eq('id', user.id);

  // Delete Supabase Auth account using server-only service role key
  try {
    const adminClient = createAdminClient();
    const { error } = await adminClient.auth.admin.deleteUser(user.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to remove auth account. Ensure SUPABASE_SERVICE_ROLE_KEY is set.',
      },
      { status: 500 }
    );
  }

  await supabase.auth.signOut();
  return NextResponse.json({ success: true });
}
