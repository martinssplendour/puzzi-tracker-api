# Cycle Companion API

Cycle Companion API is a TypeScript/Express backend for privacy-aware cycle tracking, symptom logging, prediction support, reminders, and companion chat workflows.

## Overview

The project is structured as a feature-based backend with modules for authentication, cycle logs, user preferences, predictive cycle summaries, notifications, and companion chat. It includes Supabase schema assets, tests, Docker support, and a small preserved frontend in `src/public/`.

## Features

- Cycle entry, symptom, fertility, medication, and override logging.
- Period, ovulation, and fertile-window prediction endpoints.
- Inventory reminders for hygiene products.
- GP/clinician-style report endpoint.
- Companion chat endpoints with optional Gemini integration.
- Notification/reminder dispatch pipeline.
- Supabase schema, RLS policies, storage policies, and Edge Function stubs.
- TypeScript validation and modular service/controller structure.

## Project Structure

```text
src/
  modules/
  common/
  config/
  middleware/
  database/
  public/
docs/
supabase/
tests/
package.json
```

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

## Scripts

```bash
npm run dev
npm run build
npm start
npm test
```

## Environment Variables

See `.env.example`.

## Safety and Privacy

Cycle and health-adjacent data is sensitive. This repository does not include real user data or secrets. Any production use should apply strong privacy, encryption, access-control, audit logging, and clinical/safety review.

