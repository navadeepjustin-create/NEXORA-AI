# NEXORA AI — Multi-Coach Platform & AI Interview Coach

**Your Intelligence. Your Advantage.** An interactive full-stack AI coaching workspace featuring 10 specialized coaches (Interview, Chef, Sports, Study, Fitness, Coding, Language, Finance, Music, Creativity), persistent Postgres conversations & saved libraries, and a clean light/dark SaaS interface.

Built for desktop and mobile browsers across macOS, Windows, Linux, iOS Safari, and Android Chrome.

---

## Features

- **10 Specialized AI Coaches**: Marketplace & dedicated interactive studios for Interview, Chef, Sports, Study, Fitness, Coding, Language, Finance, Music, and Creativity coaches—each with dedicated system instructions, persistent chat history, saved items library, and safety boundaries.
- **Role & Difficulty Calibration (Interview Coach)**: Practice **Frontend**, **Backend**, **Full-stack**, **Data**, or **DevOps** tracks across **Easy**, **Medium**, and **Hard** difficulties with **3**, **5**, or **8** questions per round.
- **Focused Interview Room**: One question at a time, progress indicator, a skippable 3-minute timer per question, and automatic resume for unfinished sessions.
- **Text + Voice Input**: Always-available keyboard answer box plus optional Web Speech API dictation with automatic feature detection.
- **Structured AI Scoring**: Powered by Google Gemini (`@google/genai`), returning strict JSON validated with Zod, bounded timeouts, primary→fallback model resilience (`GEMINI_FALLBACK_MODEL`), and explicit **Try again** recovery flows.
- **Persistent Progress & Analytics Dashboard**: Track interview score trajectory over time, compare average scores by role, review ecosystem coaching activity with Recharts, and continue past coach conversations across devices.
- **Privacy & Safety**: Supabase Auth (PKCE + OTP `token_hash`) + Row Level Security (RLS) across all 9 Postgres tables, atomic DB-backed rate limiting (`consume_usage_quota`), optional Google OAuth, and a **Delete my data** action in Settings that preserves your login account.
- **Installable PWA & Theme Toggle**: Installable web manifest and PNG icons (`192x192`, `512x512`, maskable, and Apple touch icon) with obsidian dark UI by default and a light-mode toggle respecting `prefers-color-scheme`.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS v4 + `Plus Jakarta Sans` (`next/font/google`) + system font stack
- **Auth & Database**: Supabase (Auth, Postgres, Row Level Security) via `@supabase/ssr`
- **AI**: Google Gemini via the official `@google/genai` SDK
- **Validation**: Zod
- **Charts**: Recharts
- **Testing**: Vitest + React Testing Library + jsdom

---

## Screenshots

| View | Preview | Description |
| --- | --- | --- |
| **Landing (Dark)** | ![Landing Dark](./docs/screenshots/landing-dark.png) | Hero overview with structured answer rubric preview, capability matrix, and featured coaches |
| **Landing (Light)** | ![Landing Light](./docs/screenshots/landing-light.png) | Accessible light-mode workspace theme respecting `prefers-color-scheme` |
| **AI Coach Marketplace** | ![Coach Marketplace](./docs/screenshots/coaches-marketplace-dark.png) | Sidebar navigation with category filters and search across all 10 specialized coaches |
| **Authentication** | ![Sign In](./docs/screenshots/login-dark.png) | Email/password sign-in, signup, password recovery, and optional Google OAuth |

> Additional signed-in screenshots (Dashboard analytics, Interview Setup, Interview Room, Results) will be captured under `docs/screenshots/` once live signed-in browser verification completes.

---

## Local Setup

For click-by-click Supabase, Google OAuth, and Gemini setup instructions, see [`docs/SETUP.md`](./docs/SETUP.md).

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Apply the database schema**:
   Copy [`supabase/schema.sql`](./supabase/schema.sql) into your Supabase SQL Editor and run it.
3. **Configure environment variables**:
   ```bash
   cp .env.example .env.local
   ```
   Fill in all variables in `.env.local` (see table below).
4. **Run the development server**:
   ```bash
   npm run dev -- --port 3001
   ```
   Open [http://localhost:3001](http://localhost:3001).
5. **Run verification checks**:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```

---

## Environment Variables

| Variable | Required | Client / Server | Description |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Both | Your Supabase project URL (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Both | Your Supabase public anon/publishable key (also accepts `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) |
| `GEMINI_API_KEY` | Yes | Server only | Google Gemini API key from Google AI Studio |
| `GEMINI_MODEL` | Yes | Server only | Primary Gemini model identifier (e.g. `gemini-4-hydrogen`) |
| `GEMINI_FALLBACK_MODEL` | Optional | Server only | Fallback model for `429`/`503` quota errors (e.g. `gemini-3.5-flash`) |
| `NEXT_PUBLIC_SITE_URL` | Yes | Both | Canonical URL (`http://localhost:3001` locally, Vercel URL in prod) |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | Optional | Both | Set to `"true"` to show Google login, `"false"` to hide (auto-detects when unset) |

---

## Deploy to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Create a new project in [Vercel](https://vercel.com/new) and import the repository.
3. Add all environment variables from `.env.example` under **Project Settings → Environment Variables**, setting `NEXT_PUBLIC_SITE_URL` to your `https://<app>.vercel.app` domain.
4. Deploy.
5. In your Supabase Dashboard under **Authentication → URL Configuration**:
   - Set **Site URL** to `https://<app>.vercel.app`.
   - Ensure **Redirect URLs** includes `http://localhost:3001/auth/callback`, `http://localhost:3000/auth/callback`, and `https://<app>.vercel.app/auth/callback`.

---

## Known Limitations

- **Voice input is unsupported on Firefox**: Firefox does not enable the Web Speech API (`SpeechRecognition`) by default. On unsupported browsers, the microphone button is automatically hidden with an explanatory note, and typing works everywhere.
- **HTTPS required for voice in production**: Browsers restrict microphone access and Web Speech recognition to secure origins (`https://` or `http://localhost`).
- **Browser speech accuracy varies**: Dictation relies on each platform's speech engine (Chrome, Edge, Safari on macOS/iOS, Chrome on Android). Users can edit dictated text freely before submitting.
- **No offline caching of API/auth routes**: By design, there is no service worker caching API responses or authentication state.
