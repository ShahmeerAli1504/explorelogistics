# Explore Logistics Inc — website

Static site (HTML/CSS/JS, no build step) for Explore Logistics Inc, a Reno, NV dry van & reefer carrier
(USDOT 3866873 · MC-1414455). Deploy on Vercel as a static project — no settings needed.

## Pages
- `index.html` — home: hero lanes map, safety record, services, lanes, review, process
- `services.html` — dry van, reefer, brokers, fleet, FAQ
- `safety.html` — FMCSA inspection / crash record and compliance
- `careers.html` — driver jobs + 8-step online driver application (49 CFR 391.21)
- `estimator.html` — load estimator (dry van / reefer) with "Send to dispatch"
- `contact.html` — contact form

## Forms → dispatch@explorelogistics.com
All forms send through FormSubmit (`js/forms.js`). **One-time step:** after the site is live, submit
any form once. FormSubmit emails an "Activate form" link to dispatch@explorelogistics.com — click it
and every future submission is delivered automatically. If the service is ever unreachable, the
visitor's email app opens pre-filled so nothing is lost.

The driver application never asks for SSN or date of birth — those are collected securely at onboarding.

## Edit pricing
All estimator numbers are in `RATES` at the top of `js/estimator.js`. Cities live in `js/cities.js`.

Built by Nexora Digital.
