# Wheel Spinner — Standalone
Clean standalone rebuild recovered from the Replit project.

## Architecture
- React + Vite static app
- Wheel state, history and saved wheels: browser localStorage
- Share links: URL-encoded wheel state (no database)
- No Replit services
- No Clerk/authentication
- No PostgreSQL
- Stripe is the only external service required for Pro checkout and billing

## Cloudflare Pages
Build command: `npm run build`
Build output: `dist`

Set these encrypted environment variables/secrets in Cloudflare:
- `STRIPE_SECRET_KEY`
- `STRIPE_PRICE_ID`

Never place the Stripe secret key in frontend/Vite variables or commit it to GitHub.

## Stripe flow
Cloudflare Pages Functions under `/functions/api` create Checkout sessions, verify the returned session/subscription, and create Stripe Billing Portal sessions. The browser stores only the Checkout session ID as the local entitlement reference; Stripe remains the source of truth for subscription status.

<!-- Deployment trigger: Cloudflare Pages configuration verified. -->
