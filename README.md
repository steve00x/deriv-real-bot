# TAPA

Tap. Ride. Restock. Boda rides, online shopping and bar restocking in one app for Nairobi.

The repository is still named `deriv-real-bot`; everything in it is TAPA.

## What works now
Step 1 of the plan, accounts:
- Log in with a phone number and a 6-digit SMS code
- Location at sign-up by GPS or typed area, "Still here?" on later logins, and up to 10 saved places
- Requests to become a seller, rider, bar, distributor or influencer, decided by the right admin desk
- Admin: requests, people per area, staff logins and a log of what staff did
- Delete my account

The shop, payments, deliveries, influencer sales, rides and chats are not built yet.

## Run it
Needs Node 22 or newer. No accounts or keys are needed on your own computer: it makes a small database in `.data/`
and shows the login code on screen.

```bash
npm install
npm run dev        # http://localhost:3000
npm test
npm run typecheck
```

To be the owner locally, put `OWNER_PHONES=0712345678` in `.env.local`, then log in with that number.

## Put it online
1. Create a Postgres database, for example Supabase, and set `DATABASE_URL`.
2. Set `AUTH_SECRET`, `OWNER_PHONES`, `AT_USERNAME` and `AT_API_KEY` (see `.env.example`).
3. Run `npm run db:migrate`, then `npm run build` and `npm start`, or deploy to a host such as Vercel.

Online, login fails safely until SMS is set up. It never shows a code on screen. Host it behind a platform that sets
`x-real-ip` or `x-forwarded-for`, because the SMS limits per network rely on it.

| Folder | What it holds |
|---|---|
| `src/app` | Screens and form actions |
| `src/lib` | Rules: login, places, roles, admin |
| `migrations` | Database tables. Add a new file for each change; never edit an old one. |
| `docs/PLAN.md` | What we agreed to build, and in what order |
| `design/` | The clickable prototype. It is the design guide, not the real app. |

Never commit M-Pesa keys, passwords or customer details. Keep them in `.env.local`, which git ignores.
