# GetBike · Pedal bicycle rentals

The web directory is independent of the original project. Use Node 22.23 or compatible newer Node with node:sqlite. Run from web.

## Local demo

    npm ci
    node local.cjs

Visit http://127.0.0.1:3211 and choose Login / Sign up. Pick Owner to submit a listing, then log out and select Admin to approve it. Use Renter to reserve it. Owners handle pickup and return. Renters can review completed trips once. Dates include both calendar days in India, with a 30-day maximum and cancellation before pickup day. Payment, refunds and revenue are simulated from reservations. No funds move.

The loopback runner renders the React page and uses the same API handler without compiling Next.js. SQLite creates cycles.db with 20 sample bikes on first run. Accounts and data are shared. Anyone with local access can select Admin. Never expose this runner or development server publicly or enter private data.

In a second terminal in web run

    npm test
    npm run check

Tests create and pause sample listings and retain trip history. They cover the HTTP workflow and use a minimal DOM stub for catalog and dashboard rendering. They do not verify browser layout. The Windows host blocked native SWC and Next failed to load the WASM fallback. The Next build is unverified.

## Next.js and Supabase staging

On a compatible host run npm run dev for Next.js on 127.0.0.1:3000. Without Supabase settings development uses the local demo. For hosted testing use an empty isolated Supabase project.

1. Apply schema.sql once in the SQL editor as the database owner. Optionally apply seed.sql once in a disposable test project. RLS denies direct client access. Server SQL requires a trusted database role with RLS bypass. Review privileges before deployment.
2. Copy .env.example to .env.local. Set DATABASE_URL to the TLS PostgreSQL pooler URI with trusted certificate chain, SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. Set SUPPORT_EMAIL if available. Keep database credentials server-only.
3. Enable email verification in Auth and configure the site URL. Register and verify an account, then log in to create its profile. An authorized database operator can assign Admin by updating profiles.role for the verified account UUID. The login cookie lasts at most one hour. Logout clears the cookie. Hosted auth and SQL are untested.
4. Run npm run check and npm run build. For a private Vercel preview select web as root, Next.js preset, Node 22 and the same environment variables. Configure Auth redirects for the preview. Keep access restricted and verify the build, permissions and workflows before sharing.

## Remaining work

The client reuses the original JS and SVG UI inside the App Router shell. No shadcn conversion, real photo uploads, map widget, payment records, webhook processing or live checkout yet. Cloudinary, Razorpay and Google Maps names in .env.example are reserved only. Adding keys does not activate services. Future setup requires restricted Maps credentials, signed Cloudinary uploads and Razorpay test credentials with verified webhooks.

Before launch add lender verification, profile management, password recovery, session refresh and revocation, rate limits, atomic moderation logs, maintenance scheduling, timed holds, hourly pricing, receipts, analytics, contact forms and reviewed policies. Test hosted concurrency, account suspension, mobile accessibility and browser workflows. This build is for development only.
