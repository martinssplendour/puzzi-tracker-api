# Technical Plan: Cycle Intelligence Platform

## Objective
Implement a privacy-forward cycle platform with clinically useful reporting, transparent predictions, interoperability, and inclusive user controls.

## Architecture
- API style: REST over Express + TypeScript.
- Module strategy: feature module (`src/modules/cycle`) with `model/service/controller/routes`.
- Storage strategy (current): encrypted in-memory store per user (AES-256-CBC) to validate behavior and API contract.
- Storage strategy (next): replace service store with database adapter and KMS-backed key management.

## Delivered in This Iteration
1. Core cycle tracking
- Persist cycle entries with period dates, flow intensity, spotting, and source metadata.

2. Contextual override feedback
- Add cycle overrides (`illness`, `travel`, `stress`, `hospitalization`, `other`) and optional exclusion from prediction training.

3. Transparent prediction with uncertainty
- Predict next period/fertility/ovulation.
- Return `uncertaintyDays` and `confidenceScore` derived from observed cycle variability.

4. Symptom, lifestyle, and medication logging
- Symptom arrays and notes.
- Lifestyle signals (BBT, mucus, sleep, hydration, libido, sexual activity).
- Medication records and reminder flag.

5. Objective flow estimation (MVP simulation)
- API for flow scan inputs (pad type, saturation, clots) returning estimated ml + confidence.
- Current implementation uses calibrated heuristics; computer vision model integration is next phase.

6. Clinical-grade GP report export (MVP)
- Aggregates cycle metrics and top symptoms into a concise clinician-ready summary payload.

7. Privacy baseline (local-first direction)
- Sensitive user payload encrypted in service-layer store before persistence.
- Configurable encryption secret (`DATA_ENCRYPTION_KEY`).

8. Universal interoperability
- Full user dataset export and import endpoints.

9. Inclusive design toggles
- Gender-neutral language and fertility/pregnancy prompt suppression flags.

10. Environmental and supply support
- Environmental PM2.5 observation logging.
- Inventory tracking + low stock reminder generation.

## API Surface
Base path: `/api/cycle`

- `POST /:userId/cycle-entries`
- `POST /:userId/symptoms`
- `POST /:userId/fertility`
- `POST /:userId/medications`
- `POST /:userId/overrides`
- `POST /flow-scan`
- `GET /:userId/predictions`
- `POST /:userId/environment`
- `PATCH /:userId/inventory`
- `GET /:userId/inventory/reminder`
- `PATCH /:userId/preferences`
- `GET /:userId/export`
- `POST /:userId/import`
- `GET /:userId/gp-report`

## Professional-Standard Next Steps
1. Data and compliance
- Move to PostgreSQL with row-level encryption and audit trails.
- Add key rotation and secret management (KMS/HSM).
- Add GDPR/CCPA export/delete workflows and consent logs.

2. Validation and reliability
- Add request schema validation (Zod), typed error envelopes, and idempotency keys.
- Add integration tests for every endpoint and prediction edge case.

3. Prediction science
- Replace heuristic model with probabilistic time-series model and confidence calibration.
- Add model versioning and explainability metadata.

4. Flow intelligence
- Integrate image pipeline (on-device first) with segmentation and clot sizing.
- Run clinical calibration and uncertainty reporting.

5. Interoperability and ecosystem
- Add standards-based export profile and wearable ingestion connectors.
