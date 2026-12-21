# ClinicQ

**Clinic appointments and a live queue, with each patient's turn visible to the clinic team.**

Patients can arrive without knowing how long they will wait or when their turn will come. Clinics also need to coordinate appointment slots, avoid booking two patients into the same time, and handle missed appointments. ClinicQ lets patients find doctors, book or join a waitlist, and see a public board that displays queue tokens without exposing patient identities. Receptionists and doctors update the live queue, while administrators manage staff and review clinic activity.

## Getting started accounts

ClinicQ has no pre-made accounts. The first administrator is created by a seed script, and everyone else is created through the app.

### 1. Create the admin

Set these in `server/.env` (defaults are in `server/.env.example`):

    ADMIN_EMAIL=admin@clinicq.com
    ADMIN_PASSWORD=ChangeMe@123

Then run:

    npm run seed:admin --prefix server

The password needs at least 8 characters, with a letter and a number. Running the script again does nothing if an admin already exists. Use your own values if you prefer.

### 2. Create the rest of the demo data

| Role | How to create it |
|---|---|
| Doctor | Log in as admin, open **Staff**, click **Add staff**, choose Doctor (a specialization is required). A temporary password is shown once. |
| Receptionist | Same page, choose Receptionist. |
| Patient | Open `/register` and sign up (public registration always creates a patient). |

Staff accounts are forced to change the temporary password at first login. After a doctor logs in, they open **My schedule** and save their weekly hours, which makes them visible to patients.

### Quick demo path

1. Admin creates a doctor and a receptionist.
2. Doctor saves a schedule.
3. A patient registers and books a slot.
4. The receptionist checks the patient in.
5. The doctor calls the next patient.
6. Open `/board` to see the live queue.

## Features

### Patient

- Register as a patient and sign in.
- Search active doctors by name or specialization.
- Review a doctor's published weekly hours, breaks, and available slots.
- Book an appointment and receive a token based on the slot's position in the full day.
- View personal appointments and their current status.
- Cancel a booked appointment online until 60 minutes before its start time.
- Join a waitlist when a doctor's available slots are fully booked.
- Leave a waitlist entry that is still waiting.
- See a waitlist appointment after automatic promotion.
- View the public live board without signing in.
- Change a current or temporary password.

### Receptionist

- Review a doctor's appointments for a selected date.
- See currently free slots and book a walk-in appointment.
- Optionally associate a walk-in with an existing patient account by email.
- Cancel a booked appointment.
- Check in a booked patient on the appointment date.
- Mark a booked appointment as a no-show on or after its appointment date.
- See a summary of today's booked, arrived, in-consultation, completed, and no-show counts.
- Open the public live board.

### Doctor

- Set weekly working days, working hours, breaks, slot length, and booking horizon.
- Open a day view that shows every slot as free or booked, with the token, patient name, reason and status (no phone or email), and move between dates.
- Add and remove leave dates.
- View today's appointment list and queue summary.
- Start an arrived appointment and complete the consultation.
- See the patient name, appointment reason, token, and time in the doctor's queue.
- Report an active receptionist to the administrator.
- Review reports submitted by the doctor.
- Open the public live board.

### Admin

- Create doctor and receptionist accounts with temporary passwords.
- Filter and review staff accounts.
- Deactivate or reactivate staff accounts.
- Reset a staff member's password.
- Review, resolve, or dismiss doctor-submitted staff reports.
- Deactivate a doctor or receptionist through staff management or a report action.
- Review appointment, doctor, booking-source, and user statistics for 7, 14, or 30 days.
- Open the public live board.

### Public

- Open the home page and check API health.
- View the current public queue board.
- Filter the board to one doctor using its doctor selector.
- See doctor names, specializations, token numbers, and aggregate counts.
- No patient names, phone numbers, or emails are returned by the public board.

## Roles and permissions

The API uses bearer-token authentication and route-level `authorize()` checks.
Routes without an `authorize()` call may still require authentication.
In the table, “Any signed-in role” means patient, receptionist, doctor, or admin.

| Capability | Public | Patient | Receptionist | Doctor | Admin |
|---|---:|---:|---:|---:|---:|
| Check API health or view the public queue board | Yes | Yes | Yes | Yes | Yes |
| Register a patient account or log in | Yes | Yes | Yes | Yes | Yes |
| Read the doctor directory, profile, and computed slots | No | Yes | Yes | Yes | Yes |
| Read or change the signed-in account's password | No | Yes | Yes | Yes | Yes |
| Book an online appointment | No | Yes | No | No | No |
| View personal appointments and cancel an owned appointment | No | Yes | No | No | No |
| Join, view, or leave a personal waitlist entry | No | Yes | No | No | No |
| Book walk-in appointments | No | No | Yes | No | No |
| List appointments for a selected doctor and date | No | No | Yes | No | Yes |
| Cancel a booked appointment as clinic staff | No | No | Yes | No | Yes |
| Check in a booked patient or mark a no-show | No | No | Yes | No | No |
| View today's doctor queue | No | No | No | Yes | No |
| Start or complete a consultation for the assigned doctor | No | No | No | Yes | No |
| Manage a personal weekly schedule and leave dates | No | No | No | Yes | No |
| Submit and view personal receptionist reports | No | No | No | Yes | No |
| List active receptionists for report selection | No | No | No | Yes | Yes |
| Create, list, activate, deactivate, or reset staff accounts | No | No | No | No | Yes |
| List, resolve, or dismiss staff reports | No | No | No | No | Yes |
| View clinic statistics | No | No | No | No | Yes |
| View own day's free and booked slots | No | No | No | Yes | No |

### RBAC rules enforced by the API

- Public registration assigns the `patient` role in the controller.
  The registration schema does not accept a client-selected role.
- Staff accounts are created only by the admin-only staff route.
- Authentication loads the account from MongoDB on every request.
  Authorization uses that current database role, not the role stored in the token.
- Deactivation is checked on each authenticated request, so inactive accounts are rejected.
- Doctors can submit reports only about active receptionists.
- Only administrators can deactivate staff accounts.
- Staff-management routes reject targets other than doctors and receptionists.
  This prevents deactivating an admin through the API.
- Patients can list only their own appointments.
  A patient attempting to cancel another patient's appointment receives a not-found response.
- The public board returns tokens and doctor details, but no patient names, emails, or phone numbers.
- Receptionists can check in and mark no-shows; doctors can start and complete consultations.
- Doctors can change queue status only for their own appointments.

## How it works

### Slot generation

Slots are computed by a pure utility from a doctor's weekly schedule.
The application stores weekly rules, not a document for every potential slot.

The rules define enabled weekdays, opening and closing times, optional break times,
slot length, and the maximum number of days patients can book ahead.
The generator omits partial final slots and slots that overlap a break.
For today's availability, it removes slots whose start time has already passed.

Clinic dates use the `Asia/Kolkata` timezone.
Appointment dates are stored and compared as `YYYY-MM-DD` strings.
Times use 24-hour `HH:mm` strings.

### Double-booking prevention

The booking service first checks whether the requested slot appears available.
That check is useful for showing a clear message, but it is not sufficient for
concurrent requests: two requests can both see a free slot at the same time.

MongoDB enforces a unique partial index on `{ doctor, date, startTime }`
for appointments whose `slotHeld` value is `true`.
The first insert claims the slot; a competing insert is rejected by the database
and returned as a slot conflict.
This is optimistic concurrency: the application allows requests to proceed
without locking the slot in advance, then relies on the unique index to accept
only one successful write.

A second unique partial index prevents one registered patient from holding
more than one active appointment with the same doctor on the same date.
Walk-ins without a linked patient account are excluded from that patient index.

### Slot-number tokens

A token is the slot's one-based position in the doctor's complete working day.
The server numbers all generated slots before it filters out elapsed slots for
today, so a token does not change as the day progresses.

The token is therefore unique for a doctor and clinic date without a database
counter. Unbooked slots can leave gaps in the sequence.
The legacy `Counter` model remains in the source tree but is not used by booking.

### Doctor day view

Doctors see their own day as a grid of slots marked free or booked. A pure function merges the computed slots with that day's held appointments, matched by start time, and also flags slots whose end time has passed. The doctor-only endpoint returns patient names and reasons but never phone numbers or emails, and it allows past dates so a doctor can review earlier days.

### Waitlist promotion

Patients can join a waitlist only when the selected date has slots and every
remaining slot is unavailable.
When a booked appointment is cancelled, the server checks that slot for a
waiting entry and considers entries in creation order.

The service claims the first eligible waiting entry before trying to create
the replacement appointment. It skips inactive patients and patients who have
reached the no-show booking restriction.
If the appointment is created, the waitlist record is marked promoted and
linked to the appointment.

Promotion is attempted after cancellation; cancellation itself remains
successful if promotion fails.
The application does not send an email or SMS notification about promotion.

### Appointment status state machine

The implemented statuses are `booked`, `arrived`, `in_consultation`,
`completed`, `no_show`, and `cancelled`.

| Current status | Next status | Allowed role | Rule |
|---|---|---|---|
| `booked` | `arrived` | Receptionist | Appointment date must be today. |
| `arrived` | `in_consultation` | Assigned doctor | Appointment date must be today. |
| `in_consultation` | `completed` | Assigned doctor | Appointment date must be today. |
| `booked` | `no_show` | Receptionist | Appointment date must be today or earlier. |
| `booked` | `cancelled` | Patient, receptionist, or admin | Patients may cancel only their own appointment and must meet the cutoff. |

Status updates use a conditional database update that includes the expected
previous status. If another request has already changed it, the API returns
a conflict and asks the caller to refresh.

A partial unique index on `{ doctor, date }` applies while status is
`in_consultation`. MongoDB therefore prevents two patients from being in
consultation with the same doctor on the same date at once.

### No-show restriction

A receptionist can mark a booked appointment as a no-show only on or after
the appointment date.
That transition releases the held slot.

Three no-shows within the preceding 90-day window block a patient from online
booking and from joining a waitlist.
The front desk can still create a walk-in appointment.

### Leave dates and rescheduling

Doctors can add a leave date if no `booked`, `arrived`, or
`in_consultation` appointments exist for that doctor on the date.
The leave date then suppresses computed slots for that day.
Doctors can remove a leave date.

There is no automatic appointment rescheduling when a doctor adds leave.
There is also no operation that moves appointments back when leave is removed.
Leave checks and writes are separate database operations, not a transaction.

### Schedule conflict checks

Zod validation requires a seven-day weekly schedule with each weekday exactly
once.
For enabled days, it checks that start and end times are valid, closing time
follows opening time, working hours fit at least one full slot, and any break
is complete and within working hours.

Adding leave checks for active appointments before writing the leave document.
The API does not transactionally coordinate schedule edits, leave creation,
staff deactivation, and concurrent appointment writes.

### Rate limiting and CORS

The API uses `express-rate-limit` for login, registration, and password-change
requests, with a limit of 20 requests per 15 minutes.
The general API limiter allows 600 requests per 15 minutes.
The public board polling path is exempt from that general limit.
Both limiters are skipped in the test environment.

CORS allows requests without an `Origin` header and origins listed in
`CLIENT_URL`. The setting accepts a comma-separated list.
Helmet security headers are enabled.
JSON request bodies are limited to 10 KB.
The Express application trusts one proxy hop for the production hosting setup.

### Validation and error handling

Request bodies, query parameters, and path parameters are validated with Zod.
Validated query data is kept separately from Express's query getter.

The final Express error handler returns JSON for API errors, Mongoose
validation and cast errors, duplicate-key conflicts, JWT errors, malformed
JSON, and oversized JSON bodies.
Stack traces are included only in development responses.

## Tech stack

| Layer | Technology | Why it is used |
|---|---|---|
| Runtime | Node.js 20 or newer | Runs the server and Vite tooling. |
| API | Express 4 | Defines HTTP routes and middleware. |
| Database | MongoDB Atlas with Mongoose | Stores accounts, schedules, appointments, reports, and waitlists. |
| Validation | Zod 3 | Checks request input and schedule rules. |
| Authentication | JSON Web Tokens | Identifies signed-in accounts on API requests. |
| Password hashing | bcryptjs | Stores password hashes rather than plain-text passwords. |
| API protection | Helmet, CORS, express-rate-limit | Adds security headers, controls browser origins, and limits request rates. |
| Client | React 19 | Renders the patient and staff interfaces. |
| Client build tool | Vite 8 | Serves the development client and creates production assets. |
| Client routing | React Router 7 | Maps browser paths to public and role-protected pages. |
| HTTP client | Axios | Sends API requests and attaches bearer tokens. |
| Server tests | Jest and Supertest | Exercises pure helpers, validation, and HTTP middleware without a database. |
| Hosting configuration | Vercel rewrite configuration | Sends client-side paths back to the Vite entry page. |

## Architecture

### Project structure

```text
ClinicQ/
├── README.md
├── docs/
│   └── screenshots/
│       └── .gitkeep
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── tests/                         Jest and Supertest checks
│   └── src/
│       ├── app.js                      Express middleware and route mounting
│       ├── server.js                   Database connection, indexes, and listener
│       ├── config/                     Environment, database, and business rules
│       ├── controllers/                HTTP request handlers
│       ├── middleware/                 Authentication, authorization, validation, limits
│       ├── models/                     Mongoose collections and indexes
│       ├── routes/                     API paths and access checks
│       ├── scripts/                    First-admin seed script
│       ├── services/                   Booking, slot, and staff workflows
│       ├── utils/                      Pure rules, date helpers, and shared utilities
│       └── validators/                 Zod schemas
└── client/
    ├── package.json
    ├── vercel.json                     SPA rewrite for client-side routes
    └── src/
        ├── App.jsx                     Browser route definitions
        ├── main.jsx                    React providers and entry point
        ├── index.css                   Shared responsive design system
        ├── api/                        Axios helpers grouped by feature
        ├── components/                 Navigation, guards, and shared UI
        ├── context/                    Authentication state and actions
        ├── hooks/                      React hooks
        ├── pages/
        │   ├── admin/                  Staff, reports, and insights
        │   ├── doctor/                 Schedule, reports, and today's queue
        │   ├── patient/                Doctor search, booking, and appointments
        │   └── receptionist/           Front-desk appointment management
        └── utils/                      Clinic-local date and time formatting
```

### Request path

```text
Browser
   |
   v
React app (Vite)
   |
   | Axios request with bearer token when signed in
   v
Express API (/api)
   |
   | Mongoose
   v
MongoDB Atlas
```

The common protected request flow is:

```text
route -> authenticate -> authorize -> validate -> controller -> service -> model
```

Not every endpoint uses every step.
Public endpoints do not authenticate.
Read-only handlers may not need a service layer.

## Data model

Mongoose creates the following collections.
Each schema also has MongoDB's default `_id` index.
The indexes listed below are the explicit schema indexes.

| Collection / model | Key fields | Explicit indexes |
|---|---|---|
| `users` / `User` | `name`, `email`, `passwordHash`, `role`, `isActive`, `mustChangePassword`, `phone`, `doctorProfile.specialization` | Unique `email`. `passwordHash` is excluded from normal query selection and JSON output. |
| `doctorschedules` / `DoctorSchedule` | `doctor`, `slotMinutes`, `maxAdvanceDays`, `weekly[]` with weekday, enabled state, hours, and break | Unique `doctor`. Weekly subdocuments do not have their own `_id`. |
| `doctorleaves` / `DoctorLeave` | `doctor`, `date`, optional `reason` | Unique `{ doctor, date }`. |
| `appointments` / `Appointment` | `doctor`, `date`, `startTime`, `endTime`, optional `patient`, patient name and phone, `reason`, `tokenNumber`, `source`, `bookedBy`, `status`, `slotHeld`, lifecycle timestamps, cancellation details | Unique `{ doctor, date, startTime }` where `slotHeld: true`; unique `{ patient, doctor, date }` where `slotHeld: true` and patient is an ObjectId; `{ patient, date: -1 }`; `{ doctor, date, status }`; unique `{ doctor, date }` where status is `in_consultation`. |
| `waitlists` / `Waitlist` | `doctor`, `date`, `patient`, `status`, optional appointment reference, `promotedAt` | Unique `{ doctor, date, patient }` where status is `waiting`; `{ doctor, date, status, createdAt }`. |
| `staffflags` / `StaffFlag` | `raisedBy`, `targetUser`, `reason`, `status`, optional resolver and resolution details | Unique `{ raisedBy, targetUser }` where status is `pending`; `{ status, createdAt: -1 }`. |
| `counters` / `Counter` | String `_id`, `seq` | Default `_id` index only. This legacy model is not used by current booking flows. |

Appointments and selected other models transform `_id` to a string `id` in
JSON output and remove MongoDB's internal `__v` field.

## API overview

All paths below are relative to the `/api` prefix.
The API returns successful data in a `{ success: true, data: ... }` envelope.
“Any signed-in role” means patient, receptionist, doctor, or admin.

### Health

| Method | Path | Allowed roles | Purpose |
|---|---|---|---|
| GET | `/health` | Public | Reports that the API is responding and whether Mongoose is connected. |

### Auth

| Method | Path | Allowed roles | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Creates a patient account and returns its signed-in session. |
| POST | `/auth/login` | Public | Verifies credentials and returns a bearer token. |
| GET | `/auth/me` | Any signed-in role | Returns the current account from the database. |
| POST | `/auth/change-password` | Any signed-in role | Changes the password and returns a refreshed token. |

### Staff

| Method | Path | Allowed roles | Purpose |
|---|---|---|---|
| GET | `/staff/receptionists` | Admin, doctor | Lists active receptionists for report selection. |
| POST | `/staff` | Admin | Creates a doctor or receptionist with a temporary password. |
| GET | `/staff` | Admin | Lists staff, optionally filtered by role and active state. |
| PATCH | `/staff/:id/deactivate` | Admin | Deactivates a doctor or receptionist. |
| PATCH | `/staff/:id/reactivate` | Admin | Reactivates a doctor or receptionist. |
| POST | `/staff/:id/reset-password` | Admin | Creates a new temporary staff password. |

### Flags

| Method | Path | Allowed roles | Purpose |
|---|---|---|---|
| POST | `/flags` | Doctor | Reports an active receptionist. |
| GET | `/flags/mine` | Doctor | Lists reports submitted by the current doctor. |
| GET | `/flags` | Admin | Lists reports by status. |
| PATCH | `/flags/:id/resolve` | Admin | Deactivates the reported staff member or dismisses the report. |

### Schedules

| Method | Path | Allowed roles | Purpose |
|---|---|---|---|
| GET | `/schedules/me` | Doctor | Reads the doctor's weekly rules or default unsaved schedule. |
| PUT | `/schedules/me` | Doctor | Saves weekly hours, breaks, slot length, and booking horizon. |
| GET | `/schedules/me/leaves` | Doctor | Lists upcoming leave dates. |
| POST | `/schedules/me/leaves` | Doctor | Adds a leave date when no active appointment conflicts exist. |
| DELETE | `/schedules/me/leaves/:id` | Doctor | Removes one of the doctor's leave dates. |

### Doctors

| Method | Path | Allowed roles | Purpose |
|---|---|---|---|
| GET | `/doctors` | Any signed-in role | Lists active doctors with published schedules. |
| GET | `/doctors/:id` | Any signed-in role | Reads an active doctor's profile and weekly schedule. |
| GET | `/doctors/:id/slots` | Any signed-in role | Computes availability for a selected clinic date. |
| GET | `/schedules/me/day` | Doctor | Lists the doctor's slots for any date, marked free or booked with token, patient name, reason and status. |

### Appointments

| Method | Path | Allowed roles | Purpose |
|---|---|---|---|
| POST | `/appointments` | Patient | Books an online appointment. |
| GET | `/appointments/mine` | Patient | Lists the current patient's appointments. |
| POST | `/appointments/walk-in` | Receptionist | Books a front-desk walk-in. |
| GET | `/appointments/day` | Receptionist, admin | Lists appointments for a doctor and date. |
| GET | `/appointments/doctor/today` | Doctor | Lists the current doctor's appointments and queue counts for today. |
| PATCH | `/appointments/:id/status` | Receptionist, doctor | Checks in, marks no-show, starts, or completes a consultation according to the state rules. |
| PATCH | `/appointments/:id/cancel` | Patient, receptionist, admin | Cancels a booked appointment; patients can cancel only their own. |

### Waitlist

| Method | Path | Allowed roles | Purpose |
|---|---|---|---|
| POST | `/waitlist` | Patient | Joins a date's waitlist when all its available slots are taken. |
| GET | `/waitlist/mine` | Patient | Lists the current patient's waitlist entries. |
| DELETE | `/waitlist/:id` | Patient | Leaves a waiting entry owned by the current patient. |

### Queue

| Method | Path | Allowed roles | Purpose |
|---|---|---|---|
| GET | `/queue/board` | Public | Returns today's doctor and token-only board data. |

### Admin

| Method | Path | Allowed roles | Purpose |
|---|---|---|---|
| GET | `/admin/stats` | Admin | Returns appointment statistics for a 7-, 14-, or 30-day range. |

## Setup and installation

### Prerequisites

- Node.js 20 or newer.
- npm.
- A MongoDB Atlas cluster or another MongoDB deployment.
- Git.

The server's package manifest requires Node.js `>=20`.
The client uses Vite and runs on a separate development server.

### Clone and install

Replace `https://github.com/SaiVighnesh811/ClinicQ.git` with the repository address provided to you.

```powershell
git clone https://github.com/SaiVighnesh811/ClinicQ.git
cd ClinicQ
cd server
npm install
cd ..\client
npm install
```

PowerShell users should run each command on its own line.
The server and client have separate package manifests and dependencies.

### Configure the server

From the `server` directory, copy the checked-in example:

```powershell
Copy-Item .env.example .env
```

Set the values in `server/.env` before starting the API.
Do not commit this file or put real secrets in source control.

| Variable | Required | Purpose |
|---|---:|---|
| `PORT` | No | HTTP port. Defaults to `5000`; a hosting provider may set this automatically. |
| `NODE_ENV` | No | Runtime mode. Defaults to `development`; use `production` when deployed. |
| `MONGO_URI` | Yes | MongoDB connection string, including the `clinicq` database name. |
| `JWT_SECRET` | Yes | Secret used to sign tokens; it must contain at least 16 characters. Generate a fresh value for each environment. |
| `JWT_EXPIRES_IN` | No | Token lifetime understood by `jsonwebtoken`. Defaults to `1d`. |
| `CLIENT_URL` | No | Allowed frontend origin or comma-separated origins. Defaults to `http://localhost:5173`. Do not add a trailing slash. |
| `ADMIN_EMAIL` | No | Email used by the first-admin seed script. |
| `ADMIN_PASSWORD` | No | Password used by the first-admin seed script. It must satisfy the account password rules. |

Generate a strong JWT secret in a terminal:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Use the MongoDB connection string supplied by your database provider.
For local development, set `CLIENT_URL` to the Vite origin used by the client.
For multiple allowed frontend origins, separate them with commas.

### Configure the client

The repository does not currently include a `client/.env.example`.
Create `client/.env` manually with the API base URL:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

`VITE_API_URL` is read by the Axios client as its `baseURL`.
It should include the `/api` path prefix.
Restart the Vite server after changing this value.

### Create the first administrator

Set both `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env`.
From the `server` directory, run the seed script once:

```powershell
npm run seed:admin
```

The script creates an admin only when the database has no admin account.
The password is hashed before it is stored.
If an admin already exists, the script leaves it unchanged.

Administrators can then create doctor and receptionist accounts in the app.
Those staff members receive temporary passwords and must change them after
their first sign-in.

### Run the applications

Open two terminals.
In the first terminal, start the API:

```powershell
cd server
npm run dev
```

In the second terminal, start the client:

```powershell
cd client
npm run dev
```

PowerShell users should run each command on its own line.
Vite normally serves the client at `http://localhost:5173`.
The API defaults to `http://localhost:5000`.
The health endpoint is `http://localhost:5000/api/health`.
If Vite selects another port, add that exact origin to `CLIENT_URL`.

## Running tests

From the repository root, run the server suite:

```powershell
npm test --prefix server
```

The Jest tests do not connect to a real database.
They exercise pure helpers, validators, model schema metadata, authorization
middleware, and selected Express routes using Supertest.

| Test file | Coverage |
|---|---|
| `server/tests/auth.unit.test.js` | Authorization behavior, registration and password validation, and JWT signing and verification. |
| `server/tests/booking.unit.test.js` | Cancellation cutoff, booking and walk-in schemas, appointment and waitlist serialization and indexes, booking rules, and authentication on appointment routes. |
| `server/tests/hardening.unit.test.js` | CORS origin parsing and headers, Helmet, malformed and oversized JSON, login validation, and JSON 404 responses. |
| `server/tests/health.test.js` | Health response and unknown-route handling. |
| `server/tests/queue.unit.test.js` | Queue transitions, token-only board aggregation, statistics helpers, queue validation, appointment indexes, and protected routes. |
| `server/tests/slots.unit.test.js` | Slot generation and numbering, clinic-local dates, schedule and leave schemas, and route authentication. |
| `server/tests/staff.unit.test.js` | Temporary passwords, staff-report serialization and validation, staff schemas, and route authentication. |
| `server/tests/daySchedule.unit.test.js` | Merging slots with appointments, the passed-slot flag, day summary counts, and authentication on the day route. |

### Manual verification record

The following end-to-end flows were verified manually against a running
application and database:

- [x] Book an appointment as a patient.
- [x] Attempt to double-book a slot and confirm the conflict response.
- [x] Cancel an appointment and confirm that the first eligible waitlist entry
  is promoted automatically.
- [x] Check in a patient from the receptionist front desk.
- [x] Update and review the live queue as a doctor.
- [x] Check role restrictions by confirming forbidden actions return `403`.

The automated suite is intentionally database-free.
These manual checks cover workflows that the unit and route tests do not
reproduce against MongoDB.

## Deployment

### 1. Prepare MongoDB Atlas

1. Create a free M0 cluster.
2. Create a database user with a strong password.
3. Configure network access for the backend host.
   Avoid opening database access more broadly than necessary.
4. Copy the cluster connection string.
5. Replace its database name with `clinicq`.
6. URL-encode special characters in the database user's password if needed.
7. Keep the connection string private.

### 2. Deploy the backend to Render

1. Create a web service for this repository.
2. Set its root directory to `server`.
3. Use `npm install` as the build command.
4. Use `npm start` as the start command.
5. Set the environment variables from `server/.env.example`.
6. Set `NODE_ENV` to `production`.
7. Set `MONGO_URI` to the Atlas connection string for the `clinicq` database.
8. Set `JWT_SECRET` to a newly generated random value.
9. Set `JWT_EXPIRES_IN` as required, or keep the default.
10. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` for the first administrator.
11. Set `CLIENT_URL` to the frontend origin after the frontend is deployed.
12. Run the first-admin seed script once against the production database.
13. Check the backend's `/api/health` endpoint after deployment.

Do not copy a development secret into production.
The server listens on the `PORT` value supplied by the hosting environment,
or on `5000` when no value is supplied.

### 3. Deploy the frontend to Vercel

1. Create a project for this repository.
2. Set the root directory to `client`.
3. Select the Vite framework preset.
4. Add `VITE_API_URL` as a production environment variable.
5. Set its value to the backend origin followed by `/api`.
6. Deploy the frontend.
7. Confirm that direct navigation and refresh work on client-side routes.

`client/vercel.json` rewrites browser paths to `/index.html` so React Router
can load those routes.

### 4. Allow the deployed frontend

1. Copy the exact frontend origin from the hosting provider.
2. Set `CLIENT_URL` on the backend to that origin without a trailing slash.
3. Separate multiple allowed origins with commas.
4. Redeploy or restart the backend so it reads the new environment value.
5. Test login and API requests from the deployed frontend.

Free hosting tiers can sleep while idle.
The first request after a period of inactivity may be slow.

## Screenshots

Place the corresponding PNG files in `docs/screenshots/`.
The directory is kept in version control with `.gitkeep`.

| Screenshot | Caption |
|---|---|
| ![ClinicQ home page](docs/screenshots/01-home.png) | Home page and public entry points. |
| ![Administrator staff management](docs/screenshots/02-admin-staff.png) | Administrator staff list and account controls. |
| ![Administrator reports](docs/screenshots/03-admin-reports.png) | Staff report review and resolution. |
| ![Doctor schedule](docs/screenshots/04-doctor-schedule.png) | Weekly schedule, leave dates, and slot preview. |
| ![Patient booking](docs/screenshots/05-patient-booking.png) | Doctor availability and appointment booking. |
| ![Patient appointments](docs/screenshots/06-my-appointments.png) | Appointment status and waitlist entries. |
| ![Receptionist front desk](docs/screenshots/07-front-desk.png) | Walk-in booking and daily appointment actions. |
| ![Public live board](docs/screenshots/08-live-board.png) | Public now-serving board with token numbers. |
| ![Administrator insights](docs/screenshots/09-insights.png) | Appointment and clinic statistics. |

## AI Development Experience (Code0)

I built ClinicQ chapter by chapter using the Code0 VS Code extension. For each chapter I wrote a prompt that named the exact files, rules and tests. Code0 read the existing code, produced a plan, wrote the implementation and ran `npm test` and `npm run build`. The code was written through Code0. The design decisions, the testing against a real MongoDB Atlas database, and the bug diagnosis were mine.

### How I worked

1. I split the project into chapters so each one could be run and tested before the next started.
2. I wrote each prompt with the data model, the rules and the permitted roles stated up front. Business rules went into pure functions (slot generation, queue state machine) so they could be unit tested without a database.
3. After each chapter I ran my own checklist in the browser, Postman and the Atlas data browser, then committed.

### 1. Authentication and RBAC core
- **Asked Code0:** JWT login, patient-only public registration, `authenticate` and `authorize` middleware, a seed script for the first admin.
- **How it helped:** generated the middleware, zod validators and unit tests.
- **What I verified myself:** a register request containing `role: "admin"` still creates a patient; a deactivated user's existing token is rejected; wrong password and unknown email return the same message.
- **Outcome:** the role is read from the database on every request, and staff accounts can only be created by an admin.

### 2. Debugging the "Invalid id" failure on report resolution
- **Problem:** Dismiss and Deactivate on staff reports failed with "Validation failed".
- **My diagnosis:** the browser Network tab showed the request URL was `/flags/undefined/resolve`. The StaffFlag model returned `_id`, but the client read `id`.
- **Code0's part:** added the `toJSON` transform and a regression test from my fix prompt.
- **Outcome:** both actions work, and every later model got the same `id` transform.

### 3. Slot generation, booking engine and waitlist
- **Asked Code0:** a pure slot generator, appointments with unique partial indexes, cancel, and waitlist auto-promotion.
- **What I verified myself:** a 09:00 to 17:00 day with a 13:00 to 14:00 break at 15 minutes gives 28 slots; two patients cannot hold the same slot; cancelling a booking frees the slot and promotes the first waiting patient. Code0's own security review found a promotion race, which it fixed.
- **A design change I made:** I asked for token numbers to follow the slot position in the day, so the queue is easier to follow. Code0 replaced the counter with slot numbers, which also removed gaps from cancellations.
- **Outcome:** double booking is blocked by the database through a unique index, not only by checks in code.

### 4. Cancel rule bug on same-day appointments
- **Problem:** testing showed no Cancel button for an appointment booked for the same day.
- **My diagnosis:** the prompt said "future dates", and the code read that as tomorrow onwards. The intended rule was online cancellation until 60 minutes before the slot.
- **Fix:** I rewrote the requirement precisely, and the UI now mirrors the server's 60-minute rule.
- **Outcome:** same-day cancellation works, and the button is disabled with an explanation inside the 60-minute window.

### 5. Live queue and public board
- **Asked Code0:** the status flow (booked, arrived, in consultation, completed, no-show) as a pure function, a doctor's daily list, and a public board.
- **What I verified myself:** the database refuses a second in-consultation patient for one doctor; the board shows each doctor's own NOW SERVING; it shows tokens only, with no patient names.
- **A UI bug I spotted from a screenshot:** the empty board showed a white bar instead of a message. I had it replaced with "No patient in consultation".

### Decisions I made myself
- Only an admin can deactivate staff accounts, and doctors can only report a receptionist (staff flags).
- Single-clinic scope, kept deliberately to keep the booking logic correct.
- Doctors see free and booked slots in a day view, without patient contact details.

### Limits of my testing
The automated tests do not use a database, so end-to-end behaviour such as concurrent bookings was verified manually against MongoDB Atlas.

### Other AI use
I used a general AI chat assistant to plan the chapter breakdown and to draft the prompts I gave Code0. I applied all code through Code0 and reviewed and tested every feature myself.

## Known limitations and future improvements

- **Authentication storage:** The browser stores JWTs in `localStorage`.
  Production systems commonly use `httpOnly`, secure cookies to reduce token
  exposure to client-side scripts.
- **Single clinic:** The data model has no branch or clinic-location entity.
  There is no multi-branch scheduling or location search.
- **No patient notifications:** The application does not send email or SMS
  messages. Staff must contact patients outside the application when needed.
- **No database transactions for cross-feature workflows:** Booking checks
  availability before inserting, while the unique indexes protect the final
  write. Doctor deactivation and leave creation are also not coordinated with
  concurrent booking changes in a transaction.
- **Slot-number gaps:** Tokens match positions in the full generated day.
  Empty or unused slots can make the visible token sequence skip numbers.
- **Leave removal does not restore appointments:** Removing a leave date only
  removes that leave record; it does not move previously affected patients.
- **No automatic leave rescheduling:** Leave creation is rejected when active
  appointments already exist. The app does not reschedule them automatically.
- **Schedule edits are not reconciled:** Updating weekly rules does not migrate
  or rewrite appointments already stored for future dates.
- **Polling instead of push updates:** The public board polls every five
  seconds. It does not use WebSockets or server-sent events.
- **No-show handling is local to the clinic:** The restriction blocks online
  booking and waitlist entry after three no-shows in 90 days. It does not
  prevent a receptionist from creating a walk-in.
- **Database-backed end-to-end tests are absent:** Jest tests avoid a real
  MongoDB connection. Core booking, waitlist, queue, and role flows were
  verified manually instead.
- **Client environment example is absent:** `VITE_API_URL` must be added to a
  local or deployment environment; no `client/.env.example` is checked in.

### Planned next

- Email notifications for booking confirmation, cancellation and waitlist promotion.
- Automatic rescheduling of appointments when a doctor takes leave, plus schedule-conflict detection.

