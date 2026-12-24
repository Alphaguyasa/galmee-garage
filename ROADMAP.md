# ROADMAP: Galmee Garage

Build order: M-next first, then M-after, then the remaining open items below.

## M-polish: everyday details

- [x] The pay-back day on a job left on credit is picked in the Ethiopian calendar (day, month, year) instead of a Gregorian date box
- [x] Long part names wrap on the parts list and the car page instead of being cut off, and no longer make a phone screen scroll sideways

## M-next: Tier 1 close-out

- [x] Job invoice/receipt layout (parts and labour lines, 80 mm)
- [x] Print and reprint from the job card
- [x] "Ready" SMS to the customer when the job status becomes ready (queued with the amount due; sent once the SMS sender is live)

## Customer status link

- [x] Courtesy status link: a private link per job that the customer opens on any phone, no login (received, in repair, waiting for parts, ready, handed over; amount due once ready; can be switched off; stops showing 14 days after hand-over)

## M-after: Tier 2 and 3

- [x] Reports screen (labour vs parts revenue, today / this Ethiopian month) with CSV
- [x] Offline queue for job payments
- [x] Parts stock on the shared items and stock (receive, deduct when a part is added to a job)
- [x] A page for each part: change its price or details, correct the stock after counting the shelf (with the reason), stop using it, and see every movement with the job, the person and the day
- [x] Reorder-level low-stock list
- [x] Parts that will run out within two weeks at the pace they go onto jobs (last 90 days) are flagged with the figures behind it and join the "to buy" list, soonest first
- [x] The "to buy" list as a message to a seller, with suggested quantities that can be changed before it goes out; shared to Telegram or copied
- [x] Staff invite
- [x] Per-mechanic labour report
- [x] Mechanic pay sheet: each mechanic's labour lines in the period and, at the share the owner types in, what each one is owed; labour with no mechanic shown apart; printable
- [x] Service-due reminders (by km or months) queued as SMS: plan per car on its page, the service-due list and the send button; a car counts as due by date or by its newest odometer reading, whichever comes first
- [x] Export all tenant data to Excel
- [x] Car page: how far the car is driven a month and its estimated km today, from the odometer readings on its job cards; the service plan says in about how many months the km service falls due
- [x] Service due list: each car's km service estimated from its odometer readings; cars probably past it are listed with the due ones and get a reminder SMS from the garage's phone

Not planned for now: vehicle photos, and saved quotes (estimates are on the job card, proformas are printed). The demo data loader is finished.

## Daily habits

- [x] Morning yard board on the home screen: cars in the yard grouped by status (waiting, in repair, waiting for parts, ready) with counts, oldest first, and a flag on every car in the yard more than 7 days

- [x] Evening look on the home screen (owner and manager): money collected on jobs today, cars handed over and their work, and the cars ready but not paid with what they still owe

- [x] Today's summary as a message (owner and manager): collected, cars handed over, ready but unpaid, yard count and cars over 7 days; shared to Telegram or copied for an owner who is away

- [x] Service sticker for the windscreen, printed on the 58 mm printer from a ready or handed-over job: next service date and/or km counted from this job, from the car's service plan
## Money guards

- [x] Parts margin on the job card (owner and manager only): a part sold below its buying cost or under 10% margin is flagged on its line, and the parts margin of the job is shown in birr and %
- [x] Parts margin review in Reports (owner and manager): every part line in the chosen period with its margin at today's cost, lines below cost or thin first, count of lines to check, CSV
- [x] Comebacks: a car back within 30 days of a hand-over is noted on its new job card with the earlier job, mechanic and work; Reports lists the period's comebacks and, per mechanic, cars handed over and cars back
- [x] Best-selling parts report (Reports → jobs): parts sold in the period added up per part, biggest sales first, with quantity, jobs and share; CSV
- [x] Work done most report: labour lines in the period added up per kind of work, with times, average charged, labour and share; CSV
- [x] Customer approvals: extra work the customer was asked about is written on the job card with the price, yes or no, who said it and when; agreed work goes on the job as a labour line or is tied to a line in one step, and stands on the printed invoice and in the full export
- [x] Before, during and after photos on the job card: made small on the phone, kept there until the network is back, at most 12, removed by the owner or manager only while no money was taken
- [x] Owner and manager correct a customer's name or phone and a car's plate, make, model, year, colour or note; a sold car moves to its new owner while old jobs and debts stay with the one before
- [x] Photos of earlier visits: each visit on the car's page shows how the car came in and how it left, and an open job card shows the photos of the car's last visit to compare with
- [x] Take the parts and work of any other job by its number, or from the last jobs on the same model: for services done often, in one step, at today's prices
- [x] Statement of account for a customer with several cars, on A4: every car handed over in the period with its job number and total, every payment, and the balance after each line; this month, last month or any days
- [x] Unpaid jobs, open jobs, customers and credit lines are read in full (the totals by age stopped at 200 jobs)
- [x] Discount on a job: owner or manager takes an amount off the whole bill, with the reason; shown on the job card, estimate and invoice, and in the reports
- [x] A payment recorded by mistake can be taken back by the owner or manager, with the reason; it stays on the job, crossed out, and the cash of the day and the customer's debt follow
- [x] Buying cost kept on each part line when it goes on the job, and corrected by the owner or manager for a part bought outside; the job card, the margin report and the full export use it (older lines show the part's cost today)

- [x] Agreed work that is not on the job yet is named, with its amount, before the car is marked ready or handed over
- [x] Cars not seen lately (owner and manager): cars past twice their usual time between visits or half a year, best customers first, with call and a ready SMS
- [x] Cash of the day: what each person took in and how it was paid, to hand the money over in the evening and sign; owner and manager see everyone, staff their own; any earlier day, printable
- [x] Subscription page: plan, what was paid until when, how to pay, and a note on every screen before a payment is due

## M0: Foundation (shared pattern for all Galmee products)

- [x] Next.js App Router + TS + Tailwind + shadcn/ui scaffold; `npm run build` passes
- [x] PWA manifest, icons, offline shell; installs from Android Chrome
- [x] Supabase client (`@supabase/ssr`) with `.env.example` values; middleware session refresh
- [x] Auth: sign up, log in, log out; after first signup call `create_tenant` (vertical `garage`)
- [x] next-intl with `am`, `om`, `en`; language switcher; Ethiopic-friendly font (Noto Sans Ethiopic)
- [x] Ethiopian calendar date display helper + tests
- [x] App shell: bottom navigation on mobile, sidebar on desktop, tenant name and logo
- [x] Staff management (owner only): invite staff, set role
- [x] Generated Supabase TypeScript types committed

## M1: Core screens

- [x] Customers: list, search by name/phone, detail with balance
- [x] Customers list filter "Owing": only customers with a balance, biggest first, with the count and total
- [x] Customer page (owner and manager): jobs handed over, billed in all, first and last visit
- [x] Suggested credit ceiling on the customer page (owner and manager): what the customer demonstrably repays in a month, from this garage's own credit book (90 days of history and 3 repayments in 6 months at least); a guide only, never blocks a job
- [x] Payment reminder from the customer page: a polite message with the open balance and plates, sent from the garage's own phone by SMS or shared to Telegram, or copied
- [x] Items and stock (if this product uses stock): list, add, receive stock
- [x] Payments and credit: record payment, credit statement
- [x] Reports: today / this week / this Ethiopian month; export CSV
- [x] Offline queue for the main money action with sync status indicator (job payments)

## M2: Galmee Garage features

- [x] Job card (vehicle, plate, complaint, mechanic, parts, labour)
- [x] Same as last time: an open job offers the parts and work of the car's last visit, ticked, added in one step at today's price; parts short in stock say so and work already on the job is left out
- [x] Garages with hundreds of parts: every part can be put on a job (the list stopped at 300), found on the job card by typing part of the name or the code; the parts list opens 100 at a time
- [x] Job card warns when its odometer reading is below the car's earlier reading (usually a typo), with a link to that job
- [x] Adding labour suggests the garage's usual lines (used twice or more, most used first) and fills the amount charged last time; it can still be changed
- [x] Vehicle history by plate
- [x] Search box on the home screen also finds a job by the number on its paper ticket
- [x] Parts fitted to a car: every part once with the last time it went on, the km then, about how many km ago, and how many times
- [x] Printable service history of a car for its owner (every finished job oldest first: date, km, work, parts; no prices)
- [x] Estimate for the customer from an open job: parts and labour so far, estimated total, deposit paid and what is left, a line to sign; printed on 80 mm or sent as a message (SMS, Telegram, copy)
- [x] Work sheet for the mechanic from an open job: car, km, complaint, work and parts so far, no prices or phone, blank lines for what was found and done and a signature line; printable
- [x] Parts stock and sales
- [x] Mechanic work list
- [x] Work list per mechanic in yard order (waiting, in repair, waiting for parts, ready), oldest first, with a count per mechanic and cars in the yard more than 7 days flagged
- [x] Unpaid jobs
- [x] Unpaid jobs past the pay date agreed at hand-over are flagged with that date, with a count and total at the top; the job card shows the agreed date too
- [x] Unpaid jobs by age (up to 30, 31 to 60, 61 to 90, over 90 days owed), oldest debt first, debts older than a month flagged
- [x] Migration: gr_vehicles
- [x] Migration: gr_mechanics
- [x] Migration: gr_job_cards
- [x] Migration: gr_job_parts
- [x] Migration: gr_job_labour
- [x] Parts used on a job leave stock (reuse core stock tables / `record_sale` pattern)
- [x] Job total = parts + labour; unpaid balance to core `credit_ledger`

## M3: Notifications

- [x] SMS to customer when the car is ready, with amount due
- [x] Until the automatic SMS goes out: a ready job offers the "car is ready" message with the amount due, sent by SMS from the garage's phone, shared to Telegram or copied
- [ ] Edge Function reads `notifications` queue and sends (needs AfroMessage/Telegram keys: ask in the decision log)

## M4: Demo ready

- [ ] Demo tenant "Galmee Garage Demo" (seed function `gr_load_demo_data` ready and tested; the tenant itself is created with the demo login) with data: 40 vehicles with Ethiopian plate formats, 80 parts, 2 months of job cards
- [ ] Demo login documented in the decision log for Alpha (password set by Alpha, never committed)
- [x] The main action works in airplane mode: the screen opens cold from its kept copy, a payment on a job waits on the phone and is recorded once when the internet is back (checked in a real browser at phone size with the network cut)
- [ ] Amharic and Afaan Oromo text reviewed list in the decision log for Alpha (native speaker)

## M5: Client ready

- [ ] Receipt printing (58/80 mm thermal) and Telegram receipt (80 mm job invoice done; invoice sent as a text message from the garage's phone by SMS or Telegram done; automatic Telegram copy from the garage's bot open)
- [x] Job invoice as a text message from the invoice screen: car, km, parts and labour lines (long jobs summarised), totals and balance; sent by SMS to the customer's number, shared to Telegram, or copied
- [x] Data import from Excel/CSV: parts list (name, code, unit, price, cost, reorder level, opening stock; header in English, Amharic or Afaan Oromo; parts already in the list are skipped)
- [x] Data import from Excel/CSV: cars and their owners
- [x] Lifts and bays: added in Setup, booked by the hour for a car or other work, free time per bay, no double booking; bookings shown on the job card
- [x] Next free time on the lifts: say how long the job takes, get the first fitting time on each of the coming days on whichever bay is free, tap it to book
- [x] Demo garage reset to its starting state from Setup (owner of the demo garage only)
- [x] Export all tenant data to Excel
- [x] Error monitoring hook (Sentry, DSN via env)
- [x] README: setup, env vars, deploy steps

## Q: Quality and security baseline (do these inside M0 and M1, not after)

- [x] `docs/DESIGN.md` written per the frontend guidelines (palette, type with Ethiopic support, layout wireframes, reviewed against generic defaults)
- [x] Tailwind theme tokens and `next/font` fonts from DESIGN.md
- [x] `server-only` Data Access Layer in `src/server/dal/`; every Server Action validates with zod and re-checks auth + role
- [x] Security headers and CSP with nonce (the security guidelines section 5)
- [x] Cross-tenant RLS test extended to this product's tables and passing
- [x] Playwright screenshot script for 360 px and 1280 px
- [x] `npm audit` clean, Dependabot active
- [x] Self-audit (the security guidelines section 9) recorded in the dev log
- [x] Public "Your data and Galmee" page (`/trust`, am/om/en): whose data it is, who sees it, payments that cannot be edited, job payments without network, leaving with your data, how to report a problem; each sentence is shown only when the feature behind it has shipped here (claims checklist checked by tests). `/.well-known/security.txt`; link on the login and sign-up pages
- [x] Screen theme: Light, Dark or follow the phone (at the end of home on a phone, in the side bar on wide screens); kept per browser and painted by the server, so there is no flash; dark colours pass WCAG AA (contrast test, and axe in both themes in the screenshots script)
- [x] The phone's address bar follows the chosen screen theme (the header colour in light and in dark, both with media queries when following the phone)

## M-offline: a phone that opens anywhere, and a phone that is shared

- [x] Every screen a person opened by tapping also opens without a network, with its scripts, and so do the job cards of the cars in the yard, even if nobody opened them; until now only a screen loaded whole was kept, so a tapped one could answer "no internet" during a power cut
- [x] Log out removes the kept screens from the phone, also those of anyone who was logged in there before, and waits until everything recorded without a network is sent, so it never goes out under the next person's name
- [x] A broken connection never throws away what was typed in a form: the text stays, and the screen says whether it was sent or may already be saved

## M-counter: the customer at the counter and on the phone

- [x] A paper for the customer when the car stays: what was asked for, km, fuel, what was in the car, scratches, both signatures, and a code to follow the repair
- [x] Messages to send today: cars that are ready, unpaid work per customer, service that is due; each opens in the SMS app of the garage's phone with the number and the words filled in, and the list remembers which were opened
- [x] A payment on a job: all that is open in one tap, and the change to give back for cash
- [x] A form that is refused (a part out of stock, a wrong phone) keeps what was typed; a second part or job from a page kept on the phone is never taken for the first one
- [x] A customer with several unpaid jobs pays them in one go: the oldest first, with the division shown before it is recorded; without a connection it waits on the phone

## M-office: papers for offices and the accountant

- [x] A proforma for an insurance, an office or an NGO: from a job card with its parts and work, or empty with the garage's own prices to pick from; VAT left out, added or already in the price, valid for some days, TIN and conditions remembered; on A4 in any of the three languages, as PDF or as text
- [x] Reports, the mechanics' pay sheet and comebacks for any earlier Ethiopian month, not only the last days
- [x] The days of a report for the accountant as an Excel file: cars, labour and parts beside the money that came in by way of paying, and every payment with its job and plate, money taken back as minus

## M-shelf: the parts store in order

- [x] Count the whole shelf on the phone: part after part without showing what the book says, kept for three days; at the end the differences with what is missing in birr, saved together, and a part that went onto a job meanwhile is asked for again

## M-drawer: money that leaves the drawer without a sale

- [x] Expenses, what the owner took, what went to the bank and change put in are written down when they happen; a wrong one is struck out with a reason; expenses of the month by kind for owner and manager
- [x] The cash of the day takes them off in one figure and says how it was worked out, per person too, also on the printed closing sheet; everybody who only sees their own money sees their own moves
- [x] In the Excel export

## M-language: the customer reads it in his own language

- [x] Invoice, estimate, paper for a car that stays, sticker, statement, proforma and messages in the customer's language, whatever the screen is in; the phone remembers the choice
- [x] The page behind the status link opens in the language it was sent in and can be read in all three
- [x] Customers with a lift booked for tomorrow are on the list of messages
- [x] A mechanic's name or phone and the name of a lift can be corrected

## M-promise: ready when it was promised

- [ ] The day and hour a car was promised for stand on the job card; cars due today or late come first on the yard board, customers who wait get a message, and the page behind the status link says when to expect the car. The screens are ready and appear once the change is in the database
- [x] The statement of a customer with several cars can carry the parts and the work of each car, as one bill for the month

## M-shops: what the garage owes for parts

- [ ] The shops parts are bought from, each with its book: parts taken on credit with the day to pay, payments, and what is owed after each line; whom to pay first stands on top, and cash that came out of the drawer is taken off the cash of the day. The screens are ready and appear once the change is in the database
