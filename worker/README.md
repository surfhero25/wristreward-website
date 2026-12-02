# WristReward waitlist Worker

This Worker receives `POST /api/waitlist` and writes one JSON record per signup to the `WAITLIST_EMAILS` Cloudflare KV binding. Each record uses a random `waitlist:<uuid>` key, so concurrent signups do not contend for KV's per-key write rate. It stores the normalized email address and submission timestamp only.

## Required setup before it can go live

1. In David's Cloudflare account, create a KV namespace for waitlist addresses. Confirm it is available on the free plan before proceeding; do not upgrade or accept a charge.
2. Replace the all-zero `id` in `wrangler.jsonc` with that namespace ID. Do not commit credentials.
3. Optionally create a free Cloudflare Turnstile widget for `wristreward.com`, add its public site key to the form, and add its secret later with `wrangler secret put TURNSTILE_SECRET`. The Worker already verifies a token when that secret exists. The honeypot remains active even without Turnstile.
4. After David explicitly approves deployment, deploy the Worker from this directory with `wrangler deploy`. This repository intentionally does not deploy it.
5. Add a Cloudflare Worker route for `wristreward.com/api/waitlist*` to this Worker. The static GitHub Pages site submits to that relative endpoint. Adding a route is required because this is not a Cloudflare Pages project.
6. Test a signup on the live site, confirm the thank-you message appears, and inspect the KV namespace to verify exactly one stored record.

Until steps 4 and 5 are complete, the form displays an error instead of silently losing an email address.
