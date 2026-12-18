<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:132a20,50:2f6b4f,100:b8763a&height=180&section=header&text=Khoborpotro&fontSize=52&fontColor=ffffff&fontAlignY=38&desc=Bangla%20News%20Portal%20%7C%20Next.js%20%C2%B7%20PostgreSQL%20%C2%B7%20Rich-text%20Newsroom&descAlignY=60&descSize=16&descColor=f6e7c8" width="100%"/>

<br/>

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Node](https://img.shields.io/badge/Node-20.9%2B-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)

**A full-stack Bangla newspaper on the web — a reader front page, a role-based newsroom, scheduled publishing, and a PostgreSQL-backed archive.**

</div>

---

> **Production-shaped from day one.** Passwords are bcrypt-hashed, sessions are signed JWT cookies, public pages read only published stories, and every admin page, admin API route and privileged server action enforces its role on the server.

---

## Overview

**খবরপত্র (Khoborpotro)** is a complete Bangla news portal built with the **Next.js 16 App Router**, **React 19**, **Tailwind CSS v4** and **PostgreSQL** through the raw `pg` driver. It has two faces:

- a newspaper-style **public reader site** with a lead story, breaking ticker, latest news, category sections, search, tags, author pages, article pages, sitemap, Google News sitemap and RSS;
- a protected **newsroom at `/admin`** where reporters draft and submit stories, editors publish, schedule and archive them, and admins also manage categories, media, users and site settings.

The database ships with a demo edition of **47 articles** (43 published, 2 scheduled, 1 draft, 1 in review), **32 categories**, **3 staff accounts** and **47 generated SVG cover images**. Everything on the front page comes from PostgreSQL; there is no mock content layer.

<p align="center">
  <img src="docs/khoborpotro.png" alt="খবরপত্র front page with the lead story, breaking ticker, latest news and most-read list" width="100%"/>
</p>

<p align="center">
  <img src="docs/admin.png" alt="খবরপত্র admin dashboard with story counts, total views and recent stories" width="100%"/>
</p>

---

## Architecture

```text
                           Visitor / Staff browser
┌──────────────────────────────────────┬─────────────────────────────────────┐
│  Public reader (server components)   │  Newsroom /admin                    │
│  front page · category · article     │  dashboard · editor · manager pages │
│  search · tag · author · feed routes │  API routes + server actions        │
└──────────────────┬───────────────────┴──────────────────┬──────────────────┘
                   │                                      │
                   ▼                                      ▼
                     Next.js 16 App Router (Node runtime)
        ┌──────────────────────────────────────────────────────────────┐
        │  Auth       jose HS256 JWT · httpOnly cookie · bcryptjs     │
        │  Roles      ADMIN · EDITOR · REPORTER, checked on the server │
        │  Security   login rate limit · HTML sanitizer · role guards  │
        │  Delivery   metadata · JSON-LD · sitemap · news sitemap · RSS│
        │  Uploads    sharp → WebP (≤1600px) → storage/uploads/YYYY/MM │
        └───────────────────────────────┬──────────────────────────────┘
                                        │  pg pool
                                        ▼
                              PostgreSQL 16
        users · categories · articles · article_revisions · media · settings
```

### What happens on a story

```text
1) Reporter opens /admin/articles/new and writes in the TipTap editor
2) Hero image is uploaded through /api/admin/upload → resized WebP + media row
3) "Save draft" creates status DRAFT; "Submit for review" moves it to PENDING
4) An editor or admin publishes it immediately, schedules it for Dhaka time,
   or archives it — reporters never get those actions or flag controls
5) A scheduled story auto-publishes on the next public read once its
   scheduled_at has passed (publishDueScheduled)
6) Only PUBLISHED stories appear on the site, sitemap, news sitemap and RSS;
   a reader-side tracker POSTs the view count and the story page is rendered
   from the database with sanitized HTML
```

---

## Features

| Area | What it does |
|---|---|
| **Front page** | Lead story, breaking-news ticker, featured and category sections, latest list, most-read list and an all-categories menu |
| **Latest, category, tag, author** | Paginated story lists and archive pages for each section, tag and staff author |
| **Article page** | Hero image and caption/credit, rich body, tags, author card, related stories, share actions, reading time, view counter and `NewsArticle` JSON-LD |
| **Search** | Finds published stories by title, summary, body text and tags |
| **SEO & feeds** | `/sitemap.xml`, `/news-sitemap.xml` (Google News), `/rss.xml`, `/robots.txt`, Open Graph and Twitter metadata, Bangla date and numeral formatting |
| **Authentication** | Email + password login, bcrypt hashes, HS256 JWT in an httpOnly cookie, logout, login rate limiting |
| **Role-based newsroom** | `ADMIN` runs everything; `EDITOR` runs articles, categories and media; `REPORTER` drafts and submits only their own stories |
| **Dashboard** | Story counts by status, total reads, recent stories and most-read stories |
| **Story editor** | Title, subtitle, summary, category, tags, byline, slug, hero image with alt/caption/credit, SEO title and description, four editorial flags |
| **Rich text** | TipTap editor with headings, bold/italic/underline/strike, lists, quote, rule, links, text alignment, image uploads and clear formatting |
| **Workflow** | Draft → pending → published / scheduled / archived; future scheduling uses Asia/Dhaka time; revision snapshots are recorded in `article_revisions` |
| **Categories** | Two-level tree (parent + subcategory), ordering, menu visibility, active toggle, delete guard for categories that still have child categories or stories |
| **Media library** | Drag-free upload form with preview, alt/caption/credit metadata, URL copy, list of uploaded assets |
| **User management** | Admin-only create/update of staff, role changes, activation/deactivation, password reset, self-edit protection and last-admin guard |
| **Site settings** | Admin-only site name, tagline, footer text, contact email and social URLs; changes clear cached public pages |
| **Image pipeline** | JPG/PNG/WebP/AVIF/GIF up to 6 MB → resized to at most 1600px → WebP → stored under `storage/uploads/YYYY/MM/` and served through a guarded route |
| **Privacy & safety** | HTML sanitized before storage and render; safe upload path handling; no analytics scripts; secrets stay out of git |

---

## Editorial workflow

### Story actions

| Action | Result | Allowed roles |
|---|---|---|
| `draft` | `DRAFT` | ADMIN, EDITOR, REPORTER (own story) |
| `submit` | `PENDING` | ADMIN, EDITOR, REPORTER (own story) |
| `publish` | `PUBLISHED` with `published_at` | ADMIN, EDITOR |
| `schedule` | `SCHEDULED` with future `scheduled_at` | ADMIN, EDITOR |
| `archive` | `ARCHIVED` | ADMIN, EDITOR |

Reporters keep access only to their own stories. They cannot publish, schedule or archive, and editorial flags (`is_breaking`, `is_featured`, `is_lead`, `is_exclusive`) are preserved from their existing values. Validation rejects publishing without a summary and scheduling a time in the past.

### Roles

| Role | Access |
|---|---|
| `ADMIN` | Everything: stories, categories, media, users and settings |
| `EDITOR` | All stories (including publish/schedule/archive), categories and media; `/admin/users` and `/admin/settings` redirect away |
| `REPORTER` | Own drafts and pending stories; may create, edit, save drafts and submit; categories/media pages redirect away |

### Guards in the server layer

- Every `(dashboard)` layout and admin API route resolves the signed session cookie and redirects or returns `401` when it is missing or invalid.
- Role checks live in the server actions and route handlers, not only in the UI; direct POST requests with a weaker role are rejected (`403` with a Bangla error message).
- Reporter ownership is checked when loading `/admin/articles/[id]` and when mutating a story.
- User management blocks changing your own role and blocks removing/deactivating the last active admin.
- Article HTML is passed through `sanitize-html`; `<script>` and unsafe markup are stripped before the content is stored and rendered.
- Upload filenames are random UUIDs with server-chosen extensions; the `/uploads/[...path]` route rejects path traversal and only serves files under `storage/uploads`.

---

## Project structure

```text
News-Portal/
├── db/
│   ├── schema.sql                 # tables, checks, indexes
│   ├── migrate.ts                 # applies schema.sql
│   ├── seed-data.ts               # 47 stories, 32 categories, staff, settings
│   └── seed.ts                    # resets data + writes generated SVG covers
├── docs/
│   ├── khoborpotro.png            # README front-page screenshot
│   └── admin.png                  # README newsroom screenshot
├── public/                        # static assets
├── src/
│   ├── app/
│   │   ├── (reader)/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx           # front page
│   │   │   ├── latest/page.tsx
│   │   │   ├── category/[slug]/page.tsx
│   │   │   ├── article/[slug]/page.tsx
│   │   │   ├── tag/[tag]/page.tsx
│   │   │   ├── author/[id]/page.tsx
│   │   │   └── search/page.tsx
│   │   ├── admin/
│   │   │   ├── login/page.tsx
│   │   │   └── (dashboard)/
│   │   │       ├── layout.tsx     # session + role gate
│   │   │       ├── page.tsx       # dashboard
│   │   │       ├── articles/{page.tsx,new/page.tsx,[id]/page.tsx}
│   │   │       ├── categories/{page.tsx,actions.ts,CategoryManager.tsx}
│   │   │       ├── media/{page.tsx,MediaManager.tsx}
│   │   │       ├── users/{page.tsx,actions.ts,UserManager.tsx}
│   │   │       └── settings/{page.tsx,actions.ts}
│   │   ├── api/
│   │   │   ├── auth/{login,logout}/route.ts
│   │   │   ├── admin/articles/route.ts
│   │   │   ├── admin/articles/[id]/route.ts
│   │   │   ├── admin/upload/route.ts
│   │   │   └── articles/[id]/view/route.ts
│   │   ├── uploads/[...path]/route.ts
│   │   ├── sitemap.ts
│   │   ├── news-sitemap.xml/route.ts
│   │   ├── rss.xml/route.ts
│   │   ├── robots.ts
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   └── not-found.tsx
│   ├── components/
│   │   ├── reader/                # header, footer, cards, pagination, share, view tracker
│   │   └── admin/                 # login, shell, article editor, rich text editor
│   └── lib/
│       ├── db.ts                  # pg pool + query helpers
│       ├── auth.ts                # JWT session, cookie, rate limiting
│       ├── types.ts
│       ├── articles.ts            # public queries + scheduled publish
│       ├── article-write.ts       # validation, slug rules, workflow, revisions
│       ├── admin.ts               # admin queries and dashboard stats
│       ├── categories.ts
│       ├── settings.ts
│       ├── format.ts              # Bangla dates/numerals, reading time, Dhaka time
│       ├── slug.ts
│       ├── sanitize.ts
│       ├── site.ts
│       ├── http.ts
│       └── params.ts
├── storage/uploads/               # runtime uploads (gitignored, recreated on demand)
├── .env.example
├── .gitignore
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

---

## Getting started

### Prerequisites

- **Node.js 20.9+** (developed on Node 24)
- **PostgreSQL 16** running locally or reachable over the network
- npm 10+ (or another package manager)

### 1. Clone and install

```bash
git clone https://github.com/Rhythm03-max/News-Portal.git
cd News-Portal
npm install
```

### 2. Create the database

```bash
createdb -h 127.0.0.1 -p 5432 -U postgres khoborpotro
```

`.env.example` points at port **5433** because that is the local cluster used during development. Change the port (and user/password) in `.env` to match your PostgreSQL server — `5432` is PostgreSQL's default.

### 3. Configure the environment

```bash
cp .env.example .env
```

Generate a session secret and paste it into `AUTH_SECRET`:

```bash
openssl rand -hex 32
```

### 4. Apply the schema and demo content

```bash
npm run db:setup
```

This runs `db/migrate.ts` (creates/updates all tables and indexes) and then `db/seed.ts`, which resets the tables and inserts the demo edition: **47 articles, 32 categories, 3 users and 47 generated SVG covers**.

> `npm run db:seed` is destructive: it truncates stories, categories, media, users and settings before inserting demo data. Use `npm run db:migrate` if you only want to apply schema changes.

### 5. Run

```bash
npm run dev
```

Open <http://localhost:3000> for the reader site and <http://localhost:3000/admin/login> for the newsroom.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@khoborpotro.local` | `Admin@12345` |
| Editor | `editor@khoborpotro.local` | `Editor@12345` |
| Reporter | `reporter@khoborpotro.local` | `Reporter@12345` |

These are demo credentials from `db/seed-data.ts`. Change them before any real deployment.

### Production build

```bash
npm run build
npm start
```

The app needs a reachable PostgreSQL database and a writable persistent directory for `storage/uploads`. The `.next/` build output is gitignored; `storage/uploads/` is runtime data and is gitignored too.

---

## Configuration

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string, e.g. `postgresql://postgres@127.0.0.1:5432/khoborpotro` |
| `AUTH_SECRET` | Yes | Long random string used to sign session JWTs (`openssl rand -hex 32`) |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public site origin used for metadata, sitemap, RSS and canonical links |
| `SESSION_COOKIE_SECURE` | No | Set `true` behind HTTPS in production; `false` for local HTTP development |

`.env` is gitignored; only `.env.example` is committed.

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Next.js development server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint across the project |
| `npm run db:migrate` | Apply `db/schema.sql` |
| `npm run db:seed` | Reset and seed demo data (destructive) |
| `npm run db:setup` | `db:migrate` followed by `db:seed` |

---

## Data & privacy

- **Stories, categories, users and settings live in PostgreSQL** through a small `pg` pool in `src/lib/db.ts`.
- **Passwords** are stored only as bcrypt hashes. Sessions are signed JWTs in an `httpOnly` cookie; the browser never sees a password hash.
- **HTML content** is cleaned with `sanitize-html`; dangerous tags and attributes such as `<script>` are removed.
- **Uploaded images** live on disk under `storage/uploads/YYYY/MM/` and are served through `/uploads/[...path]` with a traversal guard. The folder is gitignored.
- **No analytics or tracking scripts** are included. The only client-side network calls are the site's own view-tracking POST and admin uploads/forms.
- **Secrets stay local:** `.env`, `.pgdata/`, `node_modules/`, `.next/` and `storage/uploads/` are all excluded by `.gitignore`.
- **Search and public queries** filter on `status = 'PUBLISHED'`, so drafts, pending stories, scheduled stories and archived stories never leak onto the reader site, sitemap or RSS.

---

## Verification

There is no unit-test runner in this repository. The checks used for this project are:

```bash
npm run typecheck
npm run lint
npm run build
npm run db:seed
```

Manual checks that matter:

1. Load `/` and confirm the lead story, breaking ticker, latest list, most-read list and category sections render from the database.
2. Visit `/latest`, `/category/desh`, `/search?q=ঢাকা`, `/tag/ঢাকা`, `/author/3`, `/sitemap.xml`, `/news-sitemap.xml` and `/rss.xml`.
3. Log in as reporter: confirm own stories can be drafted/submitted and publish/schedule/archive requests are rejected (`403`); confirm `/admin/users`, `/admin/settings`, `/admin/categories` and `/admin/media` redirect away.
4. Log in as editor: confirm publish, schedule and archive work and `/admin/users`/`/admin/settings` remain blocked.
5. Log in as admin: create a draft, publish it, schedule a future story and confirm it becomes public after its scheduled time passes.
6. Upload an image, confirm the media library entry and the resized WebP URL under `/uploads/YYYY/MM/`.
7. Change the footer text in Settings and confirm the public footer updates.
8. Confirm `.env`, `.pgdata/`, `node_modules/`, `.next/` and `storage/uploads/` never appear in `git status`.

---

## Design notes

- **Newspaper palette.** Brand red `#b80000`, paper `#faf8f4`, ink `#1b1917`, muted `#6b655f` and line `#e7e1d8` are defined as Tailwind v4 theme tokens in `src/app/globals.css`.
- **Bangla typography.** `Noto Serif Bengali` for headlines and `Hind Siliguri` for body/UI, loaded with `next/font/google` so fonts are self-hosted in the build.
- **Bangla-first formatting.** Dates, times, numerals and reading time use `Intl` with `bn-BD`; editorial scheduling interprets `datetime-local` input as `Asia/Dhaka` time.
- **Generated seed covers.** `db/seed.ts` writes lightweight 1200×675 SVG covers with category-specific palettes; uploads from the newsroom go through `sharp` and become WebP files.
- **Server-rendered by default.** Reader pages and admin pages are dynamic server components; interactive pieces (TipTap editor, login form, manager forms, view tracker) are small client components.
- **No UI kit.** Tailwind CSS v4 and a handful of local components keep the reader bundle lean.
- **Icon set.** `lucide-react` supplies the admin and reader icons.
- **Editor.** TipTap 3 with StarterKit, Image, Placeholder and TextAlign, bound to the same sanitized HTML stored in PostgreSQL.
- **Responsive.** The front page, article layout, tables and admin shell collapse for tablet and phone widths.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, server components, route handlers) |
| UI | React 19 |
| Language | TypeScript 5 (strict) |
| Styling | Tailwind CSS v4 + custom theme tokens |
| Database | PostgreSQL 16 via `pg` |
| Auth | `jose` (HS256 JWT, httpOnly cookie) + `bcryptjs` |
| Editor | TipTap 3 (`@tiptap/react`, `starter-kit`, `image`, `placeholder`, `text-align`) |
| Media | `sharp` |
| HTML safety | `sanitize-html` |
| Icons | `lucide-react` |
| Tooling | ESLint 10, `tsx`, Next.js scripts |

---

## Browser support

Current Chrome, Edge, Firefox and Safari. The reader site is server-rendered HTML; the newsroom needs JavaScript and cookies enabled for login, the rich text editor, uploads and forms.

---

## License

MIT — see [LICENSE](LICENSE).

<div align="center">

**Built by [Ridam Roy](https://github.com/Rhythm03-max)**

[![GitHub](https://img.shields.io/badge/GitHub-Rhythm03--max-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/Rhythm03-max)
[![Email](https://img.shields.io/badge/Email-ridam15--4260%40diu.edu.bd-D44638?style=flat-square&logo=gmail&logoColor=white)](mailto:ridam15-4260@diu.edu.bd)

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:132a20,50:2f6b4f,100:b8763a&height=80&section=footer" width="100%"/>

</div>
