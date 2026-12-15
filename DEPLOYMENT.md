# Deployment checklist

## 1. Prepare Supabase

1. Create a Supabase project.
2. Run [`supabase/schema.sql`](./supabase/schema.sql) for a new project, or apply the migration in `supabase/migrations/` to an existing project.
3. Verify RLS is enabled on every `meg_*` table. The app uses its signed admin cookie plus a server-side service-role key; do not add anonymous read/write policies.
4. Copy the project URL and add a server-only credential. This app's sync routes run on the server;
   the browser does not connect to Supabase directly.

## 2. Configure Vercel

Import the repository into Vercel and add these environment variables for Production,
Preview, and Development as appropriate:

```text
ADMIN_EMAIL
ADMIN_PASSWORD
AUTH_SECRET
NEXT_PUBLIC_SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
SUPABASE_URL
SUPABASE_SECRET_KEY
POSTGRES_URL
POSTGRES_URL_NON_POOLING
GMAIL_USER
GMAIL_APP_PASSWORD
```

Use a long random value for `AUTH_SECRET` and a unique password for `ADMIN_PASSWORD`.
Set either `NEXT_PUBLIC_SUPABASE_URL` or `SUPABASE_URL`, and either
`SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_SECRET_KEY`. Both credential names are supported by
the server adapter. Keep the secret key and Gmail credentials server-only. The `NEXT_PUBLIC_`
prefix is only used for the project URL; never use it for a database secret. The Supabase anon or
publishable key is not used by this app's current server-mediated sync routes.
`POSTGRES_URL` or `POSTGRES_URL_NON_POOLING` is required for schema repair and full database reset.
Keep it server-only.

For local development, put the same project URL and a server-only key in `.env.local`. Without
both values, the app deliberately stays in local-only mode, so records entered there cannot sync
to another device. To see the same shop data on a phone and laptop, both must open the same
deployed app URL and the same Supabase project; sign in to Admin on each device for POS records.
The public catalog refreshes automatically while open, and Admin data syncs in the background.
After a full reset, each device clears its old local cache on its next sync so it cannot restore
pre-reset products or transactions. A small server-side sync epoch is retained as control metadata.

Public online order saving and cross-device repair/bill tracking return a clear unavailable
response until the Supabase URL, server-only key, and schema are configured.
The WhatsApp inquiry path does not imply that an order was saved or a payment was made.

## 3. Build verification

Run locally before deploying:

```bash
npm ci
npm run lint
npm test
npm run build
```

## 4. First production smoke test

After deployment:

1. Open the public catalog.
2. Add a product to the public cart.
3. Submit an order and confirm it appears in Admin > Online Orders.
4. Sign in with the configured admin credentials.
5. Create a test invoice with a small quantity.
6. Confirm stock decreases exactly once.
7. Test a split Cash + UPI payment.
8. Confirm the daily Galla totals.
9. Download a backup.
10. Verify public orders appear in Admin > Online Orders from a second browser/device.
11. Verify tracking with the repair token/bill reference and the exact customer mobile number.
12. Test cloud sync only after checking the Supabase tables and RLS behavior.
13. Remove any test records before handing over the system.

## 5. Operational safety

- Keep a regular downloaded backup.
- Never expose `ADMIN_PASSWORD`, `AUTH_SECRET`, Gmail app passwords, or Supabase service keys.
- Do not enable anonymous Supabase writes for business tables.
- Verify email and WhatsApp delivery separately from invoice creation.
- Tax is disabled; do not represent generated receipts as GST invoices.
