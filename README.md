# CineLog

**Good movies. Better people.**

A production-grade, Letterboxd-inspired movie social network with AI-powered
recommendations, built on Next.js (App Router), Supabase (Postgres + Auth),
and the TMDB API. No mock data, no stub buttons -- every feature reads and
writes real data.

## Quick start

### Prerequisites

- [Node.js](https://nodejs.org) **18.17 or newer** (20 LTS recommended) and npm
- A free [Supabase](https://supabase.com) project
- A free [TMDB](https://www.themoviedb.org/signup) API key
- Optional: an Anthropic or OpenAI API key for the conversational AI assistant

### 1. Clone and install

```bash
git clone https://github.com/Slash-neitzen/cinelog.git
cd cinelog
npm install
```

### 2. Create your environment file

```bash
# macOS / Linux / Git Bash
cp .env.example .env.local
```

```powershell
# Windows PowerShell
Copy-Item .env.example .env.local
```

Open `.env.local` and fill in the values. Every variable is described in
[Environment variables](#environment-variables) below.

### 3. Set up the database

1. In your Supabase dashboard, open **SQL Editor**.
2. Paste the contents of `supabase/migrations/0001_init.sql` and click **Run**,
   then do the same with `supabase/migrations/0002_auth_providers.sql`.
3. Under **Authentication -> URL Configuration**, set the Site URL to
   `http://localhost:3000` and add `http://localhost:3000/auth/callback` as a
   redirect URL.

See [Setting up Supabase](#setting-up-supabase) for OAuth providers and
production URLs.

### 4. Run it

```bash
npm run dev
```

Open http://localhost:3000 and sign up. If any required key is missing, the
app shows a "not configured yet" notice naming the service (TMDB, Supabase)
that still needs keys.

### Useful scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check without emitting |

### Troubleshooting

- **"not configured yet" notice:** check that `.env.local` exists in the
  project root, then restart `npm run dev`. Env files are only read at startup.
- **Login redirects fail or loop:** make sure the callback URL in Supabase
  matches the URL you're browsing exactly, including the port.
- **Database errors on signup:** the migration probably didn't run. Re-run
  `0001_init.sql` in the SQL Editor and check it finishes without errors.
- **No movies load:** check `TMDB_API_KEY` / `TMDB_ACCESS_TOKEN`. The v4
  token is the long one that starts with `eyJ`.

## Tech stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Framer Motion, Lucide icons
- **Backend:** Next.js Route Handlers + Server Components/Actions
- **Database & Auth:** Supabase (PostgreSQL, Row Level Security, Auth with email/password, Google and phone-number SMS codes)
- **Movie data:** TMDB API (server-side only -- keys never reach the client)
- **AI:** Pluggable provider layer (`lib/ai/`) supporting Anthropic, OpenAI, or a rule-based fallback that works with zero AI keys configured
- **Deployment target:** Vercel (web) + Supabase (Postgres/Auth)

## What's built

Every item in the original spec is implemented against real data sources:

- Full auth flow: signup, login, logout, forgot/reset password, Google sign-in, phone-number sign-in, username + genre/favorite-movie onboarding
- Home feed: trending, popular, top rated, now playing, "because you watched X", "recommended for you", hidden gems, friend activity -- all live TMDB + Supabase queries
- Discover: movies/TV/people tabs, genre/year/language/rating/runtime/sort filters, "Load more" pagination
- Movie details: overview, cast & crew, reviews, similar movies (TMDB), AI recommendations, where to watch (TMDB/JustWatch watch-provider data, with an honest "unavailable" state when there's no data)
- Watchlist, ratings (0.5-5 stars), reviews, log-movie modal with rewatch support
- Social: follow/unfollow, likes, comments, activity feed
- Custom lists (public/private) with add/remove movies
- Profile pages with real stats (movies watched, reviews, followers/following) and a taste-profile breakdown computed from actual ratings
- Hybrid recommendation engine (`lib/recommendations/`): content-based genre/actor/director weighting from rating history, collaborative filtering once enough users exist, and a natural-language explanation for every recommendation
- Conversational AI movie assistant (`lib/ai/assistant.ts`) that parses intent, retrieves real TMDB candidates, and only ever returns verified real movies -- it hard-filters out anything an AI provider might hallucinate
- Mood-based recommender ("What should I watch tonight?")
- Global search (movies, people, lists) with autocomplete
- Rate limiting on AI/search/review endpoints, Zod validation on every mutation, Row Level Security on every table, server-side authorization on every route
- SEO metadata, OpenGraph tags, sitemap.xml, robots.txt
- Skeleton loaders and empty states everywhere -- no blank screens

## Database structure

See `supabase/migrations/0001_init.sql` for the full schema (with RLS
policies and triggers). Tables: `profiles`, `movies` (a lightweight TMDB
metadata cache, not a full mirror), `ratings`, `watch_history`, `reviews`,
`likes`, `comments`, `watchlists`/`watchlist_items`, `follows`, `lists`/`list_items`,
`favorite_movies`, `favorite_genres`, `user_preferences`, `recommendation_events`.

A trigger auto-creates a profile, a default watchlist, and a preferences row
whenever a new `auth.users` row is created (i.e. on every signup, including OAuth).

## API structure

Route handlers under `app/api/`:

```
/api/movies/search            GET   TMDB search
/api/movies/[id]              GET   TMDB movie details
/api/movies/[id]/similar      GET   TMDB similar movies
/api/movies/[id]/recommendations GET TMDB recommendations
/api/discover                 GET   filtered movie discovery (used by client pagination)
/api/search                   GET   global search (movies + people + lists)
/api/genres                   GET   TMDB genre list
/api/watchlist                GET/POST/PATCH/DELETE
/api/ratings                  POST/DELETE
/api/reviews                  GET/POST/DELETE
/api/log-movie                POST  (watch_history + optional rating/review)
/api/likes                    POST/DELETE
/api/comments                 GET/POST
/api/follows                  POST/DELETE
/api/lists                    GET/POST
/api/lists/[id]               GET/PATCH/DELETE
/api/lists/[id]/items         POST/DELETE
/api/profile                  PATCH
/api/onboarding               POST
/api/recommendations          GET   ?mode=for_you|similar_taste|taste|hidden_gems|because_you_watched|same_director|same_actor|similar_themes|new_releases
/api/recommendations/mood     POST
/api/ai/movie-assistant       POST  rate-limited, session-required
/api/auth/check-username      GET
```

All mutating routes validate input with Zod, require an authenticated
Supabase session (never trust a client-supplied user id), and rely on
Postgres Row Level Security as a second line of defense.

## AI recommendation architecture

```
user rates/logs movies  -->  lib/recommendations/profile.ts
                              (genre weights, favorite actors/directors,
                               language/runtime preferences -- all derived
                               from real ratings + real TMDB credits)
                                        |
                                        v
                          lib/recommendations/engine.ts
        content-based (genre/actor/director) + collaborative filtering
        (lib/recommendations/collaborative.ts, once enough users exist)
                                        |
                                        v
                     every result ships with a plain-language
                     explanation grounded in the user's own history
```

The conversational assistant (`lib/ai/assistant.ts`) follows the required
pipeline exactly:

```
user message -> AI intent parsing (lib/ai/{anthropic,openai,fallback}.ts)
             -> TMDB search/discover for real candidates
             -> AI ranks + explains candidates
             -> hard safety-net filter: any id not present in the verified
                candidate set is dropped, so the assistant can never surface
                a hallucinated movie
             -> UI renders only real, verified TMDB movies
```

With `AI_PROVIDER=none` (or no key configured), the same pipeline runs with
a deterministic rule-based intent parser and ranker -- the app is fully
functional with zero AI spend, and gets more conversational once you add a
key.

## Environment variables

Copy `.env.example` to `.env.local` and fill in:

| Variable | Required | Where to get it |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project -> Settings -> API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase project -> Settings -> API |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (server-only) | Supabase project -> Settings -> API |
| `TMDB_API_KEY` and/or `TMDB_ACCESS_TOKEN` | Yes | themoviedb.org -> Settings -> API |
| `AI_PROVIDER` | No (default `none`) | `anthropic`, `openai`, or `none` |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` | Only if using that provider | console.anthropic.com / platform.openai.com |
| `NEXT_PUBLIC_SITE_URL` | Recommended | your deployed URL, for SEO metadata |

**Never commit `.env` or `.env.local`.**

## Getting a TMDB API key (free)

1. Create an account at https://www.themoviedb.org/signup
2. Go to Settings -> API -> "Request an API Key" (choose "Developer")
3. Fill in the short application form (any app name/URL is fine for personal use)
4. Copy the **API Key (v3 auth)** into `TMDB_API_KEY`, and/or the **API Read Access Token (v4 auth)** into `TMDB_ACCESS_TOKEN`

## Setting up Supabase

1. Create a project at https://supabase.com
2. In the SQL Editor, paste and run `supabase/migrations/0001_init.sql`,
   then `supabase/migrations/0002_auth_providers.sql`
3. In Authentication -> URL Configuration, set your site URL and add
   `http://localhost:3000/auth/callback` (and your production URL's
   equivalent) as a redirect URL
4. Optional sign-in methods (see below): **Google** and **phone number**.
   Until they are switched on, their buttons explain that they aren't set up yet.
5. Copy the project URL and keys from Settings -> API into your `.env.local`

### Google sign-in

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project,
   then **APIs & Services -> OAuth consent screen** (External; app name CineLog;
   add your logo and support email).
2. **Credentials -> Create credentials -> OAuth client ID -> Web application**.
   Under *Authorized redirect URIs* add
   `https://<your-project-ref>.supabase.co/auth/v1/callback`.
3. In Supabase, **Authentication -> Providers -> Google**: turn it on and paste the
   Client ID and Client secret.

### Phone-number sign-in (SMS codes)

Supabase sends the 6-digit codes through an SMS provider you connect (Twilio,
MessageBird, Vonage or Textlocal). SMS costs money per message; Twilio has a
free trial that can text verified numbers only.

1. Create an account with the provider and get its credentials (for Twilio:
   Account SID, Auth Token and a Messaging Service SID).
2. In Supabase, **Authentication -> Providers -> Phone**: turn it on, choose the
   provider and paste the credentials.
3. For testing without sending texts, add *test phone numbers* with fixed codes
   on the same page.

Phone sign-in creates the account on first use. New Google and phone users pick
their username and name during onboarding.

## Deploying to Vercel

1. Fork or push this repo to your own GitHub account
2. Create a Supabase project and run the migration (see above)
3. Get a TMDB API key (see above)
4. Import the repo in [Vercel](https://vercel.com/new), add the environment
   variables from `.env.example` in the project settings (set
   `NEXT_PUBLIC_SITE_URL` to your production URL), and deploy
5. In Supabase **Authentication -> URL Configuration**, add your production
   URL and `https://<your-domain>/auth/callback` as allowed redirect URLs

## Development-only test accounts

None are seeded by default -- the spec explicitly asks not to seed fake
movie data, and CineLog doesn't create placeholder user accounts either.
Sign up normally; the `profiles.is_dev_account` column exists if you want to
flag test accounts you create yourself during QA.
