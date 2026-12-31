# CampusRecover Backend

CampusRecover is a modular-monolith REST API for Renaissance University, Indore's lost-and-found workflow. It uses Node.js, Express, MongoDB/Mongoose, JWT authentication, bcrypt, Zod validation, Cloudinary/Multer image uploads, and database-backed notifications and audit logs.

## Run locally

Requirements: Node.js 20+ and MongoDB 6+ (a MongoDB Atlas URI also works).

```powershell
cd server
npm install
Copy-Item .env.example .env
# Set JWT_SECRET and MONGODB_URI in .env
npm run dev
```

The API listens on `http://localhost:5000` by default. `GET /health` is a process check; normal API operations require MongoDB.

## Provisioning

There is no public staff or administrator registration. Provision the first administrator from a controlled shell:

```powershell
$env:SEED_ADMIN_EMAIL = 'admin@renaissance.ac.in'
$env:SEED_ADMIN_PASSWORD = 'use-a-password-manager'
npm run seed:admin
```

Administrators can provision staff or additional administrators through `POST /api/admin/users/provision`. Campus locations can be seeded with administrator-controlled JSON:

```powershell
$env:SEED_LOCATIONS_JSON = '[{"name":"Central Library","buildingOrZone":"Academic Block","nearbyNames":[]}]'
npm run seed:locations
```

### Demo workspace

To populate every application collection with a repeatable presentation dataset, run:

```powershell
cd server
npm run seed:demo
```

The seeder is idempotent and creates sample users, locations, lost/found items, claims, handovers, notifications and audit logs. It prints the credentials when complete:

| Role | Login | Password |
| --- | --- | --- |
| Student | `RU2025000001` | `CampusRecover!2026` |
| Faculty / Staff | `faculty.demo@renaissance.ac.in` | `CampusRecover!2026` |
| Administrator | `admin.demo@renaissance.ac.in` | `CampusRecover!2026` |

Set `SEED_DEMO_PASSWORD` before running the command if you want a different shared demo password.

## Authentication

Student registration is `POST /api/auth/register/student` with `name`, `enrollmentNumber`, `password`, `department`, `course`, and optional `semester`. The enrollment format is controlled by `ENROLLMENT_REGEX` (default `^RU\d{10,12}$`).

Student login is `POST /api/auth/login/student`; staff/admin login is `POST /api/auth/login/staff`. Both set an HTTP-only JWT cookie. API clients may alternatively send `Authorization: Bearer <token>`. Use `GET /api/auth/me` and `POST /api/auth/logout` for session management.

## Main endpoints

| Area | Endpoints |
| --- | --- |
| Items | `POST /api/items/lost`, `POST /api/items/found`, `GET /api/items`, `GET /api/items/:id`, `PATCH /api/items/:id`, `PATCH /api/items/:id/close`, `GET /api/items/:id/matches` |
| Claims | `POST /api/claims`, `GET /api/claims/my`, `GET /api/claims/:id`, `PATCH /api/claims/:id/review`, `POST /api/claims/:id/dispute` |
| Handovers | `POST /api/handovers`, `GET /api/handovers/:id`, `PATCH /api/handovers/:id/complete` |
| Notifications | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` |
| Locations | `GET /api/locations`; administrator `POST`, `PATCH`, and `DELETE /api/locations/:id` |
| Administration | `/api/admin/dashboard`, `/users`, `/items`, `/claims`, `/custody`, `/unclaimed`, `/analytics/recovery`, `/audit-logs` |

Item list filters are query parameters: `keyword`, `category`, `location`, `dateFrom`, `dateTo`, `type`, `itemStatus`, `page`, `limit`, `sortBy`, and `sortOrder`. Item images use a multipart field named `images`; accepted formats are JPEG, PNG, WEBP, and GIF, with limits from environment configuration.

## Workflow rules

- Public staff/admin registration is impossible; administrators are seeded or provisioned by an administrator.
- Item physical custody (`NOT_APPLICABLE`, `WITH_FINDER`, `WITH_OFFICE`) is independent from report status (`OPEN`, `CLOSED`, `RETURNED`, `FLAGGED`).
- Claims store private answers and are returned only to the claimant, finder/reviewer, or administrator.
- Sensitive or high-value claims require administrator approval. A partial unique index plus transaction-aware service logic prevents two approved claims for one found item.
- Direct handovers are created/completed by the finder (or an administrator). Office handovers are administrator-controlled. Completion changes the item to `RETURNED` atomically where MongoDB transactions are available.
- Matching is isolated in `src/services/matchingService.js`: category must match, dates must be within the configured seven-day window and direction, and locations must be identical or configured as nearby. Exact locations rank first. A match is only a lead, not proof of ownership.
- Unclaimed monitoring reports old open found items after `UNCLAIMED_DAYS`; it never disposes of or deletes them.

## Response and security conventions

Success responses use `{ success: true, message, data }`; errors use `{ success: false, message, errors }`. Helmet, CORS allow-listing, authentication rate limits, secure cookie options, strict Zod schemas, Mongoose indexes, ownership checks, safe status transitions, Cloudinary file validation, and audit logging are enabled in the application.

Private item details and estimated values are excluded from list/public serialization. Password hashes are `select: false` and are never serialized.

## Tests

```powershell
npm test
```

The integration suite uses `mongodb-memory-server` and does not use the development database. It covers registration validation/duplicates, staff login, role protection, item filtering and matching, claim authorization and duplicate approvals, direct handover transitions, and notification privacy.
