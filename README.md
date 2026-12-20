<div align="center">

# Moniley

**AI-Powered Personal Finance & Money Companion**

Track income and expenses, set category budgets, allocate savings goals, import PDF/CSV/Excel bank statements, and chat with a real-time AI financial advisor — built for production on 100% free cloud tiers.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=black)](https://supabase.com)
[![Firebase Auth](https://img.shields.io/badge/Firebase-Auth-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/docs/auth)
[![Gemini AI](https://img.shields.io/badge/Gemini-2.5_Flash-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

</div>

---

## Overview

**Moniley** is a full-stack personal finance management platform built with **Next.js 16 (App Router)**, **Supabase PostgreSQL**, **Firebase Authentication**, and **Google Gemini 2.5 Flash**.

Designed with real financial engineering practices in mind, Moniley stores all currency amounts in exact **integer paise (`BIGINT`)**, isolates user data per **Firebase UID** with **PostgreSQL Row Level Security (RLS)** enabled across all tables, verifies JWTs cleanly via `jose` against Google's public JWKS keys for serverless portability, and pairs deterministic SQL analytics with streaming AI insights and tool calling.

---

## Engineering Highlights

- **Zero-Drift Currency Math:** Monetary amounts are stored as integer paise (`BIGINT`) in PostgreSQL (`toPaise` / `fromPaise`) and formatted as INR (`₹`) on the client.
- **Stateless Serverless Auth:** Client sessions use Firebase Auth (`Email/Password` + `Google Sign-In`), while Next.js API routes verify bearer tokens directly with `jose` (`RS256`) against Google's Firebase JWKS endpoint — eliminating heavy admin SDK cold-start and CJS/ESM runtime issues on Vercel.
- **Transactional PostgreSQL Data Layer:** Backed by Supabase PostgreSQL (`pg` connection pool via Transaction Pooler) with foreign-key cascades, `UNNEST` atomic bulk statement imports, and explicit `withTransaction` blocks for multi-step writes.
- **AI Advisor with Live Context & Tool Calling:** Streams responses over SSE (`gemini-2.5-flash`) with an aggregated financial snapshot plus Gemini function calling to query custom date ranges, inspect category totals, or create budgets and savings goals directly from chat.
- **Document Parsing Pipeline:** Extracts transactions from uploaded **PDF (`unpdf`)**, **CSV**, and **Excel (`xlsx`)** bank statements up to 10 MB, lets users review and edit rows inline, and commits the approved batch atomically.

---

## Key Features

### Dashboard & Analytics
- Real-time total balance, monthly income, monthly expenses, and net savings KPIs
- Interactive Recharts expense breakdown chart and navbar global transaction search
- Automatic **budget threshold alerts** when spending reaches or exceeds 80% of a limit

### Transactions (`/income` & `/expense`)
- Create, edit, and delete income and expense transactions with modal forms and confirmation dialogs
- **AI Smart Entry** powered by Gemini (`/api/smart-categorize`) to parse natural-language descriptions (e.g., *"Bought 2 coffees for ₹150 yesterday"*) into amount, category, date, and description
- Date-range filtering and incremental `Load More` pagination (`25` items per page)

### Categories, Budgets & Savings Goals
- Custom income and expense categories with icons, color badges, spend analytics, and safe deletion guards
- Per-category monthly spending budgets tracked dynamically against current-month transactions
- Savings goals with target amounts, deadlines, unallocated net savings tracking, and one-click rupee contributions

### Financial Reports (`/reports`)
- Monthly and yearly **bar & area charts** comparing income vs. expenses
- Period-over-period comparisons, income/expense category pie charts, key financial insights (savings rate, daily averages, peak spend period), top 5 expenses, and downloadable **PDF reports** (`jsPDF` + `jspdf-autotable`)

### AI Financial Advisor (`/chat`)
- Streaming markdown responses with persistent multi-turn conversation history sidebar
- Tool calling via Gemini function declarations:
  - `get_transactions_by_date_range`
  - `get_category_spending`
  - `create_budget`
  - `create_goal`

### Bank Statement Import (`/import`)
- Drag-and-drop upload for `.pdf`, `.csv`, `.xlsx`, and `.xls` statements
- AI extraction preview table with row selection, inline editing, category resolution, and atomic PostgreSQL batch import

### Profile, Security & Data Controls
- Profile management with account statistics (`transactionCount`, `budgetCount`, member since)
- Light/Dark/System theme switching, notification preference toggles, password updates, password reset flow (`/forgot-password`), **CSV export**, full data reset, and cascading account deletion

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | [Next.js 16](https://nextjs.org) (App Router, Turbopack) |
| **Language** | [TypeScript 5](https://www.typescriptlang.org) |
| **UI & Styling** | [React 19](https://react.dev), [Tailwind CSS 4](https://tailwindcss.com), [Radix UI](https://www.radix-ui.com), [shadcn/ui](https://ui.shadcn.com), `motion`, `lucide-react` |
| **Charts & Exports** | [Recharts 3](https://recharts.org), [jsPDF](https://github.com/parallax/jsPDF) + [jsPDF-AutoTable](https://github.com/simonbengtsson/jsPDF-AutoTable) |
| **Database** | [Supabase PostgreSQL](https://supabase.com) via `pg` |
| **Authentication** | [Firebase Auth](https://firebase.google.com/docs/auth) (Client SDK) + [jose](https://github.com/panva/jose) (Server JWKS verification) |
| **AI / Document Parsing** | [Google Gemini 2.5 Flash](https://ai.google.dev) (`@google/genai`), `unpdf`, `xlsx` |
| **Deployment** | [Vercel](https://vercel.com) & Docker (`Dockerfile`, `docker-compose.yml`) |

---

## Architecture & Security Model

```text
Browser (Firebase Auth)
  │  Authorization: Bearer <Firebase ID Token>
  ▼
Next.js API Routes (/app/api/*)
  │  1. Verify RS256 JWT via jose + Google Firebase JWKS
  │  2. Scope every SQL query by verified user.uid
  ▼
Supabase PostgreSQL (pg Pool via Transaction Pooler)
  │  Row Level Security (RLS) enabled on all 7 tables
  ▼
Google Gemini 2.5 Flash (@google/genai)
     Streaming SSE Advisor + Tool Calling + Smart Entry + Statement Parser
```

---

## Project Structure

```text
├── app/
│   ├── (auth)/             # Login, signup, and forgot-password routes
│   ├── (main)/             # Protected pages (dashboard, income, expense, categories,
│   │                       # budgets, goals, reports, import, chat, profile, settings)
│   └── api/                # Authenticated REST & SSE routes + AI endpoints
├── components/             # UI primitives (components/ui) & feature modules
├── context/                # FirebaseAuthProvider & global Theme/Toast providers
├── hooks/                  # useAuth & responsive UI hooks
├── lib/
│   ├── client/             # Auth-aware fetch wrapper, CSV export, PDF report builder
│   ├── server/             # JWKS auth verifier, pg pool, SQL helpers, validation, Gemini client
│   ├── firebase.ts         # Firebase client app & auth initialization
│   └── types.ts            # Shared domain TypeScript interfaces
└── supabase/
    └── schema.sql          # Full PostgreSQL schema, indexes, and RLS configuration
```

---

## API Routes & Database Schema

<details>
<summary><strong>API Endpoints (14 Routes)</strong></summary>

| Route | Methods | Purpose |
|---|---|---|
| `/api/dashboard` | `GET` | Aggregated balances, monthly breakdown, recent transactions, budget alerts |
| `/api/transactions` | `GET`, `POST`, `PATCH`, `DELETE` | Filtered/paginated income & expense CRUD |
| `/api/categories` | `GET`, `POST`, `DELETE` | Category CRUD and spend analytics |
| `/api/budgets` | `GET`, `POST`, `DELETE` | Monthly budget limits with live spending calculations |
| `/api/goals` | `GET`, `POST`, `PATCH`, `DELETE` | Savings goals and direct rupee contribution updates |
| `/api/reports` | `GET` | Monthly/yearly aggregates, bucketed chart series, comparisons, top expenses |
| `/api/profile` | `GET`, `POST`, `PATCH` | User sync, profile stats, display name updates |
| `/api/settings` | `GET`, `PATCH` | JSONB-merged general and notification preferences |
| `/api/settings/data` | `DELETE` | Financial data reset or cascading account deletion |
| `/api/chat` | `POST` | Streaming AI advisor (SSE) with real-time snapshot & tool calling |
| `/api/chat/history` | `GET`, `DELETE` | Chat conversation list, message history, and deletion |
| `/api/smart-categorize` | `POST` | Natural-language transaction extraction |
| `/api/import/parse` | `POST` | PDF, CSV, and Excel bank statement extraction via Gemini |
| `/api/import/confirm` | `POST` | Transactional bulk transaction insert (`UNNEST`) |

</details>

<details>
<summary><strong>PostgreSQL Tables (<code>supabase/schema.sql</code>)</strong></summary>

| Table | Purpose |
|---|---|
| `users` | Firebase UID primary key, email, display info, and JSONB preferences |
| `categories` | Per-user income/expense categories with colors, icons, and unique constraints |
| `transactions` | Income/expense entries stored with integer `amount_paise` (`BIGINT`) |
| `budgets` | Monthly expense limits linked one-to-one per user and category |
| `goals` | Savings targets, current allocated amounts, categories, and optional deadlines |
| `chat_conversations` | AI Financial Advisor conversation threads |
| `chat_messages` | Ordered `user` and `assistant` turns with cascading deletes |

</details>

---

## Getting Started

### Prerequisites

- **Node.js** 20+
- A **Supabase** project (free tier works out of the box)
- A **Firebase** project with **Authentication** enabled (Email/Password and/or Google)
- A **Google Gemini API** key

### 1. Database Setup

1. Create a project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor -> New query**, paste the contents of [supabase/schema.sql](supabase/schema.sql), and run it.
3. Copy the **Transaction Pooler** connection string (`port 6543`, IPv4 compatible for serverless deployments) and substitute your database password.

### 2. Environment Variables

Create `.env.local` for local development (and add the same variables in **Vercel Project Settings -> Environment Variables**):

```env
# Supabase PostgreSQL (Transaction Pooler URI)
DATABASE_URL="postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres"

# Google Gemini API
GEMINI_API_KEY="your-gemini-api-key"

# Firebase Web Config (Free Spark Plan)
NEXT_PUBLIC_FIREBASE_API_KEY="your-api-key"
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="your-project.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your-project-id"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="your-project.appspot.com"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="your-sender-id"
NEXT_PUBLIC_FIREBASE_APP_ID="your-app-id"
```

### 3. Install & Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Scripts & Verification

| Command | Description |
|---|---|
| `npm run dev` | Start Next.js development server (Turbopack) |
| `npm run build` | Create optimized standalone production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint across the repository |
| `npx tsc --noEmit` | Run strict TypeScript type-checking |

---

## Deployment

### Vercel (Recommended)

1. Push the repository to GitHub and import it in [Vercel](https://vercel.com).
2. Add the environment variables above in **Project Settings -> Environment Variables**.
3. Ensure your production domain (e.g., `your-app.vercel.app`) is added under **Firebase Console -> Authentication -> Settings -> Authorized domains**.

### Docker

A multi-stage `Dockerfile` and `docker-compose.yml` are included for containerized builds:

```bash
docker compose up --build
```
