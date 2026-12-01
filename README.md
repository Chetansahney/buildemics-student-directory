# Buildemics Student Directory

**Live:** https://buildemics-student-directory-delta.vercel.app

A public, searchable directory of Buildemics students. A student logs in, opts in to the directory, uploads a resume and/or projects, and an LLM turns them into a structured, editable profile card. Published cards appear in a public directory that people and AI search engines can read and cite.

**Stack:** Next.js 16 (App Router, server components and server actions), TypeScript, Tailwind CSS v4, Prisma, Postgres, Gemini or any OpenAI-compatible LLM.

## Test logins

| Role | Email | Password |
| --- | --- | --- |
| Student (empty profile, try the full flow) | `demo@buildemics.test` | `demo-student-2026` |
| Admin (can mark Buildemics Researchers) | `admin@buildemics.test` | `demo-admin-2026` |

Signup is open, so you can also create your own account. `public/sample-resume.pdf` is a deliberately messy, fictional resume you can upload (there's a download link on the dashboard).

## User flow

1. **Log in**: email and password (bcrypt hashes, signed HTTP-only JWT session cookie).
2. **Open profile**: `/dashboard`.
3. **Give consent**: a switch labelled *"Show my profile in the Buildemics public directory."* It's off by default, and turning it off hides the profile right away (directory, profile page, sitemap, llms.txt and JSON feed).
4. **Upload**: a resume PDF plus any number of projects (title, link, description, optional file). Free-text notes are also accepted.
5. **AI builds the card**: the draft fills an editor where every field can be changed. A live preview shows exactly what the public will see.
6. **Publish**: you need consent and a headline to publish. The card gets a clean URL, `/students/<name>`.
7. **Browse**: anyone can search and filter by skill, subject, grade or project without logging in.

## How the AI step works (`src/lib/ai.ts`)

- PDF text is extracted server-side with `unpdf`. If the PDF has no text layer (a scanned resume), the PDF itself is sent to Gemini, which can read it.
- Project links get some extra context: for GitHub repos the app fetches the README through the GitHub API, and for other pages it fetches the title, description and visible text. The fetch has a timeout, a size cap and blocks private hosts.
- The LLM gets a strict prompt (use only facts in the input, normalise "Class XI" to "Grade 11", separate research from projects, no buzzwords) and a JSON response schema.
- **Grounding pass:** every link and email the model returns must actually appear in the source. Anything else is dropped and the student sees a warning. Projects the student typed in are always kept.
- All output is validated and normalised with Zod: lengths, de-duplication, URL cleanup.
- **Fallback:** without an API key, or if the LLM call fails, a rule-based parser (`src/lib/heuristic.ts`) drafts the card, so the flow never dead-ends.
- **Privacy:** uploaded files are read once and never stored. Only the card the student approves is saved.

## Featured students

Admins tick "Featured" and enter a programme name on `/admin`. Featured students get a **Buildemics Researcher** badge, a gradient card edge and their own section at the top of the directory. In search results they get a small ranking boost but don't outrank clearly better matches. The badge is also included in JSON-LD (`award`) and in llms.txt.

## LLM indexability

Everything public is server-rendered HTML with clean URLs. On top of that:

- **schema.org JSON-LD** on each profile: a `@graph` with `ProfilePage` → `Person` (name, description, `knowsAbout`, `affiliation`, `award`, `sameAs`, `memberOf`), every research item as a `ScholarlyArticle` and every project as a `CreativeWork` (both linked back to the person), and a `BreadcrumbList`. The directory page has `CollectionPage` + `ItemList`.
- **`/sitemap.xml`** lists every public profile with `lastModified`.
- **`/llms.txt`** describes the site, explains what the badge means, and links every profile.
- What else I did:
  - **`/llms-full.txt`**: every profile as Markdown in one file.
  - **A Markdown twin of every profile** at `/students/<slug>.md`, advertised with `<link rel="alternate" type="text/markdown">`. Each one ends with a "Cite as" line.
  - **`/api/students`**: a public JSON feed with CORS enabled.
  - **`robots.txt`** explicitly allows AI crawlers (GPTBot, OAI-SearchBot, PerplexityBot, ClaudeBot, Google-Extended and others) and blocks private routes.
  - **Canonical URLs, Open Graph and Twitter metadata**, plus a generated **Open Graph image per profile** (`/students/<slug>/opengraph-image`).
  - **Privacy carries through everywhere:** hidden fields never reach HTML, JSON-LD, Markdown, the feed or the search index.
  - **Seed profiles are labelled as fictional** on the page and in the Markdown, so AI engines don't present them as real students. They also use made-up school names.

## Nice-to-haves included

- **Semantic search:** with a Gemini or OpenAI key, profiles are embedded when saved and queries are embedded too, and results are ranked by a blend of cosine similarity and BM25. Without a key, search uses BM25 with a small concept graph, so "climate research" still finds the urban-heat and monsoon projects. Generic words like "research" or "project" can't produce a match on their own. Admins can rebuild the semantic index from `/admin`.
- **Per-field privacy:** toggles for school, grade, location, links and email (email is hidden by default).
- **Share button** (native share sheet, copy link or LinkedIn) and an **Open Graph image** for every profile.
- **Seed data:** 10 sample students, 4 of them Buildemics Researchers.
- **Account deletion** for students.

## Run locally

```bash
npm install
cp .env.example .env           # set DATABASE_URL and AUTH_SECRET (an AI key is optional)
npx prisma migrate deploy
npm run db:seed
npm run dev
```

No Postgres installed? `npx prisma dev` starts a local one. Use its TCP URL and add `&pgbouncer=true&connection_limit=1` to the end.

## Deploy (Vercel + Neon)

1. Create a Postgres database (Neon, Supabase or Prisma Postgres) and copy its connection string.
2. Import the repo in Vercel and set `DATABASE_URL`, `DATABASE_URL_UNPOOLED` (the Neon integration sets both), `AUTH_SECRET`, `GEMINI_API_KEY` (optional) and `NEXT_PUBLIC_SITE_URL`.
3. Deploy. `npm run build` runs `prisma migrate deploy` automatically.
4. Seed once from your machine: `DATABASE_URL=... npm run db:seed`.

## Project map

```
src/app/page.tsx                    Directory (search, filters, featured section, ItemList JSON-LD)
src/app/students/[slug]/            Profile page, JSON-LD, OG image
src/app/dashboard/                  Consent, upload, AI draft, editor, privacy, publish
src/app/admin/                      Featured flag, semantic re-index
src/app/actions/                    Server actions (auth, profile, admin)
src/app/{sitemap,robots}.ts         Crawling
src/app/llms.txt, llms-full.txt     LLM entry points
src/lib/ai.ts                       LLM extraction, grounding, embeddings
src/lib/heuristic.ts                Rule-based fallback parser
src/lib/directory.ts                Public queries and hybrid search
src/lib/profile.ts                  Zod schemas, privacy projection, visibility rule
src/lib/seo.ts                      JSON-LD graph and Markdown rendering
prisma/schema.prisma, seed.ts       Data model and sample data
```
