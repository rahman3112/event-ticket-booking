# Ticketly: Event Ticket Booking System

A full-stack event ticket booking app built test-first for the Incubyte TDD kata.
Users sign up, browse and search upcoming events, book tickets and cancel their bookings.
Admins create, edit and delete events and add seats.

| Layer | Stack |
|---|---|
| Backend | Python 3.11+, FastAPI, SQLAlchemy 2, SQLite (file database), PyJWT, bcrypt |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router |
| Tests | pytest + pytest-cov + httpx TestClient · Vitest + React Testing Library |

![Dashboard](docs/screenshots/dashboard.png)

---

## Features

**Authentication**
- Register and log in with email + password. Passwords are hashed with bcrypt.
- Every event and booking endpoint requires a JWT bearer token.
- Admin-only endpoints return `403` for regular users.
- Expired sessions sign the user out automatically in the UI.

**Events**
- Admins can add, update and delete events.
- Each event has a unique code, name, venue, category (`concert`, `conference`, `sports`, `theatre`), date and time, ticket price and seats available.
- Event codes are unique (case-insensitive) on both create and update, with a clear `409` error.
- Listing and search only return upcoming events. Search filters are name, venue, category, date range and price range.
- Deleting an event that still has confirmed bookings is refused (`409`), so customers never lose a ticket silently.

**Bookings**
- `POST /api/events/:id/book` with `{"tickets": n}`.
- `n` must be a whole number (`1.5`, `"2"` → `422`), at least 1 and no more than the seats left (`400`). A rejected request never changes the seat count.
- Events that have already started cannot be booked.
- The booking stores the user, event, tickets, total price (price at booking time × tickets), booked time and status (`confirmed` / `cancelled`).
- Seats are decremented with a single guarded `UPDATE … WHERE seats_available >= n`, so two people booking the last seats at the same moment cannot oversell the event.
- Only the user who made a booking can cancel it, only before the event starts, and only once. Cancelling returns the seats.

**Frontend**
- Single-page app with a register/login split-screen.
- Event dashboard with search and filters, category-coloured cards and a ticket quantity picker with a live total.
- The Book button is disabled when the event is sold out, has started, or more tickets are asked for than are left.
- My Bookings page with status badges and Cancel.
- Admin dialogs to create/edit events and add seats, with delete confirmation.
- Responsive from 360 px phones up to wide desktops.

---

## Project structure

```
backend/
  app/
    main.py            app factory, error handler, start-up (create tables, seed admin)
    config.py          settings from environment variables
    database.py        engine, session, get_db dependency
    models.py          User, Event, Booking
    schemas.py         Pydantic request/response models and validation
    security.py        bcrypt hashing, JWT create/decode
    deps.py            get_current_user, require_admin
    errors.py          domain errors → HTTP status codes
    routers/           auth.py, events.py, bookings.py (thin HTTP layer)
    services/          user_service.py, event_service.py, booking_service.py (business rules)
  scripts/seed_demo.py sample events + demo accounts
  tests/               pytest suite, one file per feature
frontend/
  src/
    api/client.js      fetch wrapper: token, errors, endpoints
    auth/AuthContext   session state persisted in localStorage
    components/        EventCard, BookingCard, EventForm, SearchFilters, Layout, ui
    pages/             AuthPage, EventsPage, MyBookingsPage
    lib/events.js      formatting and booking-availability rules
docs/                  screenshots and test reports
prompts/               AI chat history (see "My AI Usage")
```

Routers only translate HTTP to service calls. Services hold the business rules and raise domain errors (`ConflictError`, `ForbiddenError`, …). One exception handler maps those to status codes. This keeps the rules testable and the HTTP layer thin.

---

## Running locally

### 1. Backend (http://localhost:8000)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt

# optional: sample events + demo accounts
python -m scripts.seed_demo

uvicorn app.main:app --reload --port 8000
```

- Interactive API docs are at http://localhost:8000/docs.
- The SQLite database file `event_booking.db` is created in `backend/` on first start.
- Configuration comes from environment variables; see `backend/.env.example`.
  - `DATABASE_URL` accepts any SQLAlchemy URL. Postgres needs its driver installed, for example `pip install psycopg[binary]`.
  - In production set a strong `JWT_SECRET`.

**Demo accounts** (created by `seed_demo`):

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | admin123 |
| User | demo@example.com | demo123 |

To make your own admin instead, export `ADMIN_EMAIL` and `ADMIN_PASSWORD` before starting the API. The account is created, or promoted if it already exists.

### 2. Frontend (http://localhost:5173)

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` to `http://localhost:8000`, so no CORS set-up is needed. For a production build, run `npm run build`; set `VITE_API_URL` if the API is hosted on another origin.

### 3. Running the tests

```bash
cd backend  && pytest --cov=app --cov-report=term-missing
cd frontend && npm test             # or: npm run coverage
```

---

## API reference

All endpoints except register/login need `Authorization: Bearer <token>`.

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | anyone | `{name, email, password}` → `201` user |
| POST | `/api/auth/login` | anyone | `{email, password}` → `{access_token, user}` |
| GET | `/api/auth/me` | user | current user |
| POST | `/api/events` | admin | create event |
| GET | `/api/events` | user | upcoming events, soonest first |
| GET | `/api/events/search` | user | `name, venue, category, date_from, date_to, min_price, max_price` |
| PUT | `/api/events/:id` | admin | partial update |
| DELETE | `/api/events/:id` | admin | `409` if it has confirmed bookings |
| POST | `/api/events/:id/book` | user | `{"tickets": 2}` → `201` booking |
| POST | `/api/events/:id/add-seats` | admin | `{"seats": 50}` |
| GET | `/api/bookings/me` | user | own bookings, newest first |
| POST | `/api/bookings/:id/cancel` | owner | before the event starts, once |

Errors always look like `{"detail": "Only 5 seats available"}`.

---

## Screenshots

| | |
|---|---|
| ![Register](docs/screenshots/register.png) | ![Login error](docs/screenshots/login-error.png) |
| Register | Wrong password |
| ![Booked](docs/screenshots/booked.png) | ![Search](docs/screenshots/search.png) |
| Booking confirmation | Search: sports under ₹1,000 |
| ![My bookings](docs/screenshots/my-bookings.png) | ![Cancelled](docs/screenshots/cancelled.png) |
| My bookings | After cancelling |
| ![Admin dashboard](docs/screenshots/admin-dashboard.png) | ![Duplicate code](docs/screenshots/admin-duplicate-code.png) |
| Admin dashboard | Duplicate event code rejected |
| ![Add seats](docs/screenshots/admin-add-seats.png) | ![Mobile](docs/screenshots/mobile-dashboard.png) |
| Add seats | Mobile |

---

## Test report

**Backend: 77 tests, 99% coverage**

```
Name                              Stmts   Miss  Cover
-----------------------------------------------------
app/routers/*                        62      0   100%
app/services/booking_service.py      53      0   100%
app/services/event_service.py        62      0   100%
app/services/user_service.py         31      0   100%
app/models.py, deps.py, security.py  82      0   100%
app/schemas.py                      116      1    99%
app/database.py                      16      4    75%   (get_db, overridden in tests)
-----------------------------------------------------
TOTAL                               477      5    99%
77 passed
```

**Frontend: 57 tests, 93% statements / 95% lines**

```
Test Files  11 passed (11)
     Tests  57 passed (57)
All files  | 93.27 % Stmts | 92.68 % Branch | 86.06 % Funcs | 94.75 % Lines
```

The full output is in [`docs/backend-test-output.txt`](docs/backend-test-output.txt) and [`docs/frontend-test-output.txt`](docs/frontend-test-output.txt).

### How TDD shows up in the history

Each feature is a `test:` commit with failing tests, followed by a `feat:` commit that makes them pass, plus `refactor:` commits once green. For example:

```
test: add failing tests for booking tickets and adding seats      (16 failing)
feat: implement booking tickets and adding seats                  (61 passing)
test: add failing tests for my bookings and cancellation          (5 failing)
feat: implement my bookings and owner-only cancellation           (71 passing)
refactor: extract seat adjustment and booking status constants    (71 passing)
```

One honest exception: the last frontend commit (`test: cover auth, my bookings and admin page flows`) adds page-level tests written after those pages existed. It raised frontend coverage from 69% to 93%, and its commit message says so.

---

## Design decisions and trade-offs

- **SQLite** is a real, file-backed relational database and needs no set-up for reviewers. The code only uses SQLAlchemy, so moving to Postgres is just a `DATABASE_URL` change.
- **Times are stored in UTC** and returned with an explicit `+00:00` offset. The UI shows them in the viewer's local time.
- **Money** uses `Decimal`/`Numeric(10,2)` and is serialised as a string (`"1500.00"`) to avoid float rounding.
- **Strict integers for tickets:** `StrictInt` rejects `1.5` and `"2"` instead of silently coercing them.
- **Price snapshot:** `total_price` is calculated and stored at booking time, so a later price change never alters an existing booking (there is a test for this).
- **Tests are fast and isolated:** each test gets its own SQLite file, and bcrypt uses 4 rounds in tests (12 in production). The whole backend suite runs in about 3 seconds.

**What I would add next:** pagination for event lists, refresh tokens, row-level locking on Postgres, an audit trail for admin changes, and Playwright end-to-end tests in CI.

---

## My AI Usage

**Tool:** Claude (Anthropic), used through the Claude desktop app (Cowork mode).

**How I used it**
- **Planning:** I gave Claude the full assessment brief and asked it to plan the architecture (FastAPI + SQLAlchemy services, React + Tailwind SPA) and the order of TDD steps.
- **Writing tests and code:** Claude wrote most of the code: the failing tests for each feature first, then the implementation, then refactors. It ran the suites after every step, so each `test:` commit really was red and each `feat:` commit green.
- **Debugging:** Claude diagnosed issues as they came up. One example: a SQLAlchemy `KeyError: 'Booking'` from declaring a relationship before the model existed. Another: a slow suite caused by bcrypt cost, fixed by making the rounds configurable.
- **UI and verification:** Claude built the React UI, then ran the real backend and frontend together in a headless browser. It clicked through register, booking, search, cancel and the admin flows and took the screenshots in `docs/`.
- **Documentation:** Claude drafted this README.

Every commit where AI helped carries the trailer `Co-authored-by: Claude <AI@users.noreply.github.com>`.

**Reflection**

> _Write this part in your own words before submitting (3–6 sentences). For example: what you reviewed or changed, a decision you disagreed with or would make differently, what you learned about TDD from watching the red-green cycle, and where AI sped you up versus where you had to think for yourself._

The complete, unedited chat history is in [`prompts/`](prompts/).
