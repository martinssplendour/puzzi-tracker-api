# Puzzi Tracker API

Puzzi Tracker API is a TypeScript/Express backend for a privacy-aware personal tracking product focused on cycle tracking, symptoms, reminders, predictions, data export, and companion-style support workflows.

## What This Project Does

The project turns the original `bmprogect` work into a cleaner portfolio repository for the Puzzi Tracker backend. It provides modular API services for logging cycle events, symptoms, fertility signals, medication use, reminders, atypical-cycle overrides, and user preferences. It also includes Supabase database assets, Edge Function stubs, validation tests, Docker support, and a small preserved web dashboard in `src/public/`.

The app is deliberately structured as an API-first product foundation: routes, controllers, schemas, services, models, middleware, and database code are separated so new modules can be added without flattening the codebase into one large server file.

## Key Features

- TypeScript/Express REST API.
- Authentication module with request middleware.
- Cycle entry, symptom, fertility, medication, and override logging.
- Prediction endpoints for period, ovulation, and fertile-window estimates.
- Reminder and notification dispatch pipeline.
- Hygiene product inventory reminders.
- GP/clinician-style report endpoint.
- Companion chat endpoints with optional Gemini integration.
- User preference and inclusive tracking settings.
- Export/import support for user data portability.
- Supabase schema, RLS policies, storage policies, and Edge Function stubs.
- Docker and Makefile support for local development.
- Vitest/Supertest API validation tests.

## Tech Stack

- Node.js
- TypeScript
- Express
- Zod
- Supabase
- Vitest
- Docker

## Repository Structure

```text
src/
  app.ts                       # Express app composition
  server.ts                    # Server startup
  common/                      # Shared errors and validation helpers
  config/                      # Environment configuration
  database/                    # Persistence/Supabase integration
  middleware/                  # Auth and error middleware
  modules/
    auth/                      # Auth controller, routes, schemas, service
    companion/                 # Companion/reminder logic
    cycle/                     # Cycle tracking, symptoms, predictions, import/export
    user/                      # User preferences and profile logic
  public/                      # Preserved lightweight dashboard frontend
docs/                          # Architecture and Supabase setup notes
infra/                         # Infrastructure notes
supabase/                      # Config, migrations, and Edge Functions
tests/                         # API tests
package.json
```

## Setup

```bash
npm install
copy .env.example .env
npm run dev
```

On macOS/Linux:

```bash
cp .env.example .env
npm run dev
```

The default development server runs on `http://localhost:3000`.

## Scripts

```bash
npm run dev        # Start the TypeScript dev server
npm run build      # Compile TypeScript
npm start          # Run compiled server from dist/
npm test           # Run Vitest tests
npm run lint       # Run ESLint
```

## Environment Variables

See `.env.example` for the full list. Important variables include:

- `PORT`
- `NODE_ENV`
- `DATA_ENCRYPTION_KEY`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `REMINDER_CHANNEL`
- `REMINDER_WEBHOOK_URL`

## API Areas

- `/health` for service health.
- `/api/auth` for authentication workflows.
- `/api/users` for user profile and preference workflows.
- `/api/cycle` for cycle, symptom, fertility, medication, override, prediction, report, import, and export workflows.
- `/api/companion` for companion support and reminder workflows.

## Privacy And Safety

Cycle and health-adjacent data is sensitive. This repository does not include real user records, private datasets, or production secrets. Any production deployment should add strong encryption, strict access controls, audit logging, monitoring, data retention rules, clinical/safety review, and a clear user consent model.

## Public Repository Notes

This cleaned version excludes `.env`, `node_modules`, `dist`, generated files, local caches, and private runtime data. It is intended as a portfolio repository showing backend structure and product thinking for Puzzi Tracker.
