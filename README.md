# Moniley — Personal Finance & AI Money Companion

Moniley is a full-stack personal finance tracker built with **Next.js (App Router)**, **Firebase Authentication**, **Supabase PostgreSQL**, and **Google Gemini AI** — designed to run 100% on free tiers (Vercel Hobby, Firebase Spark, Supabase Free, Gemini Free).

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui
- **Authentication:** Firebase Authentication (Email/Password + Google Sign-In)
- **Database:** Supabase PostgreSQL (`pg` connection pool via `DATABASE_URL` with Transaction Pooler support)
- **AI Engine:** Google Gemini (`@google/genai` — streaming AI advisor with tool calling, smart transaction entry, and bank statement parsing)
- **Charts & Exports:** Recharts, jsPDF + jspdf-autotable (PDF reports), CSV export, SheetJS (`xlsx`) & `unpdf` (statement import)

## Core Features

- **Dashboard:** Real-time total balance, monthly income/expense/savings metrics, category breakdown chart, recent transactions with search filtering, and live budget threshold alerts (>=80%).
- **Transactions (Income & Expense):** Add, edit, and delete transactions; AI Smart Entry auto-fill; date range filtering; pagination (`Load More`); category auto-creation.
- **Categories:** Income & expense category breakdowns with spend analytics and safe deletion.
- **Monthly Budgets:** Per-category spending limits tracked against monthly expenses with visual warning thresholds.
- **Savings Goals:** Net savings allocation tracking, direct rupee contributions per goal, deadlines, and progress indicators.
- **Reports:** Monthly and yearly income vs. expense bar/area charts, period-over-period comparisons, category pie breakdowns, top expenses, and one-click PDF export.
- **AI Financial Advisor:** Streaming chat with full financial snapshot context, conversation history sidebar, and Gemini tool calling (`get_transactions_by_date_range`, `get_category_spending`, `create_budget`, `create_goal`).
- **Bank Statement Import:** Upload PDF, CSV, or Excel statements for AI extraction, inline review/editing, and atomic batch PostgreSQL import.
- **Settings & Profile:** Theme & currency preferences, notification toggles, full CSV data export, financial data reset, and account deletion.

## Architecture Overview

- Client requests attach a Firebase ID token (`Authorization: Bearer <token>`) via `lib/client/api-client.ts`.
- Next.js API routes under `app/api/*` verify the Firebase JWT locally using `firebase-admin/auth` (`NEXT_PUBLIC_FIREBASE_PROJECT_ID` — no paid Blaze service account key required).
- Verified routes query and mutate Supabase PostgreSQL using `lib/server/db.ts` (`pg` `Pool`) with Row Level Security (`RLS`) enabled on all tables in `supabase/schema.sql`.
- Monetary values are stored as exact integer paise (`BIGINT`) and formatted as INR (`₹`) in the UI.

## Environment Variables

Configure these variables in `.env.local` (for local development) and in **Vercel Project Settings -> Environment Variables**:

```env
# Supabase PostgreSQL (use Transaction Pooler connection string on port 6543)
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

## Database Setup (Supabase Free Tier)

1. Create a free project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor -> New query**, paste the contents of `supabase/schema.sql`, and click **Run**.
3. Open **Connect -> Connection String -> Transaction pooler** (IPv4 compatible for Vercel serverless), copy the URI, replace `[YOUR-PASSWORD]` with your database password, and set it as `DATABASE_URL`.

## Local Development

```bash
npm install
npm run dev
```

## Verification Commands

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Key Directories

- `app/` — App Router pages (`(auth)`, `(main)`, and REST/streaming `api/` routes)
- `components/` — UI primitives (`components/ui`) and feature modules (`transactions`, `budgets`, `categories`, `goals`, `chat`, `import`, `reports`, `landing`)
- `context/` — `FirebaseAuthProvider` and `Providers` (Theme + Toast)
- `hooks/` — `use-auth`
- `lib/` — Client helpers, TypeScript types (`lib/types.ts`), Firebase client init, and server helpers (`lib/server/auth.ts`, `db.ts`, `users.ts`, `categories.ts`, `validation.ts`, `gemini.ts`)
- `supabase/` — PostgreSQL schema (`schema.sql`)
