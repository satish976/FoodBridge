# FoodBridge — Testing & Verification Report

**Repository**: https://github.com/satish976/FoodBridge

This document records the actual tests, build checks, and startup verifications executed on the FoodBridge codebase, along with exact commands, observed results, and items that could not be verified in the current environment.

---

## 1. Test Commands & Summary

| Check | Working Directory | Command | Observed Result |
| :--- | :--- | :--- | :--- |
| Backend Integration Tests (Jest + Supertest + `mongodb-memory-server`) | `backend/` | `npm test` | **PASS** — 5/5 test suites, 22/22 tests passed |
| Frontend Unit & Workflow Tests (Vitest + React Testing Library + JSDOM) | `frontend/` | `npm test` | **PASS** — 3/3 test files, 10/10 tests passed |
| Frontend Production Build | `frontend/` | `npm run build` | **PASS** — Vite built production bundle (`dist/`) cleanly |
| Live Backend Startup & API Health/Impact Check | `backend/` | `node server.js` + `GET /api/health` & `GET /api/dashboard/public-impact` | **PASS (In-Memory Fallback)** — Local `mongod` on `127.0.0.1:27017` was not running; server fell back to `mongodb-memory-server`, auto-seeded demo data, and returned HTTP 200 on both endpoints |

---

## 2. Backend Integration Test Cases (`backend/tests/`)

All backend tests run against an isolated `mongodb-memory-server` instance per suite using Supertest against `backend/app.js`.

### `tests/auth.test.js` (6/6 Passed)
- Registers a donor successfully and never exposes password hash in API response.
- Prevents duplicate email registration (`409 Conflict`).
- Blocks public registration as `admin` (`400` validation rejection / `403` controller safeguard).
- Logs in with valid credentials (`200`) and rejects invalid credentials (`401`).
- Rejects unauthenticated requests to protected routes (`GET /api/auth/me` -> `401`).
- Enforces role-based authorization strictly (Donor blocked from `/api/dashboard/ngo` and `/api/admin/users` with `403`; NGO blocked from `/api/dashboard/donor` with `403`).

### `tests/donations.test.js` (3/3 Passed)
- Allows donor to create a valid donation (`201`) and rejects NGO creating one (`403`).
- Rejects expired food and invalid expiry timestamp earlier than preparation time (`400`).
- Updates donation details (`PUT /api/donations/:id`), filters expired donations from NGO explore results (`GET /api/donations`), rejects invalid `pincode` on update (`400`), and rejects invalid `startDate` on `GET /api/donations/my-donations` (`400`).

### `tests/requestsAndPickup.test.js` (3/3 Passed)
- Completes full lifecycle: NGO submits request -> duplicate active request blocked (`409`) -> Donor approves (`Ready for Pickup` + `FB-XXXXXXXX` pickup code) -> duplicate approval blocked (`400`) -> wrong pickup code rejected (`400`) -> valid pickup code verified (`Completed`) -> code reuse blocked (`400`) -> deletion of donation with completed transaction blocked (`400`).
- Prevents over-allocation under simultaneous approval requests (`Promise.all` returns `[200, 400]` and preserves exact `remainingQuantity` and `reservedQuantity`).
- Prevents requesting or approving expired donations (`400`) and supports request rejection with reason (`200`).

### `tests/adminAndNotifications.test.js` (3/3 Passed)
- Returns real database-driven public impact statistics (`GET /api/dashboard/public-impact`).
- Returns Donor dashboard, NGO dashboard, recommended donations (`matchReasons`), Admin dashboard, Admin date-filtered analytics, and rejects invalid `startDate` query (`400`).
- Lists notifications, marks notifications as read, toggles user account status (`active`/`inactive`), and records `AuditLog` entries (`USER_DEACTIVATED`).

### `tests/adminModule.test.js` (7/7 Passed)
- Allows admin login via `POST /api/auth/admin/login` and blocks Donor/NGO accounts (`403`) or bad passwords (`401`).
- Blocks Donors and NGOs from all `/api/admin/*` endpoints (`403`).
- Returns `/api/admin/dashboard` KPIs and all 5 Recharts datasets.
- Supports user pagination, role filtering, self-deactivation guard (`400`), and unauthorized role modification guard (`400`).
- Returns donor details with donation history and NGO details with request history.
- Allows admin to inspect requests, moderate non-completed donations (`Removed`), and blocks altering completed donations (`400`).
- Exercises admin account deactivation flow while protecting against deactivating the last active administrator.

---

## 3. Frontend Unit & Workflow Test Cases (`frontend/src/tests/`)

Frontend tests run with Vitest and React Testing Library using mocked API endpoint wrappers (`vi.mock('../services/endpoints')`).

### `src/tests/AuthAndRouting.test.jsx` (4/4 Passed, 3 test blocks + routing verification)
- Renders public landing page (`/`) with backend-driven impact statistics.
- Logs in as Donor (`/login`) and redirects to Donor Overview (`/donor/overview`).
- Registers a new NGO user (`/register?role=ngo`) and redirects to NGO Overview (`/ngo/overview`).
- Blocks NGO user from accessing `/admin/overview` and redirects to `/ngo/overview`.

### `src/tests/WorkflowsAndDashboards.test.jsx` (2/2 Passed)
- Creates a food donation from Donor Add Donation page (`/donor/add-donation`) and navigates to My Donations.
- Allows NGO (`/ngo/explore`) to search, filter, submit a donation request, and open/inspect the notification dropdown.

### `src/tests/AdminModule.test.jsx` (4/4 Passed)
- Authenticates via Admin Login portal (`/admin/login`) and displays Admin Overview KPIs.
- Renders paginated User Management (`/admin/users`) and activates/deactivates accounts via confirmation dialog.
- Displays Donor Management (`/admin/donors`) and opens Donor Donation History modal.
- Displays NGO Management (`/admin/ngos`) and opens NGO Request History modal.

---

## 4. Live Startup & Endpoint Verification

- Checked TCP connectivity to `127.0.0.1:27017`: **Not running** (`Mongo27017Open=False`).
- Started `node server.js` in `backend/` with `USE_INMEMORY_MONGO_FALLBACK=true`:
  - `GET http://localhost:5000/api/health` returned HTTP `200`: `{"success":true,"message":"FoodBridge API is running","environment":"development"}`.
  - `GET http://localhost:5000/api/dashboard/public-impact` returned HTTP `200` with auto-seeded demo totals (`totalDonations: 15`, `completedDonations: 3`, `mealsRedistributed: 260`, `registeredDonors: 5`, `partnerNgos: 5`).

---

## 5. Items Not Tested / Environment Limitations

The following could **not** be tested in the current local environment and are explicitly noted:

1. **Persistent MongoDB / Docker / MongoDB Atlas Connection**: No local `mongod` service or Docker `mongo:7` container was running on `127.0.0.1:27017`, and no production/Atlas `MONGO_URI` credentials were provided. Persistent database writes across restarts (`npm run seed`, `npm run seed:admin`) were therefore not tested against a persistent `mongod` instance.
2. **MongoDB Replica-Set Multi-Document ACID Transaction Branch**: Both `mongodb-memory-server` standalone instances and standalone `mongod` execute the standalone atomic conditional `findOneAndUpdate` + compensating rollback path in `requestService.approveRequest`. The replica-set `session.withTransaction` branch requires a MongoDB replica set or Atlas cluster and was not executed here.
3. **Interactive Browser End-to-End Flow**: Frontend UI tests used Vitest + JSDOM with mocked Axios endpoint functions; full interactive browser testing against simultaneous live Vite (`:5173`) and Express (`:5000`) servers (including Multer multipart file upload via browser UI) was not executed in a live browser session.
4. **Rate Limiter Enforcement (`429 Too Many Requests`)**: `authRateLimiter` explicitly skips when `NODE_ENV=test`, so live HTTP `429` throttling was verified by code inspection rather than integration test execution.
