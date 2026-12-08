# AI Interview Coach

An interactive full-stack web application where engineers pick a target role and difficulty, answer tailored technical interview questions one at a time by text or voice, receive structured AI scoring and coaching feedback, and track progress over time.

Built for desktop and mobile browsers across macOS, Windows, Linux, iOS Safari, and Android Chrome.

---

## Features

- **Role & Difficulty Calibration**: Practice **Frontend**, **Backend**, **Full-stack**, **Data**, or **DevOps** tracks across **Easy**, **Medium**, and **Hard** difficulties with **3**, **5**, or **8** questions per round.
- **Focused Interview Room**: One question at a time, progress indicator, a skippable 3-minute timer per question, and automatic resume for unfinished sessions.
- **Text + Voice Input**: Always-available keyboard answer box plus optional Web Speech API dictation with automatic feature detection.
- **Structured AI Scoring**: Powered by Google Gemini (`@google/genai`), returning strict JSON (`score` 1–10, `strengths`, `improvements`, `idealAnswer`) validated with Zod, clamped scores, automatic retries on invalid JSON/API errors, and an in-UI **Try again** recovery flow.
- **Progress Analytics Dashboard**: Track score trajectory over time, compare average scores by role with mobile-friendly Recharts charts, and review private per-question feedback reports.
- **Privacy & Safety**: Supabase Auth + Row Level Security (RLS) on every table, daily limit of 10 sessions per 24 hours per user, optional Google OAuth (hidden unless configured), and a **Delete my data** action in Settings.
- **Installable PWA & Theme Toggle**: Installable web manifest and PNG icons (`192x192`, `512x512`, maskable, and Apple touch icon) with dark UI by default and a light-mode toggle respecting `prefers-color-scheme`.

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

| View | Description |
| --- | --- |
| **Landing & Auth** | Hero overview with sample coaching card, email/password sign-in/up, and optional Google OAuth |
| **Interview Setup** | Role, difficulty, and question count selector with 24-hour allowance tracker and unfinished session resume cards |
| **Interview Room** | One-at-a-time prompt, skippable 3-minute countdown, voice/text answer composer, and immediate structured feedback |
| **Dashboard & Results** | Score-over-time line chart, average-by-role bar chart, past session history, and private per-question reports |

> Add your own rendered screenshots under `docs/screenshots/` after running locally or deploying to Vercel.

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
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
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
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Both | Your Supabase public anon/publishable key |
| `GEMINI_API_KEY` | Yes | Server only | Google Gemini API key from Google AI Studio |
| `GEMINI_MODEL` | Yes | Server only | Gemini model identifier (e.g. `gemini-4-hydrogen`) |
| `NEXT_PUBLIC_SITE_URL` | Yes | Both | Canonical URL (`http://localhost:3000` locally, Vercel URL in prod) |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | Optional | Both | Set to `"true"` to show Google login, `"false"` to hide (auto-detects when unset) |

---

## Deploy to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Create a new project in [Vercel](https://vercel.com/new) and import the repository.
3. Add all environment variables from `.env.example` under **Project Settings → Environment Variables**, setting `NEXT_PUBLIC_SITE_URL` to your `https://<app>.vercel.app` domain.
4. Deploy.
5. In your Supabase Dashboard under **Authentication → URL Configuration**:
   - Set **Site URL** to `https://<app>.vercel.app`.
   - Ensure **Redirect URLs** includes both `http://localhost:3000/auth/callback` and `https://<app>.vercel.app/auth/callback`.

---

## Known Limitations

- **Voice input is unsupported on Firefox**: Firefox does not enable the Web Speech API (`SpeechRecognition`) by default. On unsupported browsers, the microphone button is automatically hidden with an explanatory note, and typing works everywhere.
- **HTTPS required for voice in production**: Browsers restrict microphone access and Web Speech recognition to secure origins (`https://` or `http://localhost`).
- **Browser speech accuracy varies**: Dictation relies on each platform's speech engine (Chrome, Edge, Safari on macOS/iOS, Chrome on Android). Users can edit dictated text freely before submitting.
- **No offline caching of API/auth routes**: By design, there is no service worker caching API responses or authentication state.
