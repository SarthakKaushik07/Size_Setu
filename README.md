# SizeSetu — One Profile. Multiple Brands.

A universal clothing size profile and size-matching web application for Indian shoppers, built 100% on free-tier services (Next.js App Router, TypeScript, Tailwind CSS, Supabase Free Tier, and Vercel Free Hobby Tier).

> **Sample Data Notice:** All pre-seeded brand size charts (Fabindia, Manyavar, Roadster, Allen Solly, Peter England, Zara India, H&M India, Levi's India, UNIQLO India, W for Woman, Biba, Bewakoof) are **sample data for demonstration**. Always verify against each brand's official size chart before ordering.

---

## Features
- **Measurement Profiles:** Save multiple profiles (`Self`, `Brother`, `Mom`, etc.) with `cm` / `inches` toggle, `slim` / `regular` / `relaxed` fit preference, and `men` / `women` / `kids` category groups.
- **Interactive "How to Measure" Guide:** Step-by-step instructions with inline SVG diagrams for Height, Weight (optional), Chest/Bust, Waist, Hips, Shoulder Width, Sleeve Length, and Inseam.
- **Server-Side Size-Matching Engine:** Category-weighted scoring (`100` inside `[min, max]` range, decaying smoothly outside) with between-size detection adjusted by fit preference and human-readable explanations.
- **Guest Mode:** Try matching across brands and comparing charts without signing up; sign in only when you want to save profiles.
- **Compare View:** Side-by-side matrix comparing your recommended size across every brand for a chosen category.
- **Admin Dashboard (`/admin`):** Role-protected CRUD for brands, categories, and size charts, CSV bulk import/export, user counts, and most-searched brand stats.
- **Security & Privacy:** Supabase Auth (Email/Password + Google OAuth + Password Reset), Row Level Security (RLS) on every table, Zod validation on client & server, CSP & security headers, IP rate limiting on matching/auth endpoints, CSRF origin validation, and one-click **Delete My Account & Data**.

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase project keys:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```
   *(Never expose `SUPABASE_SERVICE_ROLE_KEY` in client code or `NEXT_PUBLIC_*` variables.)*

3. **Run database migrations & seed sample charts:**
   - Open your Supabase Dashboard → **SQL Editor** → **New query**.
   - Paste the contents of [`supabase/combined_setup.sql`](./supabase/combined_setup.sql) and click **Run** (or run the 4 numbered files inside `supabase/migrations/` in order).

4. **Promote your account to Admin (optional):**
   After signing up via `/login`, run in the Supabase SQL Editor:
   ```sql
   UPDATE public.user_profiles
   SET role = 'admin'
   WHERE email = 'your-email@example.com';
   ```

5. **Run unit tests and start the dev server:**
   ```bash
   npm test
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Deploying to Vercel (Free Hobby Tier)

1. Push this repository to GitHub.
2. Go to [vercel.com](https://vercel.com), click **Add New → Project**, and import your GitHub repo.
3. Add these Environment Variables in Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_APP_URL` (your deployed `https://your-app.vercel.app` URL)
4. Click **Deploy**.
5. In **Supabase Dashboard → Authentication → URL Configuration**:
   - Set **Site URL** to `https://your-app.vercel.app`
   - Add **Redirect URLs**:
     - `https://your-app.vercel.app/auth/callback`
     - `http://localhost:3000/auth/callback`

---

## How to Add or Update Brand Size Charts

### Option A: Admin Dashboard UI (`/admin`)
1. Sign in with an admin account and navigate to `/admin`.
2. Use the **Brands** tab to add or edit brand details and official chart URLs.
3. Use the **Size Charts** tab to add or update size rows (`XS`–`XXL` or numeric `26`–`38`) with `min`/`max` ranges in centimeters.

### Option B: Bulk CSV Import / Export
1. In `/admin → CSV Import / Export`, click **Download sizesetu-size-charts.csv** to get the template with existing data.
2. Edit in Excel/Google Sheets keeping all measurements in **cm** and required columns:
   `brand_slug,category_slug,gender,size_label,sort_order,chest_min,chest_max,waist_min,waist_max,hips_min,hips_max,shoulder_min,shoulder_max,sleeve_min,sleeve_max,inseam_min,inseam_max,height_min,height_max`
3. Upload or paste the CSV back into the **Import Size Charts CSV** panel.

---

## Free-Tier Limits to Be Aware Of

### Supabase Free Tier
- **Database Storage:** 500 MB Postgres storage (plenty for thousands of size charts & user profiles).
- **Project Pausing:** Free projects pause after **7 days of inactivity** (can be resumed in one click from the Supabase Dashboard).
- **Auth MAUs:** 50,000 Monthly Active Users.
- **Email Rate Limit:** Built-in Supabase SMTP sends up to ~2–4 confirmation/reset emails per hour (for production scale, attach a free custom SMTP provider like Brevo/Resend free tier).
- **API Egress:** 5 GB/month bandwidth.

### Vercel Free Hobby Tier
- **Usage:** Non-commercial / personal Hobby use only.
- **Bandwidth & Serverless Execution:** 100 GB bandwidth/month and 100 GB-hours serverless function execution; 10-second function timeout.
- **In-Memory Rate Limiter:** Rate limiting uses per-instance in-memory sliding windows (no paid Redis required); limits reset on cold starts across serverless instances.
