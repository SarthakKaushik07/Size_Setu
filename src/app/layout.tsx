import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { SampleDataBanner } from '@/components/layout/SampleDataBanner';
import { Footer } from '@/components/layout/Footer';
import { createClient, isSupabaseServerConfigured } from '@/lib/supabase/server';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: 'SizeSetu — One Profile. Multiple Brands.',
  description:
    'Universal clothing size profile and size-matching app for Indian shoppers. Enter your body measurements once and match your size across popular brands.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let userEmail: string | null = null;
  let isAdmin = false;

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        userEmail = user.email ?? null;
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('role')
          .eq('id', user.id)
          .single();
        isAdmin = profile?.role === 'admin';
      }
    } catch {
      // Ignore auth lookup errors in root layout
    }
  }

  return (
    <html lang="en" className={jakarta.variable}>
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
        <SampleDataBanner />
        <Navbar userEmail={userEmail} isAdmin={isAdmin} />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
