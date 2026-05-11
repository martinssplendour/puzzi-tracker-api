# Puzzi Tracker API

Puzzi Tracker API is a TypeScript/Express backend for a privacy-aware personal tracking product focused on cycle tracking, symptoms, reminders, predictions, data export, and companion-style support workflows.

## What This Project Does

The project turns the original `bmprogect` work into a cleaner portfolio repository for the Puzzi Tracker backend. It provides modular API services for logging cycle events, symptoms, fertility signals, medication use, reminders, atypical-cycle overrides, and user preferences. It also includes Supabase database assets, Edge Function stubs, validation tests, Docker support, and a small preserved web dashboard in `src/public/`.

The app is deliberately structured as an API-first product foundation: routes, controllers, schemas, services, models, middleware, and database code are separated so new modules can be added without flattening the codebase into one large server file.

## The Work Behind The Project

The main work in this repo was turning a product idea into a backend architecture that can support sensitive personal tracking workflows. The backend is organised by domain modules instead of technical file dumps. Each module has its own routes, controller, schemas, service, and model so the code can grow without losing clarity.

The cycle module contains the largest share of product logic. It supports entries for period dates, symptoms, fertility signals, medication/supplement logs, atypical-cycle overrides, prediction summaries, GP-style reports, and import/export workflows. Atypical-cycle overrides are included because real tracking data can be distorted by illness, travel, stress, medication changes, or other events; the API gives those events a first-class place in the data model.

The companion module was added as a support layer around the tracking data. It handles reminder-style workflows and optional Gemini-backed companion responses, while keeping AI integration separate from core cycle logging. This separation matters because health-adjacent features should still work without an AI provider.

Supabase assets were added to show how the backend could move from in-memory/local development into a managed backend setup. The repository includes migrations, RLS policy direction, storage policy direction, and Edge Function stubs for reminder and report workflows.

## Architecture Decisions

- Feature modules are isolated under `src/modules/` so auth, users, cycle tracking, and companion features can evolve independently.
- Zod schemas validate API payloads before data reaches service logic.
- Middleware keeps authentication and error handling out of individual route files.
- Service classes contain business logic such as prediction, import/export, reminders, and report generation.
- Supabase migration files document the persistence model rather than hiding it in application code.
- A lightweight dashboard is preserved in `src/public/` to demonstrate the product flow without requiring a separate frontend repo.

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

## What This Demonstrates

- Backend architecture for a privacy-sensitive consumer health product.
- Product thinking around prediction transparency, atypical cycles, inclusive settings, and data portability.
- REST API implementation with validation and test coverage.
- Supabase schema and Edge Function planning.
- Separation of deterministic health-tracking workflows from optional AI companion features.
- Public cleanup of a raw local project into a documented portfolio repository.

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

## Testing

The repo includes API validation tests using Vitest and Supertest. The tests are intended to verify request validation, route behaviour, and module-level API expectations before connecting the project to production infrastructure.

```bash
npm test
```

## Privacy And Safety

Cycle and health-adjacent data is sensitive. This repository does not include real user records, private datasets, or production secrets. Any production deployment should add strong encryption, strict access controls, audit logging, monitoring, data retention rules, clinical/safety review, and a clear user consent model.

## Public Repository Notes

This cleaned version excludes `.env`, `node_modules`, `dist`, generated files, local caches, and private runtime data. It is intended as a portfolio repository showing backend structure and product thinking for Puzzi Tracker.
