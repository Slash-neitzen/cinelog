# CineLog

**Good movies. Better people.**

A production-grade, Letterboxd-inspired movie social network with AI-powered
recommendations, built on Next.js (App Router), Supabase (Postgres + Auth),
and the TMDB API. No mock data, no stub buttons -- every feature reads and
writes real data.

## Tech stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Framer Motion, Lucide icons
- **Backend:** Next.js Route Handlers + Server Components/Actions
- **Database & Auth:** Supabase (PostgreSQL, Row Level Security, Auth with email/password + Google/GitHub OAuth)
- **Movie data:** TMDB API (server-side only -- keys never reach the client)
- **AI:** Pluggable provider layer (`lib/ai/`) supporting Anthropic, OpenAI, or a rule-based fallback that works with zero AI keys configured
- **Deployment target:** Vercel (web) + Supabase (Postgres/Auth)

## What's built

Every item in the original spec is implemented against real data sources:

- Full auth flow: signup, login, logout, forgot/reset password, Google + GitHub OAuth, genre/favorite-movie onboarding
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
2. In the SQL Editor, paste and run `supabase/migrations/0001_init.sql`
3. In Authentication -> URL Configuration, set your site URL and add
   `http://localhost:3000/auth/callback` (and your production URL's
   equivalent) as a redirect URL
4. In Authentication -> Providers, enable Google and/or GitHub if you want
   those login buttons to work (each needs its own OAuth app credentials
   from Google Cloud Console / GitHub Developer Settings)
5. Copy the project URL and keys from Settings -> API into your `.env.local`

## Running locally

```bash
npm install
cp .env.example .env.local   # then fill in the values above
npm run dev
```

Visit http://localhost:3000. Until TMDB/Supabase keys are set, the app
renders a clear "not configured yet" notice instead of crashing or showing
fake data.

## Build & lint

```bash
npm run lint
npm run build
```

Both are verified clean in this repository (zero errors/warnings).

## Deployment status

This environment has no Vercel or Supabase account credentials, so live
deployment could not be completed from here. The app is fully deploy-ready:
`npm install`, `npm run lint`, and `npm run build` all succeed with zero
errors, and the code contains no hardcoded secrets.

**To deploy yourself:**

1. Push this repo to GitHub (or your git host of choice)
2. Create a Supabase project and run the migration (see above)
3. Get a TMDB API key (see above)
4. Import the repo in Vercel, add the environment variables from
   `.env.example` in the Vercel project settings, and deploy
5. In Supabase Auth settings, add your Vercel production URL and
   `https://<your-domain>/auth/callback` as allowed redirect URLs

**Credentials still needed from you:** a Supabase project (URL + anon key +
service role key), a TMDB API key, and optionally an Anthropic or OpenAI key
for the richer conversational assistant. A Vercel account is needed for the
live URL.

## Development-only test accounts

None are seeded by default -- the spec explicitly asks not to seed fake
movie data, and CineLog doesn't create placeholder user accounts either.
Sign up normally; the `profiles.is_dev_account` column exists if you want to
flag test accounts you create yourself during QA.
