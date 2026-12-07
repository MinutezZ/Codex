<<<<<<< HEAD
# Minutez Storefront

Responsive Next.js App Router storefront concept for digital connectivity plans.

## Start locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Routes

- `/` — storefront, ISP filters, plan cards, FAQs, and support entry point
- `/v2ray` — dedicated V2Ray plans and network overview
- `/v2ray/guide` — client app overview and setup walkthrough
- `/checkout?plan=dialog-zoom` — demo checkout handoff

The catalogue and payment account instructions are store-owner supplied. Card and eZ Cash gateways are not connected. Payment slips are stored privately on the server for an admin to review, and approved V2Ray links are delivered in the customer account.


## Accounts and sign-in

The sign-up and sign-in forms use the server-side `/api/auth` routes. Passwords are salted and hashed with Node's `scrypt`; opaque session tokens are stored only as hashes in an HttpOnly, SameSite cookie-backed SQLite session. The database is created at `.minutez-data/auth.sqlite` and is excluded from source control. Use Node.js 22.13 or newer (`node:sqlite` is used directly).

**Vercel production note:** this project currently writes its SQLite database and private slip files to `.minutez-data` on local disk. That is suitable only for a persistent single-instance host with a durable volume. Vercel Functions use ephemeral local storage and do not provide a shared persistent SQLite file, so do not use this backend for real orders on Vercel yet. Before accepting live payments there, migrate the database to a hosted Postgres service and slips to private object storage, then configure their credentials. Vercel documents this SQLite limitation and recommends external storage for persistent files: https://vercel.com/kb/guide/is-sqlite-supported-in-vercel

Email, SMS and automatic WhatsApp notifications, password reset, email verification, OAuth, rate limiting and direct payment gateways are not configured. Payment review, order status and configuration delivery are handled manually through the admin dashboard and customer account. Set the WhatsApp support number and customer payment instructions under Admin → Settings before launch.

## Admin setup

Create or promote the first administrator from the project folder in PowerShell:

```powershell
$env:MINUTEZ_ADMIN_EMAIL = "you@example.com"
$env:MINUTEZ_ADMIN_PASSWORD = "use-a-unique-password-at-least-12-chars"
npm run admin:create
Remove-Item Env:MINUTEZ_ADMIN_EMAIL
Remove-Item Env:MINUTEZ_ADMIN_PASSWORD
```

Sign in with that email and password, then open `/admin` (or choose Admin dashboard from the account menu). The admin can edit and hide plans, update SLT GB tier names/prices, configure payment instructions, review private slips, approve an order only after entering its V2Ray URI, reject with a customer-facing reason, manage member access, and credit or debit member wallets. Product edits update the storefront and server-side checkout prices. Customers can follow pending reviews and receive approved configuration links at `/account`.
=======
# Codex
>>>>>>> f4344ebd8e8bceea622da0a7a4e2a1c62e9043e5
