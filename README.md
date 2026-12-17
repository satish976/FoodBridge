# FoodBridge — Smart Food Donation and Redistribution Platform

> **"Connecting Surplus Food to Those Who Need It."**

---

## 1. Project Name
**FoodBridge – Smart Food Donation and Redistribution Platform**

---

## 2. Project Overview
FoodBridge is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application built to streamline surplus food rescue and redistribution. It connects food donors (restaurants, hotels, supermarkets, caterers, and individuals) with verified NGOs and charitable organizations while giving platform administrators full operational visibility, moderation controls, and database-driven analytics.

---

## 3. Problem Statement
Large quantities of safe, edible surplus food from restaurants, events, hotels, and supermarkets go to waste every day because donors lack a fast, structured channel to notify nearby NGOs before food spoils. Conversely, charitable organizations struggle with fragmented coordination, uncertain food availability, unverified pickups, and no centralized tracking of community impact.

---

## 4. Proposed Solution
FoodBridge provides a unified, role-based redistribution ecosystem:
- **Donors** publish time-bound surplus food listings with preparation/expiry windows, pickup addresses, and storage instructions.
- **NGOs** discover available food via multi-criteria search/filters and rule-based location matching, submit structured requests, and verify collection using one-time cryptographic pickup verification codes.
- **System Safeguards** enforce atomic quantity reservation (preventing over-allocation), hide expired listings automatically, persist in-app notifications, and record administrative audit logs.

---

## 5. Main Features
- **Public Landing Page & Real-Time Impact Tracker** backed by MongoDB aggregation APIs (`Total Food Donations`, `Meals Redistributed`, `Registered Donors`, `Partner NGOs`).
- **Secure JWT + Role-Based Authentication** with `bcryptjs` password hashing, HTTP-only cookies + Bearer token support, and rate-limited auth endpoints.
- **Donor Workflow**: Overview KPIs, Create/Edit/Delete donations with optional image upload, Approve/Reject NGO requests with pickup verification code generation, and filterable Donation History.
- **NGO Workflow**: Overview with **"Recommended Donations for Your Organization"**, Explore Donations (search, category/city/quantity/expiry/availability filters, sorting), Request submission, Approved Donations pickup view, One-Time Pickup Code Verification, and Donation History.
- **Admin Dashboard**: Live Recharts analytics (30-day activity line chart, category pie chart, monthly bar chart, request status bar chart), User Activation/Deactivation, Donor/NGO activity monitoring, Donation moderation, Date-Range Reports, and Audit Logs.
- **Food Expiry Urgency Alerts**: Calculated dynamically from `expiryDate` (`Green` > 24h, `Orange` < 24h, `Red` < 6h, `Expired` hidden from new requests and blocked from approval).
- **In-App Notifications**: Database-persisted unread counter, dropdown feed, mark-as-read, and mark-all-as-read.

---

## 6. User Roles
| Role | Capabilities | Restricted From |
| :--- | :--- | :--- |
| **Donor** (`donor`) | Create/edit/delete eligible donations, view & approve/reject NGO requests, view pickup codes, manage profile | Requesting food, verifying NGO pickups, admin tools, public admin registration |
| **NGO** (`ngo`) | Browse/search/filter donations, view recommendations, submit/cancel requests, verify pickup codes, view pickup history | Creating/editing/deleting donations, approving requests, admin tools |
| **Admin** (`admin`) | View platform KPIs & Recharts analytics, activate/deactivate users, remove inappropriate listings (with audit log), view reports | Public self-registration (created only via seed/admin setup), altering completed transaction records |

---

## 7. Technology Stack
- **Frontend**: React 18, JavaScript, HTML5, CSS3, Tailwind CSS, React Router DOM v6, Axios, Recharts, Lucide React, Vite
- **Backend**: Node.js, Express.js, REST APIs, Helmet, CORS, Express Rate Limit, Express Validator, Morgan, Multer, Cookie Parser
- **Database**: MongoDB, Mongoose ODM
- **Security**: JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, HMAC-SHA256 + AES-256-GCM one-time pickup verification codes
- **Testing**: Jest + Supertest + `mongodb-memory-server` (Backend), Vitest + React Testing Library + JSDOM (Frontend), Postman Collection

---

## 8. Application Architecture
```text
Food-Bridge/
├── backend/
│   ├── config/          # Environment loader & MongoDB connection (with dev fallback option)
│   ├── controllers/     # Express request handlers
│   ├── middleware/      # JWT auth, role checks, validation, rate limit, Multer upload, errors
│   ├── models/          # Mongoose schemas (User, Donation, DonationRequest, Notification, AuditLog)
│   ├── routes/          # Modular REST route definitions
│   ├── scripts/         # Development demonstration seeder
│   ├── services/        # Business logic (atomic reservation, pickup verification, matching, analytics)
│   ├── tests/           # Jest + Supertest integration test suites
│   ├── utils/           # ApiError, response formatter, JWT & pickup code crypto helpers
│   ├── validators/      # express-validator rules
│   ├── app.js           # Express application setup
│   └── server.js        # HTTP server entry point
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable UI (Navbar, Sidebar, StatCard, DonationCard, ConfirmDialog, etc.)
│   │   ├── context/     # AuthContext & ToastContext
│   │   ├── pages/       # Public, Auth, Donor, NGO, and Admin pages
│   │   ├── routes/      # ProtectedRoute & RoleBasedRoute
│   │   ├── services/    # Centralized Axios instance & API endpoint wrappers
│   │   ├── tests/       # Vitest + React Testing Library suites
│   │   └── utils/       # Date formatters, expiry urgency logic, image URL resolver
│   └── vite.config.js
├── postman/             # FoodBridge.postman_collection.json
├── docker-compose.yml   # Local MongoDB 7 container definition
├── .env.example         # Environment configuration template
└── README.md
```

---

## 9. Database Collections
1. **`users`**: Account credentials (hashed password), role (`donor` | `ngo` | `admin`), `accountStatus` (`active` | `inactive`), and role-specific `donorProfile` / `ngoProfile`. Unique index on `email`.
2. **`donations`**: Surplus food listings (`donorId`, `foodName`, `category`, `quantity`, `remainingQuantity`, `reservedQuantity`, `completedQuantity`, `unit`, `preparationDate`, `expiryDate`, `pickupAddress`, `city`, `state`, `pincode`, `storageInstructions`, `image`, `status`). Indexed on `{ status, expiryDate }`, `{ city, category, status }`, `{ donorId, createdAt }`.
3. **`donationrequests`**: NGO requests (`donationId`, `ngoId`, `donorId`, `requestedQuantity`, `approvedQuantity`, `beneficiaryCount`, `pickupContact`, `pickupPhone`, `message`, `status`, `rejectionReason`, `pickupCodeHash`, `pickupCodeEncrypted`, `pickupCompletedAt`).
4. **`notifications`**: Persisted alerts (`userId`, `title`, `message`, `type`, `relatedDonationId`, `relatedRequestId`, `isRead`, `createdAt`).
5. **`auditlogs`**: Administrative action records (`performedBy`, `action`, `targetType`, `targetId`, `description`, `metadata`, `createdAt`).

---

## 10. Installation Instructions
Prerequisites:
- **Node.js** v18+ (tested with Node.js `v22.15.0` and npm `11.19.1`)
- **MongoDB** (MongoDB Community Server, Docker Desktop with `docker-compose.yml`, or MongoDB Atlas)

Clone or navigate to the project root (`Food-Bridge/`) and install dependencies for both backend and frontend.

---

## 11. Environment Configuration
Copy `.env.example` to `backend/.env` and configure values appropriate for your environment:
```powershell
Copy-Item .env.example backend\.env
```
Key variables in `backend/.env`:
- `PORT`: Backend API port (default `5000`)
- `NODE_ENV`: `development` | `production` | `test`
- `MONGO_URI`: MongoDB connection string (e.g. `mongodb://127.0.0.1:27017/foodbridge`)
- `USE_INMEMORY_MONGO_FALLBACK`: Set to `true` only in local development if you want an automatic ephemeral `mongodb-memory-server` fallback when no local `mongod` service is running; keep `false` in production.
- `JWT_SECRET`: Strong random secret string for signing JWTs and pickup code HMAC/encryption
- `JWT_EXPIRES_IN`: Token lifetime (default `7d`)
- `CLIENT_URL`: Frontend origin for CORS (default `http://localhost:5173`)
- `MAX_FILE_SIZE_MB`: Max food image upload size in MB (default `5`)
- `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_DEMO_PASSWORD`: Development-only seed settings (never commit `.env` or real credentials).

---

## 12. MongoDB Setup
Choose any one of the following options:
1. **Local MongoDB Community Server**: Install MongoDB Community Server for Windows and ensure the MongoDB service is running on `127.0.0.1:27017`.
2. **Docker Compose**: Run `docker compose up -d` from the repository root (`Food-Bridge/`) to start `mongo:7` on port `27017`.
3. **MongoDB Atlas**: Set `MONGO_URI` in `backend/.env` to your Atlas connection string.
4. **Local Dev Ephemeral Fallback**: If local `mongod` is temporarily unavailable during development, setting `USE_INMEMORY_MONGO_FALLBACK=true` in `backend/.env` starts an in-memory MongoDB instance and auto-seeds demo data on startup (data resets on restart).

---

## 13. Backend Setup
```powershell
cd backend
npm install
```

---

## 14. Frontend Setup
```powershell
cd frontend
npm install
```

---

## 15. How to Run the Application
Open two PowerShell terminals in VS Code:

**Terminal 1 (Backend API):**
```powershell
cd backend
npm run dev
```
The API server starts on `http://localhost:5000`.

**Terminal 2 (Frontend Vite Dev Server):**
```powershell
cd frontend
npm run dev
```
The React app starts on `http://localhost:5173` and proxies `/api` and `/uploads` requests to `http://localhost:5000`.

---

## 16. Demo Data Instructions
To populate a persistent MongoDB database with demonstration records (1 development admin account, 5 Bengaluru donors, 5 Bengaluru NGOs, 15 food listings across Jayanagar, JP Nagar, BTM Layout, Basavanagudi, and Rajajinagar, 10 requests, and sample notifications):
1. Ensure `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, and `SEED_DEMO_PASSWORD` are set in your local `backend/.env`.
2. Run:
   ```powershell
   cd backend
   npm run seed
   ```
3. Sign in using the seeded demo email addresses (for example `donor.jayanagar@foodbridge.demo`, `ngo.jayanagar@foodbridge.demo`, or your configured `SEED_ADMIN_EMAIL`) with the passwords you configured in `backend/.env`. All seeded records are flagged with `isDemoData: true`.

### Creating the First Administrator Account Only
To provision only the initial administrator account (without seeding sample donors/NGOs/donations), configure `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `backend/.env` and run:
```powershell
cd backend
npm run seed:admin
```
Then sign in via the dedicated Admin Portal at `http://localhost:5173/admin/login`.

---

## 17. API Documentation
Import `postman/FoodBridge.postman_collection.json` into Postman for ready-to-run API requests.

| Group | Method & Path | Access | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register` | Public | Register Donor or NGO (Admin registration blocked) |
| | `POST /api/auth/login` | Public | Authenticate user and issue JWT + HTTP-only cookie |
| | `POST /api/auth/admin/login` | Public (Admin only) | Dedicated Admin portal login enforcing `role === 'admin'` |
| | `GET /api/auth/me` | Authenticated | Get currently authenticated user |
| | `POST /api/auth/logout` | Public | Clear session cookie |
| **Donations** | `POST /api/donations` | Donor | Create donation listing (multipart image supported) |
| | `GET /api/donations` | Authenticated | Search, filter, sort eligible active donations |
| | `GET /api/donations/recommended` | NGO | Rule-based city/urgency/category matched donations |
| | `GET /api/donations/my-donations` | Donor | List donor's donations with request counts |
| | `GET /api/donations/:id` | Authenticated | View full donation details |
| | `PUT /api/donations/:id` | Donor (Owner) | Update eligible donation safely |
| | `DELETE /api/donations/:id` | Donor (Owner) | Delete donation (blocked if completed transactions exist) |
| **Requests** | `POST /api/requests` | NGO | Submit food request (duplicate/over-request blocked) |
| | `GET /api/requests/my-requests` | NGO | View NGO's submitted requests |
| | `GET /api/requests/received` | Donor | View requests received for donor's listings |
| | `GET /api/requests/:id` | Owner / Admin | View single request details |
| | `PATCH /api/requests/:id/approve` | Donor (Owner) | Atomically reserve quantity & generate pickup code |
| | `PATCH /api/requests/:id/reject` | Donor (Owner) | Reject pending request with optional reason |
| | `PATCH /api/requests/:id/cancel` | NGO (Owner) | Cancel pending request |
| | `POST /api/requests/:id/verify-pickup` | NGO (Owner) | Verify one-time pickup code and complete pickup |
| **Notifications** | `GET /api/notifications` | Authenticated | List notifications & unread count |
| | `PATCH /api/notifications/:id/read` | Authenticated | Mark one notification as read |
| | `PATCH /api/notifications/read-all` | Authenticated | Mark all notifications as read |
| **Dashboards** | `GET /api/dashboard/public-impact` | Public | Real-time aggregated impact tracker metrics |
| | `GET /api/dashboard/donor` | Donor | Donor KPIs and recent activity |
| | `GET /api/dashboard/ngo` | NGO | NGO KPIs, recommendations, and recent requests |
| | `GET /api/dashboard/admin` | Admin | Platform KPIs and 4 Recharts datasets |
| **Admin** | `GET /api/admin/dashboard` | Admin | Admin KPIs and 5 Recharts aggregation datasets |
| | `GET /api/admin/users` | Admin | Search, filter, and paginate all users |
| | `PATCH /api/admin/users/:id/status` | Admin | Activate/deactivate account (protects self & last active admin) + audit log |
| | `GET /api/admin/donors` | Admin | Donor profiles and donation stats (paginated) |
| | `GET /api/admin/donors/:id` | Admin | Donor profile, stats, and donation history |
| | `GET /api/admin/ngos` | Admin | NGO profiles and pickup stats (paginated) |
| | `GET /api/admin/ngos/:id` | Admin | NGO profile, stats, and request history |
| | `GET /api/admin/donations` | Admin | All platform donations with filters |
| | `DELETE /api/admin/donations/:id` | Admin | Moderate non-completed listing + audit log |
| | `GET /api/admin/requests` | Admin | All platform requests |
| | `GET /api/admin/analytics` | Admin | Date-range filtered reports |
| | `GET /api/admin/audit-logs` | Admin | Recent administrative audit records |
| **Profile** | `GET /api/users/profile` | Authenticated | Fetch user profile |
| | `PUT /api/users/profile` | Authenticated | Update personal & organization details |
| | `PATCH /api/users/change-password` | Authenticated | Verify current password and update securely |

---

## 18. Testing Instructions
**Backend Integration Tests (Jest + Supertest + MongoDB Memory Server):**
```powershell
cd backend
npm test
```
Covers registration, duplicate email prevention, admin registration block, login & invalid credentials, RBAC enforcement, donation creation/expiry validation, request submission, concurrent approval over-allocation prevention, pickup code verification & non-reusability, notifications, and admin analytics.

**Frontend Unit & Workflow Tests (Vitest + React Testing Library):**
```powershell
cd frontend
npm test
```
Covers landing page impact rendering, login/registration flows, role-based routing protection, donor donation creation, NGO search/filtering/request submission, and notification dropdown interactions.

**Production Build Check:**
```powershell
cd frontend
npm run build
```

---

## 19. Security Features
- Passwords hashed with `bcryptjs` (10 salt rounds) and excluded from Mongoose queries (`select: false`) and JSON responses.
- Public registration strictly restricted to `donor` and `ngo` roles; `admin` creation is server/seed-only.
- JWT authentication supporting both `Authorization: Bearer` headers and `HttpOnly` cookies (`SameSite` configured).
- Strict role-based authorization middleware (`authorizeRoles`) and resource ownership checks on every mutation endpoint.
- Auth rate limiting via `express-rate-limit` on `/api/auth/login` and `/api/auth/register`.
- Security HTTP headers via `helmet`, restricted CORS origin, and `express-validator` request validation.
- Safe file uploads via `multer` (restricted to JPG, PNG, WEBP and max 5MB).
- Cryptographically random pickup verification codes (`crypto.randomBytes`), verified with `crypto.timingSafeEqual` against HMAC-SHA256 hashes, encrypted with AES-256-GCM only for authorized participants, and invalidated immediately upon completion to prevent reuse.

---

## 20. Screenshots
Add captured application screenshots under `docs/screenshots/` and link them here after running the UI locally:
- `Landing Page` — *Pending capture*
- `Donor Dashboard` — *Pending capture*
- `NGO Explore & Pickup Verification` — *Pending capture*
- `Admin Analytics Dashboard` — *Pending capture*

---

## 21. Known Limitations
- **MongoDB Transactions in Standalone Mode**: Multi-document ACID transactions require a MongoDB replica set or Atlas cluster. On standalone local `mongod` instances, `requestService.approveRequest` automatically falls back to an atomic conditional `findOneAndUpdate` + compensating rollback strategy to prevent over-allocation and duplicate approvals.
- **Email / Password Reset Delivery**: No outbound SMTP provider is configured for local assessment setups, so self-service email password reset links are intentionally omitted; authenticated users can change passwords via their Profile settings, and administrators manage account access.
- **Local Image Storage**: Uploaded food images are stored locally on disk under `backend/uploads/` rather than cloud object storage (e.g., S3).

---

## 22. Future Enhancements
- Real-time WebSocket push updates (Socket.IO) for instant request/approval alerts.
- Map-based geospatial proximity matching (`2dsphere` GeoJSON indexes) using coordinates.
- Cloud object storage integration for food photos and automated PDF impact certificates.
- Outbound email / SMS alerts for expiring donations and pickup reminders.

---

## 23. AI Development Tool Experience & Code0 Documentation

> **Tooling Distinction Note**: Initial project scaffolding, MERN architecture implementation, and automated test suites were built using Antigravity. The Code0 sections below are documentation templates prepared for independent Code0 VS Code extension activities performed by the developer; fill in each template with actual Code0 sessions as they occur.

### Activity 1: Application Architecture Understanding
- **Task performed**: *(To be completed after independent Code0 session)*
- **How Code0 assisted**: *(Describe queries/explanations used in Code0 VS Code extension)*
- **Changes implemented**: *(List architectural notes or adjustments made)*
- **What I independently verified**: *(Describe how you verified folder structure, routes, and data flow)*
- **Final outcome**: *(Summarize outcome)*

### Activity 2: REST API Development
- **Task performed**: *(To be completed after independent Code0 session)*
- **How Code0 assisted**: *(Describe Code0 assistance on controllers/routes/validators)*
- **Changes implemented**: *(List endpoints or middleware created/updated)*
- **What I independently verified**: *(Describe Postman / Supertest checks executed)*
- **Final outcome**: *(Summarize outcome)*

### Activity 3: MongoDB Schema and Integration
- **Task performed**: *(To be completed after independent Code0 session)*
- **How Code0 assisted**: *(Describe Code0 assistance on Mongoose schemas, indexes, or queries)*
- **Changes implemented**: *(List schema/service updates)*
- **What I independently verified**: *(Describe database queries, atomic reservation, or seed checks)*
- **Final outcome**: *(Summarize outcome)*

### Activity 4: React Component Development
- **Task performed**: *(To be completed after independent Code0 session)*
- **How Code0 assisted**: *(Describe Code0 assistance on React components, hooks, or Tailwind UI)*
- **Changes implemented**: *(List components/pages refined)*
- **What I independently verified**: *(Describe browser checks and Vitest component tests)*
- **Final outcome**: *(Summarize outcome)*

### Activity 5: Debugging, Refactoring and Testing
- **Task performed**: *(To be completed after independent Code0 session)*
- **How Code0 assisted**: *(Describe Code0 assistance on debugging issues, refactoring, or tests)*
- **Changes implemented**: *(List fixes and test additions)*
- **What I independently verified**: *(Describe test runs and manual verification)*
- **Final outcome**: *(Summarize outcome)*
