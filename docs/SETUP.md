# Setup Guide — NEXORA AI

Follow these click-by-click instructions to configure Supabase (database + auth), Google Gemini, authentication redirect URLs, and run NEXORA AI locally or on Vercel.

---

## 1. Create a Supabase Project

1. Sign in at [supabase.com](https://supabase.com) and open your Dashboard.
2. Click **New project**.
3. Choose your **Organization**, enter a **Project name** (for example, `ai-interview-coach`), set a strong **Database Password** (store it safely), and pick the **Region** closest to your users.
4. Click **Create new project** and wait 1–2 minutes for provisioning to finish.
5. In the left sidebar, go to **Project Settings** (gear icon) → **API** (or **Data API** / **API Keys**):
   - Copy the **Project URL** → this is `NEXT_PUBLIC_SUPABASE_URL`.
   - Copy the **anon / public** key (or publishable key) → this is `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

---

## 2. Run `/supabase/schema.sql`

1. In the left sidebar of your Supabase project, click **SQL Editor**.
2. Click **New query**.
3. Open [`/supabase/schema.sql`](../supabase/schema.sql) from this repository, copy the entire file contents, and paste it into the SQL Editor.
4. Click **Run** (or press `Cmd+Enter` / `Ctrl+Enter`).
5. Confirm that the query succeeds with no errors.
   - `schema.sql` is idempotent (`create table if not exists`, `create index if not exists`, `drop policy if exists` before every `create policy`), so it is safe to re-run at any time.
6. Verify under **Database** → **Tables** (or **Table Editor**) that all 9 tables exist in `public` with Row Level Security (RLS) enabled:
   - `profiles`, `sessions`, `answers`
   - `coach_conversations`, `coach_messages`, `coach_progress`
   - `user_preferences`, `usage_events`, `saved_items`
   - If you previously ran the earlier 3-table schema, either re-run the full unified [`/supabase/schema.sql`](../supabase/schema.sql) (safe and idempotent) or run [`/supabase/migrations/202612090002_nexora_ecosystem.sql`](../supabase/migrations/202612090002_nexora_ecosystem.sql) in the Supabase SQL Editor.

---

## 3. Enable Email Authentication

1. In the Supabase Dashboard left sidebar, go to **Authentication** → **Sign In / Providers** (or **Providers**).
2. Under **Auth Providers**, click **Email**.
3. Ensure **Enable Email provider** is turned **ON**.
4. Decide whether you want email confirmation on signup:
   - For local testing without configuring custom SMTP, you can toggle **Confirm email** OFF temporarily (recommended for quick local testing) or keep it ON and check the confirmation link in your inbox (or Supabase logs / Mailpit if running locally).
5. Click **Save**.

---

## 4. Enable Google Authentication (Optional)

Google login is **optional**. If you leave Google disabled, set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false` (or leave it unset) and the "Continue with Google" button is automatically hidden.

To enable Google sign-in:

1. Go to [Google Cloud Console](https://console.cloud.google.com/) and select or create a project.
2. Navigate to **APIs & Services** → **OAuth consent screen** (or **Google Auth Platform** → **Branding** / **Audience**):
   - Choose **External**, enter your app name (`AI Interview Coach`), user support email, and developer contact email, then save.
   - Add scopes `email` and `profile` (and `openid` if prompted).
3. Navigate to **Credentials** (or **Clients**) → **Create Credentials** → **OAuth client ID**:
   - Application type: **Web application**.
   - Name: `AI Interview Coach`.
   - Under **Authorized JavaScript origins**, add:
     - `http://localhost:3001`
     - `http://localhost:3000`
     - `https://your-vercel-domain.vercel.app` (replace with your actual Vercel domain)
   - Under **Authorized redirect URIs**, add your Supabase callback URL (found in Supabase → **Authentication** → **Providers** → **Google**):
     - `https://<your-project-ref>.supabase.co/auth/v1/callback`
   - Click **Create**, then copy the **Client ID** and **Client Secret**.
4. Back in Supabase Dashboard → **Authentication** → **Providers** → **Google**:
   - Toggle **Enable Sign in with Google** to **ON**.
   - Paste the **Client ID** and **Client Secret**.
   - Click **Save**.
5. Set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` in your `.env.local` (and in Vercel environment variables).

---

## 5. Set Redirect URLs (Localhost AND Vercel Domain)

Both email confirmation links and Google OAuth callbacks redirect back through `/auth/callback` on your app.

1. In Supabase Dashboard, go to **Authentication** → **URL Configuration**.
2. Set **Site URL** to:
   - Local development: `http://localhost:3001` (or `http://localhost:3000` if running on port 3000)
   - Production (once deployed): `https://your-vercel-domain.vercel.app`
3. Under **Redirect URLs**, click **Add URL** and add **both** local and production callback URLs:
   - `http://localhost:3001/auth/callback`
   - `http://127.0.0.1:3001/auth/callback`
   - `http://localhost:3000/auth/callback`
   - `http://127.0.0.1:3000/auth/callback`
   - `https://your-vercel-domain.vercel.app/auth/callback`
   - (Optional for Vercel preview deployments) `https://*.vercel.app/auth/callback`
4. Click **Save changes**.

---

## 6. Get Your Google Gemini API Key

1. Visit [Google AI Studio](https://aistudio.google.com/apikey).
2. Sign in with your Google account and click **Create API key**.
3. Select or create a Google Cloud project for the key and copy the generated key (`AIza...`).
4. Set `GEMINI_API_KEY` to this value in `.env.local`.
5. Set `GEMINI_MODEL` and an optional resilient fallback model in `.env.local`:
   ```env
   GEMINI_MODEL=gemini-4-hydrogen
   GEMINI_FALLBACK_MODEL=gemini-3.5-flash
   ```
   > **Note:** Free-tier quotas on `gemini-4-hydrogen` can hit daily limits quickly (`429`); setting `GEMINI_FALLBACK_MODEL=gemini-3.5-flash` allows NEXORA AI to fail over cleanly without hanging. Keep `GEMINI_API_KEY` strictly on the server (never prefix it with `NEXT_PUBLIC_`).

---

## 7. Run Locally

1. Copy the environment template:
   ```bash
   cp .env.example .env.local
   ```
2. Edit `.env.local` and fill in every required variable:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   GEMINI_API_KEY=your-gemini-api-key
   GEMINI_MODEL=gemini-4-hydrogen
   GEMINI_FALLBACK_MODEL=gemini-3.5-flash
   NEXT_PUBLIC_SITE_URL=http://localhost:3001
   NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false
   ```
3. Install dependencies, verify connections, and start the development server:
   ```bash
   npm install
   npm run verify:env
   npm run dev -- --port 3001
   ```
4. Open [http://localhost:3001](http://localhost:3001) in your browser.
   - If any required environment variable is missing or invalid, the server logs and UI banner will clearly list the missing keys.

---

## 8. Deploy to Vercel

1. Push the repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in [vercel.com/new](https://vercel.com/new).
3. In **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (e.g., `gemini-4-hydrogen`)
   - `GEMINI_FALLBACK_MODEL` (optional, e.g., `gemini-3.5-flash`)
   - `NEXT_PUBLIC_SITE_URL` = `https://your-vercel-domain.vercel.app`
   - `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` = `true` or `false`
4. Click **Deploy**.
5. After the first deploy, confirm your exact Vercel URL and double-check that `https://<your-vercel-domain>/auth/callback` is listed in Supabase **Authentication** → **URL Configuration** → **Redirect URLs**, and update **Site URL** to your production domain.
