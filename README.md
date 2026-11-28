# Everything by Whunmie

Online store (Next.js and Supabase) for kitchen appliances, home appliances and home decor, with client accounts,
bank-transfer payment approval, an admin panel and live chat.

## Run it

The shop's data lives in a Supabase (Postgres) database. Setting it up takes about ten minutes.

**1. Create the database**

1. Sign in at [supabase.com](https://supabase.com), press _New project_, and choose a name, a region
   close to your customers (for Lagos, a European region such as London or Frankfurt is usually
   the fastest) and a database password. Save the password.
2. Press **Connect** at the top of the project and copy a connection string (see the table below).
   Put your password in place of `[YOUR-PASSWORD]`.
3. Open _Project Settings, API Keys_ and copy the **Secret key** (starts with `sb_secret_`) and the
   project URL (_Project Settings, Data API_). These are for file uploads.

| Where the site will run                    | Connection string to use                            |
| ------------------------------------------ | --------------------------------------------------- |
| Your computer, a VPS, Railway or Render    | _Session pooler_ (port 5432) or _Direct connection_ |
| Vercel, Netlify or another serverless host | _Transaction pooler_ (port 6543)                    |

**2. Set up the project**

```bash
npm install
cp .env.example .env.local   # fill in AUTH_SECRET, DATABASE_URL, SUPABASE_URL, SUPABASE_SECRET_KEY, ADMIN_EMAIL, ADMIN_PASSWORD, OPENAI_API_KEY
npm run db:migrate           # creates the tables and the private storage bucket
npm run db:seed              # creates the admin account and 16 sample products
npm run dev                  # http://localhost:3000
```

`db:migrate` and `db:seed` are safe to run again. Log in at `/login`; the admin is sent to `/admin`.
Once seeded, you can delete `ADMIN_PASSWORD` from `.env.local`. Add `-- --no-products` to
`npm run db:seed` if you do not want the sample products.

**Security.** Every table has Row Level Security switched on with no public policies, so the
Supabase public API cannot read or change shop data. Only this server, using your connection string,
can. Keep `DATABASE_URL` and `SUPABASE_SECRET_KEY` private: never commit `.env.local`, never use them
in browser code. If either leaks, reset it in the Supabase dashboard.

**Password recovery.** Apply migrations with `npm run db:migrate`, then configure `APP_URL`,
`RESEND_API_KEY` and a verified `RESEND_FROM_EMAIL` in the server environment. Reset links expire
after 30 minutes and can only be used once. `onboarding@resend.dev` is suitable for testing only
with the email address verified in your Resend account; use a verified sender domain in production.
For production, set `APP_URL` to the site's HTTPS URL.

**First thing to do as admin:** open _Store settings_ and enter the real bank name, account
name and account number. Clients see these on the payment page.

## How an order flows

1. Client signs up, adds products to the cart and checks out (`/checkout`).
2. The order appears in _Admin → Orders_ as "Waiting for Whunmie to accept".
3. Client is sent to `/pay/<order>`: bank details, then "I have paid" with the name on the
   account and an optional receipt.
4. Admin opens the order, sees the receipt, and presses **Confirm payment**
   (or **Money not received** with a reason).
5. The client's payment page and order page update by themselves to **Payment approved**.
6. Admin marks the order out for delivery, then delivered.

## Chat

Clients use _Messages_ in their dashboard; the admin replies from _Admin → Messages_. Unread
counts show as badges in both menus.

**Files and images.** Either side can attach a picture or file with the paperclip button, by
pasting an image, or by dragging a file onto the chat. Allowed: JPG, PNG, WebP, GIF, PDF, Word
(.docx) and Excel (.xlsx), up to 8 MB. Files are checked by their real contents (not just the
name) and can only be opened by the client in that conversation and the admin. Pictures open in
the browser; documents always download.

**Away replies.** When a client writes while Whunmie is away, they get her away message straight
away, shown as an "Automatic reply". Whunmie counts as away when any of these is true:

- she pressed **Set me as away** on the Messages page (and **I am back** reverses it),
- it is outside her opening hours (optional, set in _Store settings_, Lagos time),
- the admin area has not been open in a visible browser tab for 10 minutes.

A client gets the away message once, then not again for 6 hours unless Whunmie has written to them
in between. Clients also see "Whunmie is online" or "Whunmie is away right now" above the chat.

Edit the message, hours and on/off switch in _Admin → Store settings → Chat and away messages_.

Note: "active" is judged by whether the admin area is open, so for the best result keep it open
in a tab while you are working, or use **Set me as away** when you step out.
Unread counts show as badges in both menus.

**AI chat replies.** Set `OPENAI_API_KEY` to enable an AI assistant to answer text messages before
Whunmie replies. The assistant is identified in the conversation and avoids making claims about
specific orders, payment confirmations, or unverified product availability. `OPENAI_MODEL` is
optional and defaults to `gpt-4o-mini`.

**WhatsApp alerts.** The app can send alerts to `07072159977` when an order is placed or a customer
message arrives. Configure `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` from Meta's
WhatsApp Cloud API, plus an approved one-variable message template named by
`WHATSAPP_ALERT_TEMPLATE` (defaults in `.env.example`). The receiving number must opt in to these
business notifications. Alerts are best-effort and will not interrupt checkout or chat if WhatsApp
is unavailable.

## Pages

Public: `/`, `/shop`, `/product/[slug]`, `/cart`, `/login`, `/signup`
Client: `/checkout`, `/pay/[id]`, `/dashboard`, `/dashboard/orders`, `/dashboard/chat`, `/dashboard/profile`
Admin: `/admin`, `/admin/orders`, `/admin/products`, `/admin/chat`, `/admin/settings`, `/admin/profile`

## Deploying

- Set `AUTH_SECRET`, `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in the host's environment
  settings. Run `npm run db:migrate` and `npm run db:seed` once from your own computer (with the same
  values in `.env.local`) before the first visit.
- Because data and files are in Supabase, the site works on serverless hosts such as Vercel too, with
  no disk to keep. On those hosts use the _Transaction pooler_ connection string.
- Back up from the Supabase dashboard (_Database, Backups_; free projects can also export with `pg_dump`).
  Free projects pause after a week without activity, so upgrade before taking real orders.
- Run behind HTTPS (hosts do this for you).
- Uploaded files are private. They are only served through `/api/files/<name>` to the client who owns
  them and the admin.

## Good next steps

- Add Paystack/Flutterwave for automatic payment confirmation.
- Email or WhatsApp alerts to Whunmie for new orders and messages.
