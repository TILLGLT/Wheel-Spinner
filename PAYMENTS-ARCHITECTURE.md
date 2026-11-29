# Provider-independent payments: implementation specification

**Status:** Planned, not live. Do not enable checkout until provider onboarding, webhook verification, and purchase restore tests are complete.

## Key requirements
- T-I-L is a discovery/navigation hub; My Birthdays and Wheel Spinner are separate sites and separate products.
- The backend—not a URL, localStorage flag, screenshot, or front-end parameter—determines paid status.
- Do not require customers to keep the same browser to restore access.
- Keep customer/subscription IDs in our own exportable database. Never expose payment secrets to frontend JavaScript.
- A merchant of record handles applicable transaction taxes for the transactions it processes; business income taxes remain the LLC's responsibility.

## Recommended database
- Customer: internal UUID, verified email, created_at.
- Purchase: UUID, customer ID, application ID, provider name, provider transaction/subscription identifiers, amount, currency, payment status, period_end.
- Entitlement: customer ID + application ID, free/pro, active_from, valid_until, source purchase ID.
- Webhook event: unique provider event ID, received_at, processed_at, processing status.
- Introductory offer: atomic count of confirmed purchases (first 500), unique purchase reference, eligibility and consent record.

## Proposed endpoints (NOT YET DEPLOYED)
- GET /api/entitlements/me: authenticated; return server-verified access by application.
- POST /api/checkout: authenticated; backend picks fixed products and creates hosted provider checkout.
- POST /api/billing-portal: authenticated; portal URL tied to server-side customer ID.
- POST /api/webhooks/{provider}: validate signature against raw body; idempotently reconcile purchases, renewals, refunds and disputes.
- POST /api/purchases/restore: verified customer identity and provider purchase validation, no session-ID-only grant.

## Safe user journey
Sign in -> begin hosted checkout -> provider payment -> verified signed webhook -> backend confirms transaction -> grant entitlement -> browser rechecks status. A return URL alone must never activate Pro.

## Security and migration
- Environment secrets only on the backend; separate test/live credentials.
- Authenticated sessions, CSRF protection, strict redirect allowlist, rate limits and webhook replay prevention.
- Existing Wheel Spinner TierContext has a legacy Stripe-specific path. Keep the existing record until actual purchasers can be audited; **new purchases stay disabled**.
- Preserve all My Birthdays IndexedDB records and local backup/import access during future migration.
- Before enabling: test fake success redirect, duplicate webhooks, failed renewals, refunds, customer A/B isolation, 12-month intro followed by consented monthly billing, and restore on a new device.

Provider remains unselected. This file documents the adapter boundary without claiming payment processing is implemented.