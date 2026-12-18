# Explore Logistics Inc — website

Website for Explore Logistics Inc, a Reno, NV dry van & reefer carrier (USDOT 3866873 · MC-1414455).
Static pages (no build step) plus a Node backend that emails form submissions through Gmail SMTP.

## Run locally
Needs Node 22.9+.

    npm install
    cp .env.example .env     # fill in the Gmail values
    npm run check:email      # tests the Gmail login, sends nothing
    npm run dev              # http://localhost:3000
    npm test

## Layout
- `public/` — the pages, styles, scripts and images
- `api/submit.js` — `POST /api/submit`, a Vercel function: validates a submission and emails it
- `lib/mailer.js` — Gmail SMTP connection and email template
- `scripts/` — local dev server and Gmail login check

## Pages (in `public/`)
- `index.html` — home: hero lanes map, safety record, services, lanes, review, process
- `services.html` — dry van, reefer, brokers, fleet, FAQ
- `safety.html` — FMCSA inspection / crash record and compliance
- `careers.html` — driver jobs + 8-step online driver application (49 CFR 391.21)
- `estimator.html` — load estimator (dry van / reefer) with "Send to dispatch"
- `contact.html` — contact form

## Forms → dispatch@explorelogistics.com
All forms go through `public/js/forms.js` to `/api/submit`. Replying to an email answers the visitor.
If sending fails, the visitor's email app opens pre-filled so nothing is lost.
The server does not store submissions; the email is the only copy.

**Gmail setup (once):** turn on 2-Step Verification for the sending Google account, create an App
Password at https://myaccount.google.com/apppasswords, then set these in `.env` locally and in
Vercel → Project → Settings → Environment Variables (redeploy after changing them):

- `GMAIL_USER` — the sending account
- `GMAIL_APP_PASSWORD` — the App Password, not the account's normal password
- `MAIL_TO` — inbox(es) that receive submissions, comma-separated

The driver application never asks for SSN or date of birth — those are collected securely at onboarding.

## Edit pricing
All estimator numbers are in `RATES` at the top of `public/js/estimator.js`. Cities live in `public/js/cities.js`.

Built by Nexora Digital.
