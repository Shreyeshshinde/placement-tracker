# Placement Tracker

[![CI](https://github.com/Shreyeshshinde/placement-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/Shreyeshshinde/placement-tracker/actions/workflows/ci.yml)

A full-stack MERN app for students to track their placement applications, from the first application through online assessments and interviews to the final offer.

## Problem statement

During placement season a student applies to dozens of companies at once. Each one has its own deadline, its own online assessment (OA), its own interview rounds and its own result, and the details end up scattered across spreadsheets, emails and notes. Deadlines get missed, and nobody can say at a glance how many applications are still open.

Placement Tracker keeps it all in one place. Each user has a private list of applications and interview rounds, and a dashboard shows where things stand and which deadlines fall in the coming week.

## Features

- **Accounts**: register and log in with JWT authentication. Passwords are hashed with bcrypt.
- **Applications**: create, read, update and delete applications with company, role, location, CTC, applied date, deadline, status, job link and notes.
  - Status is one of `Applied`, `OA`, `Interview`, `Offer` or `Rejected`.
  - Search by company, role or location, filter by status, and page through results.
- **Rounds**: record each OA or interview for an application, with its date, type and outcome.
- **Dashboard**: one MongoDB aggregation returns:
  - the count of applications per status, with zero for statuses that have none
  - the total number of applications
  - deadlines in the next 7 days, excluding applications already at Offer or Rejected
- **Rules enforced on the server**:
  - `deadline >= appliedDate`, checked on both create and update
  - a user can only have one application per company and role (unique index)
  - a user can only access their own data; another user's record returns `404`
- **Consistent API**: every response has the shape `{ success, message, data }` or `{ success, message, errors }`.
- **Clearing fields**: sending `''` or `null` for an optional field (`location`, `ctc`, `deadline`, `jobLink`, `notes`) in a `PATCH` removes it. Sending an empty `company` or `role` is rejected with `422`.
- **Client**:
  - every page that fetches data has a loading state (skeleton shimmer), an empty state and an error state with a retry button
  - a modern responsive UI with a **dark mode** toggle; the choice is saved and defaults to the OS setting
  - **toast notifications** for every save, delete, login and logout, and for errors
  - a styled **confirm dialog** before deletes (Esc or clicking outside cancels)
  - **quick status change**: a coloured status dropdown on the list and on the detail page saves immediately, and rolls back if the API refuses
  - **sortable columns** (company, status, applied, deadline), with the sort, filter, search and page all kept in the URL
  - **dashboard pipeline**: a stacked bar of applications by status, with response rate, active applications and offers
  - **motivation and celebration pop-ups** when a status changes: encouragement and a study tip after a rejection, prep tips for an OA or interview, and confetti for interviews and offers

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite 6, React Router 6, Axios, plain CSS, lucide-react (icons) |
| Backend | Node.js, Express 4, Mongoose 8 (MongoDB) |
| Auth & security | jsonwebtoken, bcryptjs, helmet, cors |
| Validation | express-validator, plus Mongoose schema validation |
| Testing | Jest, Supertest, mongodb-memory-server |
| CI | GitHub Actions: server tests and client build on every push and pull request |

## Architecture

### Folder structure

```
placement-tracker/
├── server/
│   ├── src/
│   │   ├── config/        # env.js (validated settings), db.js (connect/disconnect)
│   │   ├── models/        # User, Application, Round
│   │   ├── validators/    # express-validator rule chains
│   │   ├── middleware/    # auth (JWT), validate (422), notFound, errorHandler
│   │   ├── controllers/   # auth, application, round, dashboard
│   │   ├── routes/        # /api/auth, /api/applications, /api/rounds, /api/dashboard
│   │   ├── utils/         # apiResponse (response shape + ApiError), asyncHandler
│   │   ├── app.js         # Express app (no listen), imported by tests
│   │   └── server.js      # connects to MongoDB and starts listening
│   └── tests/             # Jest + Supertest suites, helpers.js (in-memory DB)
└── client/
    └── src/
        ├── api/           # axios instance, JWT header, error parsing
        ├── context/       # Auth, Theme (dark mode), Toast, Confirm dialog, Celebration pop-ups
        ├── hooks/         # useFetch (data / loading / error / reload)
        ├── components/    # Navbar, ProtectedRoute, Loading, EmptyState, ErrorState, Field, RoundsSection
        ├── pages/         # Login, Register, Dashboard, ApplicationsList, ApplicationForm, ApplicationDetail
        └── utils/         # date and status-badge helpers
```

### Request flow

```
React page ──► axios (adds "Authorization: Bearer <token>")
   │
   ▼
Express: helmet ─► cors ─► express.json
   │
   ▼
Router ─► auth middleware (verify JWT, set req.user)
       ─► express-validator rules ─► validate (422 on failure)
       ─► controller (every query scoped to { user: req.user.id })
       ─► Mongoose model (schema validation, unique index, hooks)
   │
   ├─ success ─► { success: true, message, data }
   └─ any thrown error ─► central errorHandler ─► { success: false, message, errors? }
```

## API endpoints

All paths start with `/api`. 🔒 means the request needs `Authorization: Bearer <token>`.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | | Health check |
| POST | `/auth/register` | | Register. Body: `name`, `email`, `password` (6+ characters). Returns `{ token, user }` |
| POST | `/auth/login` | | Log in. Body: `email`, `password`. Returns `{ token, user }` |
| GET | `/auth/me` | 🔒 | Current user |
| GET | `/applications` | 🔒 | List. Query: `status`, `q` (search), `sort` (e.g. `-deadline`), `page`, `limit` (max 100). Returns `{ items, pagination }` |
| POST | `/applications` | 🔒 | Create. `company` and `role` are required |
| GET | `/applications/:id` | 🔒 | Get one |
| PATCH | `/applications/:id` | 🔒 | Partial update. Send `''` or `null` to clear an optional field |
| DELETE | `/applications/:id` | 🔒 | Delete the application and its rounds |
| GET | `/applications/:id/rounds` | 🔒 | List the application's rounds, ordered by date |
| POST | `/applications/:id/rounds` | 🔒 | Add a round. `date` and `type` are required; `outcome` is optional and defaults to `Pending` |
| GET | `/rounds/:id` | 🔒 | Get one round |
| PATCH | `/rounds/:id` | 🔒 | Update a round |
| DELETE | `/rounds/:id` | 🔒 | Delete a round |
| GET | `/dashboard` | 🔒 | `{ total, statusCounts, upcomingDeadlines, window }` |

### Status codes: 422 vs 400

- **422 Unprocessable Entity**: the request was well-formed but failed the **request validation rules** (express-validator). Examples:
  - a missing `company`
  - a status that isn't one of the five allowed values
  - a bad URL
  - an invalid id format
  - a `deadline` before the `appliedDate` sent in the same request

  The response lists an error for each field: `errors: [{ field, message }]`.
- **400 Bad Request**: the request got past request validation, but the **data layer** rejected it, or the body couldn't be parsed. Examples:
  - a Mongoose schema validation error, such as a `PATCH` that sends only `deadline` and puts it before the `appliedDate` already saved
  - a value that can't be converted to the expected type
  - malformed JSON

  In short, 422 means "your input breaks the API's rules" and 400 means "the database rejected this data" or "this isn't valid JSON".

The other status codes used:
- `401`: missing, invalid or expired token, or wrong login details
- `404`: the record doesn't exist or belongs to another user
- `409`: duplicate email, or a duplicate company and role for the same user
- `500`: unexpected error

## Setup and running

**Prerequisites:** Node.js 18 or later, and MongoDB (a local instance or an Atlas connection string).

### 1. Server

```bash
cd server
cp .env.example .env      # then edit the values
npm install
npm run dev               # nodemon on http://localhost:5000
```

| Variable | Description | Example |
|---|---|---|
| `PORT` | API port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/placement-tracker` |
| `JWT_SECRET` | Secret used to sign tokens. Use a long random string | — |
| `JWT_EXPIRES_IN` | How long a token stays valid | `7d` |
| `CLIENT_URL` | Origin allowed by CORS | `http://localhost:5173` |

### 2. Client

```bash
cd client
npm install
npm run dev               # http://localhost:5173
```

In development the client calls `/api`, and Vite forwards those requests to `http://localhost:5000`. To use a different API, copy `client/.env.example` to `client/.env` and set `VITE_API_URL`.

To create a production build, run `npm run build`. The output goes to `client/dist/`.

## Testing

```bash
cd server
npm test
```

- The tests use **Jest**, **Supertest** and **mongodb-memory-server**. Each test file gets its own in-memory MongoDB, which is wiped between tests, so no local database is needed.
- The **first run downloads a MongoDB binary (about 600 MB)** and can be slow. Later runs use the cached copy.
- There are **39 tests** in 5 suites.
- **CI**: `.github/workflows/ci.yml` runs the server tests and the client production build on every push and pull request to `main`. The badge at the top shows the latest result.

| Suite | What it covers |
|---|---|
| `auth.test.js` | register and log in, duplicate email (409), wrong password or unknown email (401), password never returned, missing or bad token |
| `applications.test.js` | create, read, update, delete and list (filter, search, pagination), clearing optional fields with `''` or `null` (including clearing the deadline while moving the applied date), emptying a required field (422), validation errors (422), `deadline < appliedDate` on create and update, duplicate (company, role) (409, allowed for another user), another user's records return 404 |
| `rounds.test.js` | create, read, update and delete, another user's rounds return 404, deleting an application deletes its rounds |
| `dashboard.test.js` | zero-filled status counts, counts only include the caller's applications, deadlines limited to the next 7 days and still open |
| `foundation.test.js` | health check and helmet headers, 404 for unknown routes, malformed JSON, auth middleware, model rules |

## Screenshots

> **[confirm]** Add these images to `docs/screenshots/`, then replace each code span below with the image itself (remove the backticks).

| Screen | Screenshot |
|---|---|
| Login / Register | `![Login](docs/screenshots/login.png)` |
| Dashboard (pipeline, stat cards, deadlines) | `![Dashboard](docs/screenshots/dashboard.png)` |
| Dashboard in dark mode | `![Dark mode](docs/screenshots/dark-mode.png)` |
| Applications list (status dropdown, sorting) | `![Applications](docs/screenshots/applications.png)` |
| Application form | `![Form](docs/screenshots/application-form.png)` |
| Application detail and rounds | `![Detail](docs/screenshots/application-detail.png)` |
| Celebration pop-up (Interview or Offer) | `![Celebration](docs/screenshots/celebration.png)` |
| Motivation pop-up (Rejected) | `![Motivation](docs/screenshots/motivation.png)` |

## Known limitations

- **The JWT is stored in `localStorage`.** This is simple, but any JavaScript running on the page can read it, so a cross-site scripting (XSS) bug would expose the token. An httpOnly cookie with CSRF protection is the safer choice.
- **There are no refresh tokens.** The access token lasts `JWT_EXPIRES_IN` (7 days by default). When it expires, the user is logged out and has to log in again, and a token can't be revoked before it expires.
- **There is no hosting or Docker setup.** CI runs on GitHub Actions, but the app itself runs locally only.
- **There is no email verification or password reset, and no rate limiting** on the login endpoint.
- **The client has no automated tests.** Only the API is tested.

## AI Development Experience (Code0)

I used **Code0 (CodeZero)** in VS Code with Claude as the agent, in "asks first" mode, so no code was written until I had reviewed and approved a plan. Below are the main tasks where I used it, what I verified myself, and the outcome.

### Task 1: Planning the architecture before writing code
- **What I asked:** I described the app (users, applications, rounds), the folder structure I wanted (config/models/routes/controllers/middleware/validators), the business rules (deadline ≥ appliedDate, unique company+role per user, users only see their own data), the dashboard aggregation and the testing stack, and asked for a **plan with tasks only, no code**.
- **What Code0 did:** It produced a 14-task plan across server, tests, client and docs, with dependencies between tasks. It also proposed design decisions I hadn't specified: splitting `app.js` from `server.js` so tests can import the app, returning **404 instead of 403** for other users' records (so the API doesn't reveal that a record exists), deleting rounds when their application is deleted, and using a single `$facet` aggregation for the dashboard.
- **What I verified / changed:** I read through the plan and checked it against the assessment requirements. I checked that every rule I asked for was enforced on the server, not just in the UI, and that the tests covered the cross-user access case.
- **Outcome:** A reviewed plan that I could approve.

### Task 2: Revising the plan to close gaps
- **What I asked:** After reviewing the plan, I found three gaps and asked Code0 to update it before approval: (1) add `helmet` for security headers, (2) make every data-fetching page show loading, empty and error states, and (3) expand the README task to cover everything the assessment requires (architecture, API table, known limitations, the 422 vs 400 explanation, and this Code0 section).
- **What Code0 did:** It resubmitted the plan with all three changes. It added shared `Loading`, `EmptyState` and `ErrorState` components (with a retry button) and defined 422 as request-validation failures (express-validator) and 400 as data-layer rejections (Mongoose validation, invalid IDs, malformed JSON).
- **What I verified / changed:** I confirmed that the rest of the plan was unchanged and that the 422/400 definition was consistent with how the error handler would be written. I also checked the commands the plan would be allowed to run (`npm install`, `npm test`, `npm run build`) before approving.
- **Outcome:** An approved plan, with security and UX requirements built in from the start instead of added at the end.

### Task 3: Building the backend, tests and frontend task by task
- **What I asked:** I had Code0 carry out the approved plan task by task (scaffold → middleware → models → auth → applications → rounds → dashboard → tests → client → README), with a separate commit for each task.
- **What Code0 did:** It generated the code for each task. Some notable parts:
  - a central error handler that maps Mongoose, duplicate-key and JWT errors to consistent status codes
  - `matchedData()` in the controllers, so only validated fields are saved and a client can't set the `user` field
  - search input escaped before it is used in a regex
  - a `findOneAndUpdate` hook that merges the update with the stored document, so the deadline rule still holds when only one of the two dates is changed
- **What I verified:** Ran `npm test` in `server/`: 5 test suites, 36/36 tests passing. Ran `npm run build` in `client/`: the production build succeeds. The tests cover register/login, application CRUD, validation errors (422/400), rounds, the dashboard aggregation, and cross-user access (a second user gets 404 for the first user's records). I read through the error handler, the auth middleware, the Application model and the dashboard aggregation until I could explain each of them.
- **Outcome:** A working full-stack app with 36 automated API tests and a clear commit history.

### Task 4: Redesigning the UI and adding interactive features
- **What I asked:** I asked Code0 to make the frontend look good and interactive. Code0 asked me three questions before planning (which interactive features, whether new packages were allowed, and what look I wanted). I chose toast notifications and a "clean modern SaaS" look. In later rounds I asked for more features, then for a faster way to change status than opening the edit form, and finally for pop-ups that motivate me after a rejection and celebrate an OA, an interview or an offer.
- **What Code0 did:** Over four approved plans, each with its own task list and commits, it built:
  - a toast system as a React context, with no library
  - the full visual redesign, with a design-token CSS and lucide-react icons
  - dark mode, using a token set under `[data-theme='dark']`
  - a promise-based `useConfirm()` dialog that replaced `window.confirm`
  - an optimistic status dropdown that rolls back if the API refuses
  - URL-driven column sorting, using the API's existing `sort` parameter
  - a CSS pipeline bar
  - a `CelebrationContext` with per-status messages and CSS-only confetti

  All of this was frontend only, with no API changes. During the build it found and fixed one problem itself: in dark mode, a theme rule's `background` shorthand overrode the status dropdown's arrow, so it raised that rule's specificity.
- **What I verified:**
  - After every task, the client production build succeeded and the server tests still passed (36/36 at that point).
  - I checked that the status dropdown uses the existing `PATCH` endpoint, so the server's validation still applies.
  - **[confirm]** I clicked through dark mode, the delete dialog, the status dropdown, sorting and each pop-up in the browser.
- **Outcome:** A polished, responsive UI that gives instant feedback. Every change went through a reviewed plan and has its own commit.

### Task 5: Debugging a bug: optional fields couldn't be cleared
- **What I asked:** The README listed a known bug: once a `deadline` or `location` was set, a `PATCH` could never remove it. I asked Code0 to find the cause, fix it and prove the fix with tests.
- **What Code0 did:**
  - **Root cause:** It traced the bug through the code. The optional fields use `optional({ values: 'falsy' })`, so an empty value skips validation. Then `matchedData()` either leaves the field out or, for `deadline`, passes it on so Mongoose stores `null`. The client also dropped an empty `ctc` before sending.
  - **Tests first:** It wrote 3 regression tests before changing any code. Running them showed **3 failures**, and the third failure exposed a second bug: `PATCH { company: '' }` returned **400** from Mongoose instead of a **422** validation error.
  - **The fix:**
    - The update handler now sends cleared optional fields to `$unset`; validated values still go through `$set`, so `user` still can't be written.
    - The deadline hook treats an unset deadline as "no deadline".
    - Required fields now use `.optional().notEmpty()` on update.
    - The form now sends an empty CTC when editing.
- **What I verified:**
  - `npm test` went from 3 failed / 36 passed to **39/39 passed**.
  - One test checks the stored document, not just the response.
  - One test covers clearing the deadline while moving the applied date past the old deadline.
  - **[confirm]** Clearing a deadline in the edit form removes it in the app.
- **Outcome:** Two bugs fixed, three regression tests added, and the "Known limitations" section updated. CI now runs these tests on every push.

### Reflection
Code0 was most useful for planning and for producing well-structured boilerplate quickly. Reviewing the plan before any code was written caught the missing security, UX and documentation requirements early. I treated its output as a draft: I ran the tests, checked the edge cases manually and made sure I could explain each part before committing it.
