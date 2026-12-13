# TicketHub: Event Ticket Booking System

A full-stack event ticket booking application built test-first (TDD) for the Incubyte "TDD Kata: Event Ticket Booking System" assessment.

Users can register, browse and search upcoming events, book tickets and cancel their own bookings. Admins can manage events and seats, and can see every booking made by every customer.

- **Backend:** Node.js, Express 5, TypeScript, MongoDB (Mongoose), JWT authentication
- **Frontend:** React (Vite) with Tailwind CSS v4
- **Tests:** 179 backend tests (Jest + Supertest) against a real MongoDB test database

## Table of contents

1. [Screenshots](#screenshots)
2. [Features](#features)
3. [Tech stack](#tech-stack)
4. [Architecture and folder structure](#architecture-and-folder-structure)
5. [Getting started](#getting-started)
6. [Environment variables](#environment-variables)
7. [Roles and permissions](#roles-and-permissions)
8. [API reference](#api-reference)
9. [Business rules and assumptions](#business-rules-and-assumptions)
10. [Testing and test report](#testing-and-test-report)
11. [TDD workflow](#tdd-workflow-red--green--refactor)
12. [My AI Usage](#my-ai-usage)
13. [Known limitations](#known-limitations)
14. [Deployment](#deployment)

## Screenshots

| Events page | Booking dialog |
| --- | --- |
| ![Events page](docs/screenshots/events.png.png) | ![Booking dialog](docs/screenshots/booking-dialog.png.png) |

| My Bookings | Admin: manage events |
| --- | --- |
| ![My Bookings](docs/screenshots/my-bookings.png.png) | ![Admin event management](docs/screenshots/admin.png.png) |

**Admin: all bookings**

_Screenshot pending: to be added once captured and saved in `docs/screenshots/`._

<!-- When the screenshot is saved, replace the line above with:
![Admin all bookings](docs/screenshots/<your-file-name>)
-->

## Features

### For customers
- Register and log in (passwords are hashed, sessions use JWT).
- Browse upcoming events, soonest first. Sold-out events stay visible with a disabled button.
- Search and filter by event name, venue, category, date range and price range, or pick a category chip.
- Book tickets with a quantity selector, a price breakdown and a confirmation step.
- "My Bookings" lists only your own bookings, with status and a Cancel button where cancelling is still allowed.

### For admins
- Create, edit and delete events (unique event codes).
- Add seats to an event.
- **All bookings** page: every booking from every customer, with the customer's name and email, event details, tickets, total, booking date and status, filterable by event and by status.
- Admins have their own "My Bookings" page, which shows only the admin's own bookings, like any other user.

### System behaviour
- Seats are reserved with a single atomic database update, so concurrent requests can never oversell an event.
- Every booking stores the ticket price at the time of booking, so later price changes do not alter it.
- Cancelling restores the seats exactly once, even if two cancel requests arrive together.
- Centralised JSON error handling, CORS enabled for the frontend, and clear validation messages.

## Tech stack

| Area | Technology |
| --- | --- |
| Backend runtime and framework | Node.js, Express 5 |
| Language (backend) | TypeScript 6 |
| Database | MongoDB (developed against MongoDB Atlas), Mongoose 9 |
| Authentication | JWT (`jsonwebtoken`), password hashing with `bcryptjs` |
| Backend tests | Jest 30, ts-jest, Supertest |
| Frontend | React with Vite, React Router |
| Styling | Tailwind CSS v4 |
| Version control | Git and GitHub |

## Architecture and folder structure

```text
event-ticket-booking/
├── backend/
│   ├── src/
│   │   ├── config/         environment settings and database connection
│   │   ├── controllers/    HTTP only: read the request, call a service, send the response
│   │   ├── errors/         AppError, duplicate-key helper, shared messages
│   │   ├── middleware/     authenticate, requireAdmin, error and 404 handlers
│   │   ├── models/         User, Event, Booking (Mongoose schemas)
│   │   ├── routes/         URL to controller mapping
│   │   ├── scripts/        seed.ts (admin account and demo events)
│   │   ├── services/       business rules (auth, events, bookings, admin seeding)
│   │   ├── validation/     input parsing and validation helpers
│   │   ├── app.ts          Express app (no server started here, so tests can import it)
│   │   └── server.ts       connects to MongoDB and starts listening
│   ├── tests/              16 test files plus helpers/
│   ├── .env.example
│   ├── jest.config.js
│   ├── tsconfig.json       type checking and tests
│   └── tsconfig.build.json production build
├── frontend/
│   └── src/
│       ├── api/            fetch wrapper that adds the JWT and normalises errors
│       ├── auth/           AuthProvider and useAuth hook (session kept in localStorage)
│       ├── components/     Navbar, EventCard, BookingModal, filters, badges, etc.
│       ├── pages/          Events, My Bookings, Admin, Admin Bookings, Login, Register
│       └── utils/          formatting helpers
├── docs/screenshots/
├── prompts/                AI conversation history
└── README.md
```

### Design decisions worth knowing
- **Controllers stay thin, services own the rules.** Routes call controllers, controllers call services, and services contain the business logic and talk to the models.
- **Atomic booking.** Booking uses one conditional `findOneAndUpdate` ("take the seats only if the event has not started and enough seats remain"). If it does not match, a second read only explains why it failed (sold out, started, too many tickets).
- **Atomic cancellation.** The booking status is flipped from `confirmed` to `cancelled` with a conditional update, and only the request that wins that update returns the seats.
- **No account enumeration.** Wrong password and unknown email return the same 401 message.
- **Roles come from the token, never the request body.** Public registration always creates a normal user; admins are created with the seed script.
- **Literal text search.** Name and venue filters escape regex characters, so typing `.*` or `(` is matched as plain text.
- **Frontend session.** The JWT is kept in `localStorage`, attached to every API call, and a 401 response logs the user out.

## Getting started

### Prerequisites
- Node.js and npm (developed and tested on Node.js v24)
- Git
- A MongoDB database and its connection string. The project was developed against MongoDB Atlas, with two databases on one cluster (one for the app, one for tests).

### 1. Clone

```bash
git clone https://github.com/Neha-0ss/event-ticket-booking.git
cd event-ticket-booking
```

### 2. Backend

```bash
cd backend
npm install
```

Create your environment file from the template:

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

```bash
# macOS / Linux
cp .env.example .env
```

Open `backend/.env` and fill in the values (see [Environment variables](#environment-variables)). To generate a JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Create the admin account and demo events (safe to run more than once):

```bash
npm run seed
```

Start the API (default `http://localhost:5000`):

```bash
npm run dev
```

Quick check: `http://localhost:5000/api/health` should return `{"status":"ok"}`.

### 3. Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite dev server forwards every `/api` request to `http://localhost:5000` (see `frontend/vite.config.js`), so the backend must be running on port 5000, or you must change the proxy target.

### 4. Log in

- **Admin:** the seed script creates an admin from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in your `.env`. If those are not set it falls back to `admin@example.com` / `Admin@12345`. These are local demo credentials, so set your own values for anything beyond local use.
- **Customer:** create an account on the Sign up page.

The seed script also inserts 8 demo events (concerts, conferences, sports and theatre, including one sold-out event). Events that already exist are left untouched.

### Scripts

**Backend (`backend/`)**

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the API with automatic reload |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled server (`dist/server.js`) |
| `npm run seed` | Create the admin account and demo events |
| `npm test` | Run all tests serially |
| `npm run test:coverage` | Run all tests with a coverage report |
| `npm run typecheck` | Type-check source and tests without emitting files |

**Frontend (`frontend/`)**

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build into `dist/` |
| `npm run lint` | Run ESLint |

## Environment variables

Defined in `backend/.env` (copy `backend/.env.example`). **Never commit `.env`**; it is listed in `.gitignore`.

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | API port. Defaults to `5000`, which the frontend proxy expects. |
| `MONGODB_URI` | Yes | Connection string for the application database (for example database name `event-booking`). |
| `TEST_MONGODB_URI` | For tests | Connection string for a **separate** test database (for example `event-booking-test`). |
| `JWT_SECRET` | Yes | Secret used to sign tokens. The server refuses to start without it. |
| `ADMIN_EMAIL` | No | Email for the seeded admin. Defaults to `admin@example.com`. |
| `ADMIN_PASSWORD` | No | Password for the seeded admin (minimum 6 characters). Defaults to `Admin@12345`. |

Jest sets `NODE_ENV=test`, which makes the backend use `TEST_MONGODB_URI` automatically. The test helper refuses to clear any database whose name does not contain `test`, so a configuration mistake cannot wipe your real data.

## Roles and permissions

| Capability | Not logged in | User | Admin |
| --- | :---: | :---: | :---: |
| Register, log in | Yes | Yes | Yes |
| View, search events | No | Yes | Yes |
| Book tickets | No | Yes | Yes |
| View own bookings (`/bookings/me`) | No | Yes | Yes |
| Cancel own booking | No | Yes | Yes |
| Cancel someone else's booking | No | No | No |
| Create, update, delete events | No | No | Yes |
| Add seats to an event | No | No | Yes |
| View all customers' bookings | No | No | Yes |

## API reference

All endpoints except `register`, `login` and `health` require the header `Authorization: Bearer <token>`. Errors always have the form `{ "message": "..." }`.

| Status | Meaning |
| --- | --- |
| 400 | Invalid input |
| 401 | Missing, invalid or expired token, or wrong credentials |
| 403 | Logged in but not allowed (for example a non-admin on an admin route) |
| 404 | Resource or route not found (a malformed id is also reported as not found) |
| 409 | Conflict with current data (duplicate email or event code, sold out, event started, already cancelled) |

### Authentication

| Method and path | Access | Body | Success |
| --- | --- | --- | --- |
| `GET /api/health` | Public | none | 200 `{ "status": "ok" }` |
| `POST /api/auth/register` | Public | `name`, `email`, `password` (min 6 characters) | 201 `{ token, user }` |
| `POST /api/auth/login` | Public | `email`, `password` | 200 `{ token, user }` |

`user` contains `id`, `name`, `email` and `role`. Tokens expire after one day.

### Events

| Method and path | Access | Description |
| --- | --- | --- |
| `GET /api/events` | Logged in | Upcoming events, soonest first. Sold-out events are included. |
| `GET /api/events/search` | Logged in | Upcoming events filtered by the query parameters below. |
| `POST /api/events` | Admin | Create an event. 201, or 409 for a duplicate code. |
| `PUT /api/events/:id` | Admin | Partial update. Seats cannot be changed here (400). 409 for a duplicate code. |
| `DELETE /api/events/:id` | Admin | Delete an event. 204, or 409 if it has any bookings. |
| `POST /api/events/:id/book` | Logged in | Book tickets. Body `{ "tickets": 2 }`. |
| `POST /api/events/:id/add-seats` | Admin | Add seats. Body `{ "seats": 50 }`. |

**Event fields:** `id`, `code` (unique, stored uppercase), `name`, `venue`, `category` (`concert`, `conference`, `sports`, `theatre`), `startsAt` (date and time), `ticketPrice`, `seatsAvailable`.

**Search parameters** (all optional, combinable): `name`, `venue` (partial, case-insensitive), `category`, `from`, `to` (a date-only `to` includes that whole day), `minPrice`, `maxPrice` (inclusive). Blank values are ignored and invalid values return 400.

### Bookings

| Method and path | Access | Description |
| --- | --- | --- |
| `GET /api/bookings/me` | Logged in | The caller's own bookings, newest first, with event details and a `canCancel` flag. |
| `POST /api/bookings/:id/cancel` | Booking owner | Cancel a booking. 403 for anyone else, 409 if already cancelled or the event has started. |
| `GET /api/bookings` | Admin | Every booking from every user, newest first. Optional filters: `event` (event id) and `status` (`confirmed` or `cancelled`). |

**Booking fields:** `id`, `event`, `tickets`, `totalPrice`, `bookedAt`, `status` (`confirmed` or `cancelled`), `cancelledAt` when cancelled. The admin list also includes `user` (`id`, `name`, `email`, never the password hash) and `event` (`id`, `code`, `name`, `venue`, `startsAt`).

**Example: book two tickets**

```http
POST /api/events/<eventId>/book
Authorization: Bearer <token>
Content-Type: application/json

{ "tickets": 2 }
```

```json
{
  "id": "…",
  "event": "<eventId>",
  "tickets": 2,
  "totalPrice": 3000,
  "bookedAt": "2026-12-13T09:30:00.000Z",
  "status": "confirmed"
}
```

## Business rules and assumptions

Rules taken from the assignment:

- Event codes are unique, and adding or updating an event with an existing code is rejected with a clear error.
- Tickets must be a whole number of at least 1 and no more than the seats available. Invalid requests are rejected and the seat count does not change.
- Past events cannot be booked.
- A booking stores the user, event, ticket count, total price (price at booking time × tickets), booking time and status.
- Only the user who made a booking can cancel it, only before the event starts. Cancelling returns the tickets to the seats available, and a booking cannot be cancelled twice.

Assumptions I made where the assignment is silent:

- Event codes are case-insensitive and stored in uppercase. Creating or updating an event to a date in the past is rejected.
- Event list and search show **upcoming events only**.
- `PUT /api/events/:id` cannot change `seatsAvailable`; seats change only through `add-seats`, so an admin cannot set seats below what is already booked.
- An event that has **ever** had a booking cannot be deleted, to keep booking history intact.
- Admins cannot cancel other users' bookings, because the assignment says only the user who made a booking can cancel it.
- Public registration never creates admins; the first admin comes from the seed script.
- Dates without a time zone, for example the search `to` filter, are interpreted as UTC.

## Testing and test report

### Running the tests

```bash
cd backend
npm test
npm run test:coverage
npm run typecheck
npx jest tests/booking.test.ts
```

- The tests call the real Express app through Supertest and use a **real MongoDB database** (`TEST_MONGODB_URI`), not mocks and not an in-memory database. Each test starts from an empty database.
- Test files share one database, so Jest runs them one at a time (`maxWorkers: 1`).
- ts-jest runs with `isolatedModules`, which does not type-check, so `npm run typecheck` is a separate step and should also pass.
- If tests fail with `querySrv EBADRESP` or `ECONNRESET`, that is a network or DNS problem reaching MongoDB Atlas, not a test failure. Retry, switch network, or use Atlas's non-SRV connection string.

### Results

Latest full run: **16 test files, 179 tests, all passing.** `npm run typecheck` (backend) and `npm run build` and `npm run lint` (frontend) also complete without errors.

| Test file | Tests | Covers |
| --- | ---: | --- |
| `health.test.ts` | 1 | Health endpoint |
| `auth.test.ts` | 16 | Registration and login, hashing, forced `user` role, duplicate email, same 401 message |
| `authMiddleware.test.ts` | 10 | Missing, malformed, forged and expired tokens; admin check (401 vs 403) |
| `event.test.ts` | 21 | Admin-only creation, uppercase and unique codes, field validation |
| `eventList.test.ts` | 7 | Upcoming-only list, ordering, sold-out events, public fields |
| `eventSearch.test.ts` | 24 | Each filter, combined filters, date and price ranges, literal text matching, invalid input |
| `eventUpdate.test.ts` | 20 | Partial updates, duplicate codes, seat changes rejected, validation, 401/403/404 |
| `eventDelete.test.ts` | 7 | Admin-only deletion, 404 cases, double delete |
| `eventProtection.test.ts` | 2 | Events with bookings cannot be deleted |
| `booking.test.ts` | 16 | Booking, price snapshot, ticket validation, sold out, started events, 10 concurrent requests for 3 seats |
| `addSeats.test.ts` | 12 | Admin-only seat additions, validation, concurrent additions |
| `cancellation.test.ts` | 10 | Owner-only cancel, seats restored once, double and simultaneous cancel, started events |
| `myBookings.test.ts` | 10 | Own bookings only, ordering, price snapshot, `canCancel` flag |
| `adminBookings.test.ts` | 14 | Admin-only list, user details, status and event filters, separation from `/me` |
| `adminSeed.test.ts` | 5 | Admin creation, hashing, idempotency, promotion without password change |
| `app.test.ts` | 4 | CORS, malformed JSON, unknown routes |
| **Total** | **179** | |

**Coverage** (from `npm run test:coverage`): the last full report I recorded, taken when the suite had 165 tests and before the admin bookings endpoint was added, showed **96.02% statements, 90.27% branches, 98.48% functions and 95.86% lines**. Run the command for current figures.

**Frontend:** there are no automated frontend tests yet. The frontend was checked with `npm run build`, `npm run lint` and manual testing in the browser against the real API.

## TDD workflow (RED → GREEN → REFACTOR)

Backend features were built test-first, and the Git history shows it. For each feature:

1. **RED:** write the tests, run them, confirm they fail for the right reason, and commit them (`test: ... (RED)`).
2. **GREEN:** write the minimum code to pass, confirm the tests pass, and commit (`feat: ... (GREEN)`).
3. **REFACTOR:** remove real duplication with the tests still green, and commit (`refactor: ...`).

Examples from the history (`git log --oneline` shows all of them):

| Feature | RED | GREEN | REFACTOR |
| --- | --- | --- | --- |
| List upcoming events | `d59786d` | `027141e` | `808277c` |
| Event search | `d708578` | `fcc7a11` | `8b93a73` |
| Booking and add-seats | `bd2d79c`, `0e6a335` | `6345598` | `390ed32` |

The same pattern applies to registration, login, the auth middleware, event create, update and delete, cancellation, My Bookings, CORS and JSON errors, admin seeding, and the admin all-bookings endpoint.

**What was not test-driven, to be upfront:**
- Project setup and tool configuration, the `Booking` model (added as a `chore` commit before its tests), the server entry point, the production build config and the demo seed script (`chore` commits).
- The whole frontend, which was built and verified manually.
- Not every feature has a separate refactor commit. A refactor was committed only where there was real duplication.

## My AI Usage

### AI tools used

- **Claude (by Anthropic):** Used for project planning, TDD guidance, implementation, debugging and documentation.

### How Claude assisted
- **Planning:** analysing the assignment, a requirements checklist, risks that could get a submission rejected, architecture, database schema, API plan, test plan and milestones.
- **Step-by-step TDD coaching:** proposing test files and implementations one feature at a time, with commands to run and expected output.
- **Code:** helping with backend tests and implementation and the React frontend, including the visual redesign and admin "All bookings" feature.
- **Debugging:** analysing errors and terminal output provided during development.
- **Documentation:** drafting this README, which was then reviewed and corrected against the actual project.


### Conversation history

The AI conversation history is in the [`prompts/`](prompts/) folder. [`prompts/claude-conversation.md`](prompts/claude-conversation.md) lists each Claude session used for this project with its public share link. The conversations are provided as shared, without summarising or editing. Every session I used for this project is linked there.

### How I verified the generated code
- I ran commands in my own terminal and compared the actual output with the expected behaviour.
- For backend features, I ran tests to confirm failures before implementation and passing results after implementation.
- I used the type checker (`npm run typecheck`), frontend production build (`npm run build`) and linter (`npm run lint`).
- I tested the application manually in the browser as a customer and as an admin: logging in, searching, booking, cancelling, admin pages and route protection.
- The final backend run recorded 179 passing tests, including concurrency tests where multiple booking requests compete for the last seats.

### Where AI-generated code needed correction
- **Type errors hidden by the test setup.** Some Mongoose date-filter code passed tests but failed type checking because ts-jest was configured with `isolatedModules` and skips type checks. This led to a separate `npm run typecheck` script.
- **Tests that passed too early.** Some delete tests passed without implementation because they only checked for a 404 or that another record still existed. They were tightened so they fail until the real behaviour exists.
- **Parallel test files colliding** on the shared test database, fixed by running tests serially.
- **Deprecated Mongoose option** (`new: true`) in generated code, replaced with `returnDocument: 'after'`.
- **Dependency mismatch.** npm installed a TypeScript version that ts-jest did not support yet, so TypeScript was pinned to a supported version.
- **Missing refactors** in early features. Duplication was removed in later refactor commits where appropriate.

### Reflection

AI helped me build a full-stack TDD project more efficiently and understand the purpose of each part. However, AI output was not treated as reliable until it was checked by running tests, the type checker, the linter and the application. This process helped me understand atomic updates for concurrency, password hashing, JWT authentication, role-based authorisation, price snapshots and the Red-Green-Refactor cycle.

## Known limitations

- **No pagination on the admin booking list.** `GET /api/bookings` and the "All bookings" page load every booking at once. Event lists and search results are not paginated either.
- **Events with existing bookings cannot be deleted**, even if every booking was cancelled, to preserve booking history. There is no archive or soft-delete.
- **No database transactions.** Booking and cancelling update seats and bookings in separate atomic steps, with a compensating rollback if the second step fails. A server crash between the two steps could leave them inconsistent. A booking made at the exact moment an admin deletes the same event is also not guarded against.
- **Frontend has no automated tests.** It was verified manually.
- **Session handling.** The JWT is kept in `localStorage` and valid for one day. There is no refresh token, server-side logout or token revocation.
- **No rate limiting, email verification or password reset.**
- **Event images are generated.** The API stores no event images, so event cards use generated poster art based on the category.

## Deployment

No live deployment and no CI/CD pipeline are included. The production backend build was verified locally (`npm run build`, `npm start` and a health check). The frontend calls the API through relative `/api` URLs, which the Vite dev proxy forwards to the backend; serving the frontend elsewhere would need `/api` routed to the backend, which has not been configured or tested.

---

Built by Neha for the Incubyte software craftsperson assessment.