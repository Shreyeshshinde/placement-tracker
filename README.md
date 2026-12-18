# Placement Tracker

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
- **Client**: every page that fetches data has a loading state, an empty state and an error state with a retry button.

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite 6, React Router 6, Axios, plain CSS |
| Backend | Node.js, Express 4, Mongoose 8 (MongoDB) |
| Auth & security | jsonwebtoken, bcryptjs, helmet, cors |
| Validation | express-validator, plus Mongoose schema validation |
| Testing | Jest, Supertest, mongodb-memory-server |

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
        ├── context/       # AuthContext (token in localStorage)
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
| PATCH | `/applications/:id` | 🔒 | Partial update |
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

| Suite | What it covers |
|---|---|
| `auth.test.js` | register and log in, duplicate email (409), wrong password or unknown email (401), password never returned, missing or bad token |
| `applications.test.js` | create, read, update, delete and list (filter, search, pagination), validation errors (422), `deadline < appliedDate` on create and update, duplicate (company, role) (409, allowed for another user), another user's records return 404 |
| `rounds.test.js` | create, read, update and delete, another user's rounds return 404, deleting an application deletes its rounds |
| `dashboard.test.js` | zero-filled status counts, counts only include the caller's applications, deadlines limited to the next 7 days and still open |
| `foundation.test.js` | health check and helmet headers, 404 for unknown routes, malformed JSON, auth middleware, model rules |

## Screenshots

> _Placeholders: add screenshots to `docs/screenshots/` and update the links below._

| Screen | Screenshot |
|---|---|
| Login / Register | `![Login](docs/screenshots/login.png)` |
| Dashboard | `![Dashboard](docs/screenshots/dashboard.png)` |
| Applications list | `![Applications](docs/screenshots/applications.png)` |
| Application form | `![Form](docs/screenshots/application-form.png)` |
| Application detail and rounds | `![Detail](docs/screenshots/application-detail.png)` |
| Loading, empty and error states | `![States](docs/screenshots/states.png)` |

## Known limitations

- **The JWT is stored in `localStorage`.** This is simple, but any JavaScript running on the page can read it, so a cross-site scripting (XSS) bug would expose the token. An httpOnly cookie with CSRF protection is the safer choice.
- **There are no refresh tokens.** The access token lasts `JWT_EXPIRES_IN` (7 days by default). When it expires, the user is logged out and has to log in again, and a token can't be revoked before it expires.
- **There is no deployment setup.** The app runs locally only: there's no Docker, CI or hosting configuration.
- **Optional fields can't be cleared.** In a `PATCH` request, an empty value for an optional field such as `deadline` or `location` is ignored, so once a value is set it can't be removed through the API.
- **There is no email verification or password reset, and no rate limiting** on the login endpoint.
- **The client has no automated tests.** Only the API is tested.

## AI Development Experience (Code0)

> _Placeholders: fill these in with your own notes on how each task went with Code0._

### Task 1: _title_
- **What I asked:** _…_
- **What Code0 did:** _…_
- **What I changed or corrected:** _…_
- **Takeaway:** _…_

### Task 2: _title_
- **What I asked:** _…_
- **What Code0 did:** _…_
- **What I changed or corrected:** _…_
- **Takeaway:** _…_

### Task 3: _title_
- **What I asked:** _…_
- **What Code0 did:** _…_
- **What I changed or corrected:** _…_
- **Takeaway:** _…_

### Task 4: _title_ (optional)
- **What I asked:** _…_
- **What Code0 did:** _…_
- **What I changed or corrected:** _…_
- **Takeaway:** _…_

### Task 5: _title_ (optional)
- **What I asked:** _…_
- **What Code0 did:** _…_
- **What I changed or corrected:** _…_
- **Takeaway:** _…_
