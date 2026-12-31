# True Bowling Tournaments web app

Colors and type follow the current truebowlingtournaments.com page: deep navy, bright yellow and Montserrat.

Registration, online payment, an admin dashboard and live scoring for youth scholarship tournaments and Junior Gold qualifiers, built for www.truebowlingtournaments.com.

## What it does

**Landing page.** Visitors choose Youth Tournaments or Adult Tournaments, and each page shows that category's information and events.

**Adult Tournaments**
- Its own page listing adult events. Adults sign up and add themselves as the bowler.
- Bowlers under 18 on the first day of the event can enter when the tournament allows it: a parent or guardian reads the youth waiver on the registration page, checks the box and types their full name. The name, time and exact waiver wording are saved with the entry and shown to you in the entries list and the spreadsheet download.
- Each adult tournament can turn youth entries off and can use its own waiver wording. The built-in wording is a draft for you to review, ideally with a lawyer.

**For families**
- One account per family. The parent or guardian signs up (18 and older) and adds each bowler. Kids never get their own logins.
- Bowler profile: name, Youth or Adult, and entering average. Youth bowlers also give a date of birth, Boys or Girls, and a USBC ID (SMART scholarship money is tied to it). Adults give Male or Female; no birthday is asked for, and the USBC ID is optional. Nothing else (no home address, school or ID numbers).
- Browse tournaments, see spots left, register several bowlers at once, and pay with Venmo, Cash App or Zelle (or a card through Stripe, if you ever turn it on). The age division is suggested from the bowler's age on August 1, the way USBC youth ages work.
- Venmo, Cash App and Zelle: the family gets a payment code like TBT-7K3QX, your handle, the exact amount and a button to open the app. They put the code in the payment note. The spot is held for 3 days (you can change this).
- A public entry list for each event: every registered bowler by division (full names for signed-in visitors, first name and last initial for everyone else), marked Paid or Unpaid. Cancelled and refunded entries drop off.
- Tournament stats on each family's account page: every bowler's tournament average across all games bowled at your events, plus tournaments entered, games and high game, with a line for each tournament.
- "My account" shows every entry and its payment status, with a Pay now button for anything unpaid.
- Password reset by email.

**For you (admin)**
- Dashboard with paid entries, money collected, families and bowlers across all tournaments.
- Create and edit tournaments: dates, center, fee, spots, games, divisions, scholarship and Junior Gold wording, registration deadline, status (draft, open, closed, completed), and a flyer picture that shows on the tournament page.
- Entries per tournament with filters, parent contact details, squad and lane assignment.
- A "Waiting on Venmo, Cash App, Zelle" list and a search box: type the code from the payment note and mark the whole order paid in one step. You also get an email each time a family chooses one of these, with the code and amount to watch for.
- Mark walk-in payments as cash, check or free entry; cancel; record refunds (you send the money back in the app).
- Download entries as a spreadsheet (CSV).
- Families and bowlers list with search.

**Other tournaments**
- A public Other Tournaments page with links to events run by other organizers in PA, NJ and DE, filterable by state. Past events drop off by themselves.
- You add, edit and remove them in Admin → Other tournaments.

**Scorekeeper dashboard**
- A separate, limited dashboard for scorekeepers at /scorekeeper: pick an event, enter or fix final game scores, and see paid bowlers' names, divisions, squads and lanes.
- Scorekeepers can't see payments, money, payment codes or parents' contact details, and can't change tournaments, entries, squads or lanes or download spreadsheets.
- You add or remove scorekeepers in Admin → Scorekeepers, by the email on their account (they create a normal account first). You can use the scorekeeper view too.

**Live scoring (final game scores)**
- Score entry for you or a scorekeeper on a phone, tablet or laptop: type each bowler's final score for each game. Filter by division or search by name or lane.
- USBC Consent Form: youth bowlers in an adult event sign the official form on screen after registering (with a parent or guardian if under 18). The filled-in PDF is saved, admins are emailed, and the entries list shows Signed or Not signed. Paper forms can be marked as received.
- Test events: check Test event on a tournament and only admins can see it, register, score and sign forms. Test scores and payments stay out of averages and totals.
- Live video: paste a Facebook Live or YouTube link in Admin → Live streams (or on the tournament's admin page). It plays for everyone, signed in or not, on the Watch live page and beside the live scores. The Facebook video must be public.
- The Watch live page (`/finals`) has its own address, `finals.truebowlingtournaments.com`, and shows only tournaments with a stream. A stream drops off when the event is marked completed, or two days after its last day.
- Public live page per tournament: standings by division with each game's score, total and average. Refreshes every 20 seconds, no reload needed.
- Live scores have their own address, `livescoring.truebowlingtournaments.com`: the front page lists every event, and `/<event>` is that event's live page. Old live links lead there. Test events and score entry stay on the main site, where sign-in is.
- The yearly Allan Feid Sr. Memorial has its own pages, `livescoring.truebowlingtournaments.com/af-sr-memorial` and `finals.truebowlingtournaments.com/af-sr-memorial`, linked to each other. They show the date until the event is posted in Admin, then pick up its scores and video by themselves (matched by name, see `lib/annual.ts`).
- Each tournament sets its own format (for example "6 games scratch") and divisions. Age divisions such as U12, U15, U18, U20 can be split into boys and girls or kept together; an event without divisions uses one, such as Open. The registration page suggests each bowler's age division from their age on August 1.
- Bowlers show as first name and last initial on the public page, since most are minors.

## How it's built

Next.js (React) with a SQLite-compatible database (libSQL). Payments by Venmo, Cash App and Zelle are matched by payment code; Stripe card payments are built in but stay off unless you add Stripe keys.

Why not inside Squarespace or Google Sites: those site builders can't run an app's own code (accounts, a database, live scoring), so the app runs on a small host and your domain points to it.

```
app/          pages and server actions
  admin/      admin dashboard, tournaments, entries, scoring
  api/        Stripe webhook, live scores feed, score saving
components/   shared pieces (forms, live board, scoring console)
lib/          database, sign-in, payments, scoring rules
scripts/      demo data
tests/        scoring tests
```

## Try it on your computer

You need Node.js 22.18 or newer.

```bash
npm install
cp .env.example .env.local      # then set ADMIN_EMAILS=director@example.com
npm run seed                    # sample tournaments, families and scores
npm run dev                     # open http://localhost:3000
```

Sign in as `director@example.com` / `demo-password` for the admin side, or `dana@example.com` / `demo-password` as a parent. Add sample `VENMO_HANDLE`, `CASHAPP_CASHTAG` or `ZELLE_RECIPIENT` values to try those options. With no payment settings at all, a clearly labelled test card checkout appears so you can click through; it never appears on the live site.

Run the tests with `npm test`.

## Going live

Your domain is registered with Squarespace (it came over from Google Domains), and the current page is on Google Sites. Squarespace stays where the domain lives; only its DNS records change.

1. **Payment handles.** Decide which of Venmo, Cash App and Zelle to take and put your handles in the settings (step 5). Personal or business accounts both work with the app. Venmo says personal profiles may receive payment for goods or services only when the sender tags it as a purchase (which takes a seller fee) or the account is a business profile; check Cash App's and your bank's terms for their rules too. Zelle payments generally can't be cancelled, so double-check amounts before refunding. Your handles are shown to signed-in families at checkout.
2. **Code on GitHub.** Create a private repository and upload this folder (leave out `node_modules`, `.next`, `local.db` and `.env.local`).
3. **Database.** Create a database at Turso (turso.tech). Its free plan includes 5 GB. Copy the database URL (`libsql://…`) and an auth token.
4. **Hosting.** The site is moving from Vercel to Netlify's free plan (project `true-bowling-tournaments`), which allows business sites. `netlify.toml` holds the build settings. The plan has 300 credits a month as a hard limit, and the site pauses when they run out: a production deploy costs 15, 1 GB of traffic 20, 10,000 requests 2, and an hour of server time 10. So **a push to `main` goes live on Netlify only when its commit message contains `[deploy]`**. Changed settings also need a new deploy. In Netlify, the settings are under Manage, then Keys and secrets. The switch also has to move `livescoring.` and `finals.truebowlingtournaments.com`, not only the main address.
5. **Settings.** In the host's environment variables, enter everything from `.env.example`:
   - `SITE_URL=https://www.truebowlingtournaments.com`
   - `LIVE_SCORING_URL=https://livescoring.truebowlingtournaments.com`, only once that address opens the site (step 7)
   - `SESSION_SECRET` = a long random string (`openssl rand -base64 48`)
   - `ADMIN_EMAILS` = your email (sign up with it to get the admin dashboard)
   - `DATABASE_URL`, `DATABASE_AUTH_TOKEN` from Turso
   - `VENMO_HANDLE`, `CASHAPP_CASHTAG`, `ZELLE_RECIPIENT`, `ZELLE_NAME` for the options you take
6. **Email.** Create a Resend account (resend.com), verify the domain, and set `RESEND_API_KEY`. This sends password resets, payment instructions to families, and your "new entry to watch for" emails.
7. **Domain.** In the host's domain settings, add `www.truebowlingtournaments.com`, `truebowlingtournaments.com`, `livescoring.truebowlingtournaments.com` and `finals.truebowlingtournaments.com`. Then, in Squarespace's domain dashboard, open the domain's DNS settings, remove the Google Sites records, and add the records the host shows. Keep every other record, such as the ones for Resend. Changes can take up to 48 hours. If you'd rather keep a separate main site, use a subdomain such as `register.truebowlingtournaments.com` instead.
8. **Card payments later (optional).** Add `STRIPE_SECRET_KEY` and a webhook at `https://www.truebowlingtournaments.com/api/stripe/webhook` (events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`) with its secret in `STRIPE_WEBHOOK_SECRET`. Stripe can also take Cash App Pay with automatic matching, turned on in Stripe's payment method settings.

## Data and privacy notes

- Only adults hold accounts; bowlers under 18 are profiles a parent manages, with a parent consent box on every registration (time-stamped on the entry).
- Passwords are stored as bcrypt hashes. Sessions are signed, http-only cookies.
- No card or bank details are collected. Venmo, Cash App and Zelle payments happen in those apps; card payments, if turned on, happen on Stripe's page.
- Entry lists show full names only to signed-in visitors, and the registration page tells parents so. Public live scores show first name and last initial only.
- Add a privacy policy and your tournament rules and refund policy before going live; the consent box refers to them.
