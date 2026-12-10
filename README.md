# RentLog

RentLog is a mobile-friendly web app that helps renters protect their deposit. Renters record dated, room-by-room condition reports with photos at move-in and move-out, keep their rental details in one place, and track out-of-pocket maintenance costs, so they have clear evidence ready when they ask a landlord for a deposit return or reimbursement.

- **Live site:** https://wdd430-team-project-wdd8.vercel.app
- **Repository:** https://github.com/ElizabethGreeff/wdd430-team-project
- **Course:** WDD 430 Web Full-Stack Development, BYU-Pathway (Team 12)

## Team

| Member | GitHub |
| --- | --- |
| Elizabeth Greeff | [@ElizabethGreeff](https://github.com/ElizabethGreeff) |
| Thubelihle Dlamini | [@Dwaynemaster007](https://github.com/Dwaynemaster007) |
| Mackison Jean Pierre | [@24on7store](https://github.com/24on7store) |
| Britney Maulana | [@britneyliamaulana](https://github.com/britneyliamaulana) |

## Features

- **Accounts:** sign up, sign in and sign out with email and password (Auth.js v5). Every page under Dashboard and Properties is private, and each renter only ever sees their own data.
- **Dashboard:** totals, your properties and your most recent condition reports at a glance.
- **Properties:** add, view, edit and delete the places you rent (lease dates, rent, landlord).
- **Condition reports:** a room checklist with a condition rating, notes and photos per room. Reports can be edited (type, date, each room's condition and notes) and deleted along with their photos.
- **Evidence packages:** pick a property, choose which reports to include (and whether to include photos), and get one dated document with the lease details, a move-in versus move-out comparison that flags rooms in worse condition, every room's condition and notes, the photos, and a signature section. Print it or save it as a PDF straight from the browser.
- **Photos:** resized in the browser before upload (a 4 MB phone photo becomes roughly 400 KB), stored in a private Vercel Blob store and only served to the signed-in owner.
- **Accessible, responsive design:** works from phone to desktop, and text meets WCAG AAA colour contrast.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Server Components, Server Actions, Cache Components) with React 19 and TypeScript
- MongoDB Atlas with Mongoose
- Auth.js v5 (`next-auth@beta`), Credentials provider, passwords hashed with bcrypt
- Vercel Blob (private store) for photos
- Tailwind CSS v4, Zod for validation, ESLint for linting
- Hosted on Vercel

## Design system

- **Type:** Fraunces for headings, Inter for body text (`app/layout.tsx`, `app/globals.css`).
- **Palette:** stone neutrals for text and surfaces, teal for primary actions and links, emerald/amber/red for condition states (good, watch, problem). The teal and red shades are set in `app/globals.css` so that all text meets AAA contrast.
- **Components:** shared building blocks live in `RentLog/components` (for example `Navbar`, `Footer`, `PropertyCard`, `PropertyForm`, `ConditionReportCard`, `ConditionBadge`, `StatCard`, the skeleton loaders and the sign-in forms).

## Project structure

The app lives in the `RentLog/` folder.

```
RentLog/
  app/                 Pages and API route handlers (App Router)
    api/               REST endpoints (see API routes below)
    dashboard/         Signed-in overview
    packages/          Evidence package builder and print view
    properties/        Property list, forms and condition reports
    login/ register/   Auth pages
  components/          Reusable UI components
  lib/                 Data access, validation, auth helpers
  models/              Mongoose schemas (User, Property, ConditionReport)
  scripts/             Seed and maintenance scripts
  auth.ts, auth.config.ts, proxy.ts   Auth.js setup and route protection
```

## Local setup

Requirements: Node.js 20 or later, and access to the team's MongoDB Atlas database (or your own).

1. Clone the repo and install dependencies:
   ```bash
   git clone https://github.com/ElizabethGreeff/wdd430-team-project.git
   cd wdd430-team-project/RentLog
   npm install
   ```
2. Create `RentLog/.env.local` (it is gitignored; never commit it):
   ```
   MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/RentLog
   AUTH_SECRET=<random 32-byte base64 value, e.g. from `npx auth secret`>
   BLOB_READ_WRITE_TOKEN=<token for the private Vercel Blob store>
   ```
   Ask a teammate for the real values privately; don't post them in chat or GitHub. Without `BLOB_READ_WRITE_TOKEN` the app still runs, but reports must be saved without photos.
3. Start the dev server and open http://localhost:3000:
   ```bash
   npm run dev
   ```
4. Create an account at `/register`.
5. Optional: copy the old seeded "demo-user" data to your account:
   ```bash
   npx tsx --env-file=.env.local scripts/claim-demo-data.ts you@example.com
   ```

Other commands: `npm run lint` (ESLint) and `npm run build` (production build, also type-checks).

## Deployment (Vercel)

1. Import the GitHub repo in Vercel and set **Root Directory** to `RentLog`. The framework preset is Next.js.
2. Under **Settings > Environment Variables**, add `MONGODB_URI` and `AUTH_SECRET` for Production and Preview.
3. Under **Storage**, create a Blob store with **Private** access and connect it to the project. Vercel adds the Blob credentials automatically.
4. In MongoDB Atlas, allow connections from Vercel (Network Access).
5. Push to `main` to deploy to production. Every pull request gets its own preview deployment.

## API routes

All routes return JSON. Every route needs a signed-in session and answers `401` without one. Records that don't exist and records that belong to someone else both return `404`, so the API never reveals another user's data.

| Method | Route | What it does |
| --- | --- | --- |
| GET | `/api/properties` | List your properties |
| POST | `/api/properties` | Create a property (`400` with field errors if invalid) |
| GET | `/api/properties/:id` | One property |
| PUT | `/api/properties/:id` | Update a property |
| DELETE | `/api/properties/:id` | Delete a property (blocked while it still has condition reports) |
| GET | `/api/properties/:id/condition-reports` | The property's condition reports, newest first |
| PATCH | `/api/condition-reports/:reportId` | Update a report's type, date, and each room's condition and notes |
| DELETE | `/api/condition-reports/:reportId` | Delete a report and its photos |
| GET | `/api/condition-photos/:reportId/:observationId/:index` | Stream one photo to its owner (private, not cached) |
| GET/POST | `/api/auth/*` | Auth.js sign-in, sign-out and session endpoints |

Example: update a report.

```http
PATCH /api/condition-reports/6650f1c2a1b2c3d4e5f60789
Content-Type: application/json

{
  "type": "move-in",
  "reportDate": "2026-02-03",
  "observations": [
    { "id": "6650f1c2a1b2c3d4e5f6078a", "condition": "fair", "notes": "Scuff on wall by door" }
  ]
}
```

New condition reports with photos are created through a Server Action (`lib/condition-report-actions.ts`), because the photos are sent as form data.

## Data models

- **User:** name, email (unique), bcrypt password hash.
- **Property:** owner (`userId`), name, address, city, region, postal code, landlord, monthly rent (whole cents), currency, lease start and end.
- **ConditionReport:** owner, property, type (`move-in` or `move-out`), date, and a list of room observations (room, condition, notes, photo locations). Observations are embedded because they are always read with their report.
| GET | `/api/properties/:id/maintenance` | List expenses for a property |
| POST | `/api/properties/:id/maintenance` | Create an expense |
| PUT | `/api/properties/:id/maintenance/:expenseId` | Update an expense's description or reimbursement status |
| DELETE | `/api/properties/:id/maintenance/:expenseId` | Delete an expense (blocked for approved or reimbursed expenses) |

## Known issues and opportunities

- **Expense:** Stores property-related expenses, including the owner, property, date, description, category, amount in cents, currency, receipt URLs, and reimbursement status.
- **Evidence packages** don't include expenses yet; that section can be added once the expense ledger is merged.
- **Expense ledger:** record and view out-of-pocket rental and maintenance expenses associated with your properties.
- **Profile page:** the form validates but doesn't save yet; it needs a `PATCH /api/account` route.
- **Photos on a report** can't be added or removed after it is saved (only condition and notes can change).
- **No password reset** or email verification yet.
- **Opportunities:** reminders before the lease end date, sharing a read-only report link with a landlord, and offline capture for walkthroughs with poor signal.
