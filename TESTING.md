# FoodBridge — Testing, Login Controller Review & Verification Report

**Repository**: https://github.com/satish976/FoodBridge  
**Application**: FoodBridge – Smart Food Donation and Redistribution Platform (MERN)

> **Evidence & Honesty Notice**: This document strictly separates **Static Code Review** from **Actual Runtime Testing**. Reviewing source code does **not** count as executing a test. Only checks actually executed via Jest, Vitest, Vite, or live HTTP requests are marked `PASSED` or `FIXED`; anything verified only by reading source code or unavailable due to missing DB/browser runtime setup is explicitly marked `NOT TESTED`.

---

## 1. Testing Environment & Technology Stack

- **Operating System & Runtime**: Windows (PowerShell 5.1), Node.js `v22.15.0`, npm `11.19.1`

### Backend Technology & Test Stack (`backend/package.json`)
- **Runtime Dependencies**: `express` (`^4.21.2`), `mongoose` (`^8.9.5`), `jsonwebtoken` (`^9.0.2`), `bcryptjs` (`^2.4.3`), `express-validator` (`^7.2.1`), `express-rate-limit` (`^7.5.0`), `helmet` (`^8.0.0`), `cors` (`^2.8.5`), `cookie-parser` (`^1.4.7`), `multer` (`^1.4.5-lts.1`), `dotenv` (`^16.4.7`), `morgan` (`^1.10.0`)
- **Test & Dev Dependencies**: `jest` (`^29.7.0`), `supertest` (`^7.0.0`), `mongodb-memory-server` (`^10.1.4`), `cross-env` (`^7.0.3`), `nodemon` (`^3.1.9`)
- **Backend Scripts (`backend/package.json`)**:
  - `npm test`: `cross-env NODE_ENV=test jest --runInBand --forceExit`
  - `npm start`: `node server.js`
  - `npm run dev`: `nodemon server.js`
  - `npm run seed`: `node scripts/seed.js`
  - `npm run seed:admin`: `node scripts/seedAdmin.js`

### Frontend Technology & Test Stack (`frontend/package.json`)
- **Runtime Dependencies**: `react` (`^18.3.1`), `react-dom` (`^18.3.1`), `react-router-dom` (`^6.28.1`), `axios` (`^1.7.9`), `recharts` (`^2.15.0`), `lucide-react` (`^0.469.0`)
- **Styling, Build & Test Dependencies**: `vite` (`^6.0.7`), `@vitejs/plugin-react` (`^4.3.4`), `tailwindcss` (`^3.4.17`), `postcss` (`^8.4.49`), `autoprefixer` (`^10.4.20`), `vitest` (`^2.1.8`), `@testing-library/react` (`^16.1.0`), `@testing-library/user-event` (`^14.5.2`), `@testing-library/jest-dom` (`^6.6.3`), `jsdom` (`^25.0.1`)
- **Frontend Scripts (`frontend/package.json`)**:
  - `npm test`: `vitest run`
  - `npm run build`: `vite build`
  - `npm run dev`: `vite`
  - `npm run preview`: `vite preview`

---

## 2. Frontend Startup & Build Verification

- **Static Code Review**: `frontend/vite.config.js` configures the dev server on port `5173` and proxies `/api` and `/uploads` to `http://localhost:5000`. `frontend/src/main.jsx` mounts `App.jsx` inside `React.StrictMode`.

| Test Case | Source / Command | Expected Result | Observed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Frontend production build (`npm run build`) | `frontend/package.json` (`vite build`) | Vite compiles React and Tailwind CSS into `dist/` with exit code `0` | Transformed 2,103 modules and generated `dist/index.html` (`0.77 kB`), CSS (`31.52 kB`), and JS (`862.51 kB`) in `39.09s` | **PASSED** |
| Live Vite dev server in browser on `:5173` | `frontend/package.json` (`vite`) | App renders on `http://localhost:5173` and proxies live `/api` requests | Not launched or exercised in an interactive browser session | **NOT TESTED** |

---

## 3. Backend Startup Verification

- **Static Code Review**: `backend/server.js` loads `app.js` and `config/env.js`, calls `connectDB()`, optionally seeds an empty ephemeral DB via `seedIfEmpty()`, binds `env.port` (`5000`), and registers `SIGINT`/`SIGTERM` handlers.

| Test Case | Source / Command | Expected Result | Observed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Start Express server (`node server.js`) and query `GET /api/health` | `backend/server.js` + `GET http://localhost:5000/api/health` | Server binds port `5000` and returns `200` JSON health status | Returned `200`: `{"success":true,"message":"FoodBridge API is running","environment":"development"}` | **PASSED** |
| Query `GET /api/dashboard/public-impact` against live startup instance | `backend/server.js` + `GET http://localhost:5000/api/dashboard/public-impact` | Auto-seeded ephemeral DB aggregates impact counts and returns `200` | Returned `200` with `totalDonations: 15`, `completedDonations: 3`, `mealsRedistributed: 260`, `registeredDonors: 5`, `partnerNgos: 5` | **PASSED** |

---

## 4. MongoDB Connectivity

- **Static Code Review**: `backend/config/db.js` connects to `MONGO_URI` (`mongodb://127.0.0.1:27017/foodbridge`). In non-production (`NODE_ENV !== 'production'`), if `USE_INMEMORY_MONGO_FALLBACK=true` or `NODE_ENV === 'test'`, `connectDB` falls back to `mongodb-memory-server`. `supportsTransactions()` checks `admin.command({ hello: 1 })` for replica-set or `mongos` support.

| Test Case | Source / Command | Expected Result | Observed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| `mongodb-memory-server` connectivity across dev startup and Jest suites | `node server.js` fallback & `npm test` in `backend/` | Mongoose connects and executes schema operations cleanly | Connected cleanly during `node server.js` startup and all 5 Jest test suites | **PASSED** |
| Persistent local MongoDB (`127.0.0.1:27017`), Docker `mongo:7`, or Atlas | TCP check `127.0.0.1:27017` / `npm run seed` / `npm run seed:admin` | Persistent DB connection and `seed` / `seed:admin` persistence | TCP check showed `Mongo27017Open=False` (no local `mongod` running and no Atlas URI configured) | **NOT TESTED** |
| Replica-set multi-document transaction branch (`session.withTransaction`) | Static code review (`backend/services/requestService.js`) | Executes atomic transaction path on replica set / `mongos` | Only standalone `findOneAndUpdate` + rollback path ran under `mongodb-memory-server` | **NOT TESTED** |

---

## 5. User Registration & Login

| Test Case | Source / Suite | Expected Result | Observed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Donor registration (`POST /api/auth/register`) | `backend/tests/auth.test.js` | Returns `201`, JWT token, `role: 'donor'`, and excludes `password` | Returned `201` with token and `password: undefined` | **PASSED** |
| Duplicate email registration (`POST /api/auth/register`) | `backend/tests/auth.test.js` | Returns `409 Conflict` | Returned `409` on duplicate email | **PASSED** |
| Public registration attempting `role: 'admin'` | `backend/tests/auth.test.js` | Blocked from creating an admin account | Rejected with `400` by `registerValidator` (`authController.js` also enforces `403`) | **PASSED** |
| Login with valid credentials vs wrong password (`POST /api/auth/login`) | `backend/tests/auth.test.js` | Valid -> `200` without password hash; invalid -> `401` | Valid returned `200` (`role: 'ngo'`); invalid returned `401` | **PASSED** |
| Admin login (`POST /api/auth/admin/login`) blocking Donor/NGO and invalid passwords | `backend/tests/adminModule.test.js` | Donor/NGO -> `403`; wrong admin password -> `401`; valid Admin -> `200` | Enforced `403` for Donor/NGO, `401` for wrong password, `200` for Admin | **PASSED** |
| Login & NGO Registration UI redirection (`LoginPage`, `RegisterPage`) | `frontend/src/tests/AuthAndRouting.test.jsx` | Redirects Donor to `/donor/overview` and NGO to `/ngo/overview` | Passed in JSDOM with mocked API endpoints | **PASSED** |
| Login attempt by a deactivated (`inactive`) user account | Static code review (`authController.js`) | Returns `403 Forbidden` | Guard exists in `authController.js` & `middleware/auth.js`, but was not executed in `auth.test.js` | **NOT TESTED** |

---

## 6. Login Controller Screenshot Review, JWT Authentication & Cookie Handling

### Static Code Review of the Attached Login Controller Screenshot
Inspected the attached VS Code screenshot of `backend/controllers/authController.js` (lines 81–95) alongside the actual source files (`backend/controllers/authController.js`, `backend/utils/jwt.js`, `backend/models/User.js`, `backend/utils/apiResponse.js`, `backend/middleware/errorHandler.js`, `backend/config/env.js`, and `frontend/src/services/api.js`):

1. **JWT Generation (`const token = signToken(user)`)** — `backend/utils/jwt.js` (lines 4–13):
   - Signs `{ id: user._id.toString(), role: user.role }` using `env.jwtSecret` and `{ expiresIn: env.jwtExpiresIn }` (defaults to `'7d'`).
   - Only `id` and `role` are embedded in the token payload (no password hash or personal profile fields).
   - `backend/config/env.js` (lines 20–25) throws a fatal startup error if `JWT_SECRET` is empty when `NODE_ENV === 'production'`, while assigning a local fallback secret in non-production environments.
2. **Cookie Handling (`res.cookie('foodbridge_token', token, getCookieOptions())`)** — `backend/utils/jwt.js` (lines 19–27):
   - Sets `httpOnly: true`, `secure: env.nodeEnv === 'production'`, `sameSite: env.nodeEnv === 'production' ? 'strict' : 'lax'`, `maxAge: 7 * 24 * 60 * 60 * 1000` (7 days), and `path: '/'`.
   - **Important Security Caveats Observed in Code**:
     - `login()` also returns `token` inside the JSON body (`{ user: safeUser, token }`), and `frontend/src/services/api.js` stores it in `sessionStorage` (`foodbridge_auth_token`) to send `Authorization: Bearer <token>`. Because `sessionStorage` is readable by JavaScript, an XSS bug could expose the bearer token within that tab even though the cookie itself is `HttpOnly`.
     - Cookie `maxAge` is hardcoded to 7 days and does not automatically adjust if `JWT_EXPIRES_IN` is set to a shorter value.
     - `logout()` (`authController.js`, line 142) calls `res.clearCookie('foodbridge_token', { path: '/' })` without passing `httpOnly`, `secure`, or `sameSite` options, and JWTs remain statelessly valid until expiration if retained outside the cleared client storage.
3. **User Serialization (`const safeUser = user.toJSON()`)** — `backend/models/User.js` (lines 87–93):
   - Because `login()` fetches `.select('+password')` in order to run `user.comparePassword(password)`, calling `user.toJSON()` triggers the schema `toJSON.transform`, which explicitly executes `delete ret.password; delete ret.__v; return ret;`.
   - This excludes `password` and `__v` from the `user` object sent in the login response.
4. **Successful Login Response (`sendSuccess(res, 200, 'Login successful', { user: safeUser, token })`)** — `backend/utils/apiResponse.js` (lines 1–13):
   - Returns `{ success: true, message: 'Login successful', data: { user: safeUser, token } }` with HTTP `200`.
5. **Centralized Error Forwarding (`catch (err) { return next(err); }`)** — `backend/middleware/errorHandler.js` (lines 9–57):
   - Passes `ApiError` instances (`401 Invalid email or password`, `403` deactivated account) and unexpected exceptions to Express's central `errorHandler`.
   - In `production`, `statusCode >= 500` errors replace `message` with `'An unexpected server error occurred. Please try again later.'` and omit `errors`; stack traces are never serialized in JSON responses.

### Executed Tests Related to JWT & Serialization

| Test Case | Source / Suite | Expected Result | Observed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Password exclusion in `POST /api/auth/register` and `POST /api/auth/login` responses | `backend/tests/auth.test.js` | `res.body.data.user.password` is `undefined` | Verified `undefined` on register and login responses | **PASSED** |
| `Set-Cookie` attributes (`HttpOnly`, `SameSite`, `Secure`) & production `JWT_SECRET` guard | Static code review (`utils/jwt.js`, `config/env.js`) | Cookie header includes `HttpOnly`/`SameSite`, and missing prod `JWT_SECRET` aborts startup | Not asserted in Jest or tested under `NODE_ENV=production` | **NOT TESTED** |
| Cookie-only authentication (`foodbridge_token` cookie without `Authorization` header) | Static code review (`middleware/auth.js`) | `GET /api/auth/me` authenticates from cookie | Backend tests used `Bearer` headers only | **NOT TESTED** |
| Logout endpoint (`POST /api/auth/logout`) | Static code review (`authController.js`) | Clears `foodbridge_token` cookie and returns `200` | Not called in Jest or Vitest runtime tests | **NOT TESTED** |

---

## 7. Protected Routes & Role-Based Authorization

| Test Case | Source / Suite | Expected Result | Observed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Unauthenticated request to `GET /api/auth/me` | `backend/tests/auth.test.js` | Returns `401 Unauthorized` | Returned `401` | **PASSED** |
| Donor accessing `/api/dashboard/ngo` or `/api/admin/users` | `backend/tests/auth.test.js` | Returns `403 Forbidden` | Both returned `403` | **PASSED** |
| NGO accessing `/api/dashboard/donor` or `POST /api/donations` | `auth.test.js` & `donations.test.js` | Returns `403 Forbidden` | Both returned `403` | **PASSED** |
| Donor and NGO accessing all 7 `/api/admin/*` endpoints | `backend/tests/adminModule.test.js` | All return `403 Forbidden` | All 14 cross-role requests returned `403` | **PASSED** |
| Frontend `RoleBasedRoute` redirecting NGO away from `/admin/overview` | `frontend/src/tests/AuthAndRouting.test.jsx` | Redirects to `/ngo/overview` | Rendered `NGO Overview` in JSDOM | **PASSED** |

---

## 8. Donor Functionality

| Test Case | Source / Suite | Expected Result | Observed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Create valid food donation (`POST /api/donations`) | `backend/tests/donations.test.js` | Returns `201` with `remainingQuantity` equal to `quantity` | Returned `201` (`remainingQuantity: 50`) | **PASSED** |
| Reject expired food and `expiryDate <= preparationDate` | `backend/tests/donations.test.js` | Returns `400 Bad Request` | Both invalid cases returned `400` | **PASSED** |
| Update eligible donation (`PUT /api/donations/:id`) | `backend/tests/donations.test.js` | Returns `200` and updates `foodName` & `remainingQuantity` | Returned `200` (`Vegetable Pulao`, `remainingQuantity: 60`) | **PASSED** |
| Reject invalid `pincode` on update (`PUT /api/donations/:id`) | `backend/tests/donations.test.js` | Returns `400 Bad Request` | Returned `400` after validation fix | **FIXED** |
| Reject invalid `startDate` on donor history (`GET /api/donations/my-donations`) | `backend/tests/donations.test.js` | Returns `400 Bad Request` | Returned `400` after date validation fix | **FIXED** |
| Block deletion of donation with completed pickup (`DELETE /api/donations/:id`) | `backend/tests/requestsAndPickup.test.js` | Returns `400 Bad Request` | Returned `400` | **PASSED** |
| Donor dashboard KPIs (`GET /api/dashboard/donor`) | `backend/tests/adminAndNotifications.test.js` | Returns `200` with donation metrics | Returned `200` (`totalDonations >= 3`) | **PASSED** |
| Donor Add Donation UI submission -> My Donations (`AddDonationPage`) | `frontend/src/tests/WorkflowsAndDashboards.test.jsx` | Invokes `donationApi.create` and renders listing | Passed in JSDOM with mocked API endpoints | **PASSED** |
| Multipart image upload (`Multer` JPG/PNG/WEBP <= 5MB) | Static code review (`middleware/upload.js`) | Saves file to `backend/uploads/` and serves under `/uploads/` | No multipart file upload test executed | **NOT TESTED** |

---

## 9. NGO Functionality

| Test Case | Source / Suite | Expected Result | Observed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Exclude expired listings from NGO explore (`GET /api/donations`) | `backend/tests/donations.test.js` | Syncs expired listing to `Expired` and excludes it from results | Returned `200` with `0` expired matches | **PASSED** |
| Rule-based recommended donations (`GET /api/donations/recommended`) | `backend/tests/adminAndNotifications.test.js` | Returns scored listings with `matchReasons` | Returned non-empty `recommendations` and `matchReasons` | **PASSED** |
| NGO dashboard KPIs (`GET /api/dashboard/ngo`) | `backend/tests/adminAndNotifications.test.js` | Returns `200` with available donation count & stats | Returned `200` (`availableDonations > 0`) | **PASSED** |
| Notification list & mark-as-read (`GET /api/notifications`, `PATCH /:id/read`) | `backend/tests/adminAndNotifications.test.js` | Returns unread count and marks notification `isRead: true` | Returned `200` (`isRead: true`) | **PASSED** |
| NGO Explore UI search, filter, request modal & notification dropdown | `frontend/src/tests/WorkflowsAndDashboards.test.jsx` | Calls filtered `donationApi.list`, `requestApi.create`, displays notifications | Passed in JSDOM with mocked API endpoints | **PASSED** |

---

## 10. Admin Functionality

| Test Case | Source / Suite | Expected Result | Observed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Admin dashboard KPIs & 5 Recharts datasets (`GET /api/admin/dashboard`) | `backend/tests/adminModule.test.js` | Returns `200` with user/donation/meal stats and 5 chart arrays | Returned `200` (`11` users, `15` donations, `260` meals, 5 datasets) | **PASSED** |
| User pagination, self-deactivation guard, and `role` modification guard | `backend/tests/adminModule.test.js` | Paginates users; self-deactivation & `role` tamper return `400` | Paginated (`5/11`, 3 pages); both guards returned `400` | **PASSED** |
| User status toggle + `AuditLog` creation (`PATCH /api/admin/users/:id/status`) | `backend/tests/adminAndNotifications.test.js` | Updates `accountStatus` and creates `USER_DEACTIVATED` audit log | Status toggled and `USER_DEACTIVATED` verified in `/api/admin/audit-logs` | **PASSED** |
| Deactivate second admin while keeping 1 active admin | `backend/tests/adminModule.test.js` | Returns `200` and leaves 1 active admin | Returned `200` and confirmed `activeCount === 1` | **PASSED** |
| Negative API call attempting to deactivate the last active admin by another admin | Static code review (`adminController.js`) | Returns `400 Cannot deactivate the last active administrator account` | Guard exists in `adminController.js`, but negative API case was not directly called in `adminModule.test.js` | **NOT TESTED** |
| Donor & NGO management detail endpoints (`/api/admin/donors/:id`, `/ngos/:id`) | `backend/tests/adminModule.test.js` | Returns stats and donation/request histories | Returned `200` with non-empty histories | **PASSED** |
| Donation moderation (`DELETE /api/admin/donations/:id`) & completed-record block | `backend/tests/adminModule.test.js` | Non-completed -> `200` (`Removed`); completed -> `400` | Completed returned `400`; available marked `Removed` (`200`) | **PASSED** |
| Admin analytics (`GET /api/admin/analytics`) & invalid `startDate` handling | `backend/tests/adminAndNotifications.test.js` | Valid -> `200`; `?startDate=not-a-date` -> `400` | Valid returned `200` (`260` meals); invalid `startDate` returned `400` | **FIXED** |
| Admin Login, Dashboard, User, Donor & NGO Management UI workflows | `frontend/src/tests/AdminModule.test.jsx` | Renders stats, pagination, confirmation modal, history modals | All 4 Vitest UI tests passed with mocked API endpoints | **PASSED** |

---

## 11. Donation Request, Approval & Pickup Verification Workflow

| Test Case | Source / Suite | Expected Result | Observed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Full flow: NGO request -> Donor approve -> Pickup verification | `backend/tests/requestsAndPickup.test.js` | Transitions `Pending` -> `Ready for Pickup` (`FB-XXXXXXXX`) -> `Completed` | Completed full workflow with valid `FB-` pickup code | **PASSED** |
| Wrong pickup code & code reuse after completion | `backend/tests/requestsAndPickup.test.js` | Both rejected with `400` | Both returned `400` | **PASSED** |
| Duplicate approval on already-approved request | `backend/tests/requestsAndPickup.test.js` | Returns `400` | Returned `400` | **PASSED** |
| Expired donation request/approval block & donor rejection (`PATCH /:id/reject`) | `backend/tests/requestsAndPickup.test.js` | Expired request -> `400`; reject -> `200` (`Rejected`) | Expired blocked (`400`); rejection returned `200` (`Rejected`) | **PASSED** |
| NGO pending request cancellation (`PATCH /api/requests/:id/cancel`) | Static code review (`requestService.js`) | Cancels pending request and notifies donor | Not executed in Jest or Vitest suites | **NOT TESTED** |

---

## 12. Quantity Validation & Duplicate Request Prevention

| Test Case | Source / Suite | Expected Result | Observed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Duplicate active request by same NGO on same donation | `backend/tests/requestsAndPickup.test.js` | Returns `409 Conflict` | Returned `409` | **PASSED** |
| Simultaneous approval race condition (`Promise.all` 20 + 20 on 30-unit listing) | `backend/tests/requestsAndPickup.test.js` | One returns `200`, one returns `400`; `remainingQuantity=10`, `reservedQuantity=20` | `[200, 400]` observed; DB quantities exact | **PASSED** |

---

## 13. API Error Handling

| Test Case | Source / Suite | Expected Result | Observed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Operational HTTP status responses (`400`, `401`, `403`, `409`) | All 5 `backend/tests/*.test.js` suites | Consistent `{ success: false, message }` envelope | Verified across all executed backend integration tests | **PASSED** |
| `404` unknown route handler (`notFoundHandler`) & malformed MongoDB `CastError` | Static code review (`errorHandler.js`) | Returns `404` / `400` cleanly | Not directly targeted in Jest suites | **NOT TESTED** |
| Rate limiter `429` enforcement (`authRateLimiter`) | Static code review (`rateLimiters.js`) | Blocks >30 requests / 15 min per IP | Skipped when `NODE_ENV=test` | **NOT TESTED** |

---

## 14. Identified Errors & Debugging

During audit of the existing codebase, two genuine input-validation gaps were found (none caused failures in the pre-existing 22 backend or 10 frontend tests):

1. **Invalid Date Query Parameters (`analyticsService.js` & `donationService.js`)**:
   - `getAdminAnalytics` (`GET /api/admin/analytics`) and `getMyDonations` (`GET /api/donations/my-donations`) passed `new Date(query.startDate)` and `new Date(query.endDate)` directly into Mongoose filters/aggregations without checking `Number.isNaN(date.getTime())`.
2. **Incomplete Donation Update Validation (`donationValidator.js`)**:
   - `updateDonationValidator` (`PUT /api/donations/:id`) did not enforce the `pincode` format regex (`/^[0-9A-Za-z\-\s]{4,12}$/`) or max-length limits (`pickupAddress` <= 300, `description` <= 1000, `storageInstructions` <= 300) enforced in `createDonationValidator`.

---

## 15. Actual Source-Code Modifications Made to Resolve Errors

1. **`backend/services/analyticsService.js`**: Imported `ApiError` and validated `startDate` / `endDate` in `getAdminAnalytics`, throwing `400` (`Invalid startDate format` / `Invalid endDate format`) on invalid dates.
2. **`backend/services/donationService.js`**: Added identical `Number.isNaN(date.getTime())` checks for `startDate` / `endDate` in `getMyDonations`.
3. **`backend/validators/donationValidator.js`**: Added `pincode` regex and `pickupAddress`/`description`/`storageInstructions` max-length checks to `updateDonationValidator`.
4. **`backend/tests/adminAndNotifications.test.js` & `backend/tests/donations.test.js`**: Added regression assertions for invalid `startDate` on `/api/admin/analytics` and `/api/donations/my-donations`, and invalid `pincode` on `PUT /api/donations/:id`.

---

## 16. Retesting & Final Results

All automated test suites, the Vite production build, and the live backend startup check were executed **after** the final source-code modifications:

| Verification Run | Working Directory | Command Executed | Passed | Failed | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Backend Integration Suite | `backend/` | `npm test` (`cross-env NODE_ENV=test jest --runInBand --forceExit`) | 5 suites / 22 tests | 0 | **PASSED** |
| Frontend Unit & Workflow Suite | `frontend/` | `npm test` (`vitest run`) | 3 files / 10 tests (mocked APIs) | 0 | **PASSED** |
| Frontend Production Build | `frontend/` | `npm run build` (`vite build`) | 1 build (2,103 modules) | 0 | **PASSED** |
| Live Backend Startup & API Check | `backend/` | `node server.js` + `GET /api/health` & `/api/dashboard/public-impact` | 2 endpoints (`200 OK`) | 0 | **PASSED** (in-memory fallback) |

- **Failed Tests**: `0` failures across all executed commands and suites.
- **Not Tested in This Environment**: Persistent local/Docker/Atlas MongoDB persistence, replica-set transactions, live interactive browser UI flows on `:5173`, Multer multipart image upload, `POST /api/auth/logout`, `PATCH /api/requests/:id/cancel`, deactivated-user login, negative last-active-admin API call, `Set-Cookie`/cookie-only auth headers, direct `404`/`CastError` endpoint assertions, `NODE_ENV=production` `JWT_SECRET` guard, and `429` rate limiting.
