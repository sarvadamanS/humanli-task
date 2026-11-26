# Helpdesk – Support Ticket Management System

A mini helpdesk where users raise support tickets and administrators triage, respond to and resolve them.
Full stack: **Node.js + Express + TypeScript + PostgreSQL (Prisma)** API and a **React + Vite + Tailwind** frontend, both deployed on Vercel.

| | |
|---|---|
| Live app | **https://humanli-task.vercel.app** |
| Live API | **https://humali-task.vercel.app/api/health** |
| API collection | [`docs/Helpdesk-API.postman_collection.json`](docs/Helpdesk-API.postman_collection.json) |

**Demo accounts** (the login page also has one-click buttons):

| Role | Email | Password |
|---|---|---|
| Admin | `admin@helpdesk.com` | `Admin@12345` |
| User | `user@helpdesk.com` | `User@12345` |

> The database is on a free serverless tier, so the very first request after a quiet period can take a couple of seconds.

---

## Features

- **Authentication:** register / login with JWT, bcrypt password hashing, two roles (`USER`, `ADMIN`) enforced by middleware.
- **Tickets:** create, view, edit, delete, track status. Fields: title, description, category, priority, status, assignee.
- **Comments:** users comment on their own tickets, admins reply to any ticket. Paginated, linked to ticket and author.
- **Admin tools:** view all tickets, filter by status / priority / category, search, sort, paginate, change status and priority, assign to self, dashboard statistics.
- **Event-driven workflow:** `TICKET_CREATED`, `TICKET_UPDATED`, `STATUS_CHANGED`, `COMMENT_ADDED`, `TICKET_RESOLVED` produce an audit trail and in-app notifications.
- **Frontend:** dashboard, ticket list with filters, ticket detail with conversation, activity timeline and a clickable status rail, notification bell, dark mode, responsive layout.

## Tech stack

| Layer | Choice |
|---|---|
| API | Node.js, Express 4, TypeScript |
| Validation | Zod |
| Database | PostgreSQL (Neon) with Prisma ORM |
| Auth | JWT (jsonwebtoken), bcryptjs |
| Security | helmet, CORS allow-list, express-rate-limit |
| Frontend | React 18, Vite, Tailwind CSS, React Router, sonner |
| Hosting | Vercel (two projects: `backend/` and `frontend/`) |

## Repository structure

```
backend/
  prisma/            schema.prisma, seed.ts
  src/
    config/          env validation, Prisma client
    routes/          URL -> controller mapping
    controllers/     thin HTTP layer
    services/        business rules and permissions
    middleware/      auth, role guard, validation, error handler
    validators/      Zod schemas
    events/          event bus + listeners (activity, notification)
    utils/           ApiError, asyncHandler, jwt
frontend/
  src/
    pages/           Auth, Dashboard, Tickets, TicketDetail
    api.js, auth.jsx, ui.jsx, Layout.jsx
docs/
  Helpdesk-API.postman_collection.json
```

## Architecture

```
Request -> route -> middleware (auth, role, validation) -> controller -> service -> Prisma -> PostgreSQL
                                                                           |
                                                                           +-> event bus -> activity listener
                                                                                         -> notification listener
```

- **Controllers** only parse the request and shape the response.
- **Services** hold all business rules (ownership, status transitions, who gets notified), so they are reusable and testable.
- **Listeners** react to events, so services never write logs or notifications directly.

## Database design

```mermaid
erDiagram
  User ||--o{ Ticket : "creates"
  User ||--o{ Ticket : "is assigned"
  User ||--o{ Comment : "writes"
  User ||--o{ ActivityLog : "performs"
  User ||--o{ Notification : "receives"
  Ticket ||--o{ Comment : "has"
  Ticket ||--o{ ActivityLog : "has"
  Ticket ||--o{ Notification : "triggers"
```

| Table | Purpose | Notes |
|---|---|---|
| `User` | Accounts | Unique email, `role` enum, `passwordHash` never returned by the API |
| `Ticket` | Support requests | `status`, `priority`, `category` enums; `createdById`, optional `assignedToId`, `resolvedAt` |
| `Comment` | Discussion | Separate table so it can grow and be paginated |
| `ActivityLog` | Audit trail | `eventType` plus JSON `metadata` holding old and new values |
| `Notification` | In-app alerts | Per recipient, with a `read` flag |

**Indexes:** `Ticket(createdById, status)` for "my tickets", `Ticket(status, priority)` for admin filters, `Ticket(createdAt)` for sorting, `Comment(ticketId, createdAt)`, `ActivityLog(ticketId, createdAt)`, `Notification(recipientId, read, createdAt)`.

**Integrity:** deleting a ticket cascades to its comments, activity and notifications. Deleting an assignee sets `assignedToId` to null.

**Why comments are a separate table and not embedded:** they grow without bound, need pagination, and are queried independently of the ticket.

## Event handling

```mermaid
flowchart LR
  A[Service action] -->|emit| B[Event bus]
  B --> C[Activity listener: write ActivityLog]
  B --> D[Notification listener: create Notifications]
```

| Event | Fired when | Actions |
|---|---|---|
| `TICKET_CREATED` | A ticket is submitted | Log entry, notify admins |
| `TICKET_UPDATED` | Details, priority or assignee change | Log entry with old/new values, notify the other party |
| `STATUS_CHANGED` | An admin changes status | Log entry (from, to), notify the owner |
| `COMMENT_ADDED` | Anyone comments | Log entry, notify the other party |
| `TICKET_RESOLVED` | Status becomes `RESOLVED` | Log entry, notify the owner |

Notification rules: a user's activity notifies the assigned admin (or all admins if unassigned); an admin's activity notifies the ticket owner; nobody is notified about their own action.

## API reference

All routes are prefixed with `/api`. Protected routes need `Authorization: Bearer <token>`. List endpoints return `{ data, meta: { page, limit, total, totalPages } }`.

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | Health check |
| POST | `/auth/register` | Public | Create a `USER` account |
| POST | `/auth/login` | Public | Returns user and JWT |
| GET | `/auth/me` | Auth | Current user |
| POST | `/tickets` | Auth | Create ticket |
| GET | `/tickets` | Auth | Own tickets (admins: all). Query: `status priority category search sort order page limit` |
| GET | `/tickets/:id` | Owner / Admin | Ticket details |
| PATCH | `/tickets/:id` | Owner | Edit, only while `OPEN` |
| DELETE | `/tickets/:id` | Owner (`OPEN`) / Admin | Delete ticket |
| GET / POST | `/tickets/:id/comments` | Owner / Admin | List / add comments |
| GET | `/tickets/:id/activity` | Owner / Admin | Event history |
| GET | `/admin/tickets` | Admin | All tickets with the same filters |
| PATCH | `/admin/tickets/:id` | Admin | Update `status`, `priority`, `assignedToId` |
| GET | `/admin/stats` | Admin | Counts by status, priority, category |
| GET | `/notifications` | Auth | Own notifications (`?unread=true`) |
| PATCH | `/notifications/:id/read`, `/notifications/read-all` | Auth | Mark as read |

Error format: `{ "success": false, "message": "...", "errors": [{ "field", "message" }] }`.
The Postman collection contains every endpoint with example bodies and automated assertions.

## Security

- Passwords hashed with bcrypt; login takes the same time for unknown users and wrong passwords.
- JWT with expiry; the user is re-loaded from the database on each request so role changes and deletions apply immediately.
- **No privilege escalation:** the register schema has no `role` field. Admins are created only by the seed script.
- **No data leakage:** other users' tickets return `404`, not `403`, so ticket IDs cannot be probed.
- Every body, query and param is validated with Zod; unknown fields are stripped.
- helmet headers, CORS allow-list, rate limiting on auth routes, request body size limit.
- A central error handler hides stack traces in production.
- Secrets live in environment variables; only `.env.example` is committed.

## Business rules

- Users can edit or delete their ticket only while it is `OPEN`; admins can manage any ticket.
- Status flow is a state machine: `OPEN <-> IN_PROGRESS -> RESOLVED -> CLOSED`; `CLOSED` is final. Invalid moves return `409`.
- Moving to `RESOLVED` sets `resolvedAt`; reopening clears it.
- Closed tickets do not accept new comments.
- Only admins can be assigned to tickets.

## Running locally

Requirements: Node 20+, a PostgreSQL database (a free Neon database works).

```bash
# Backend
cd backend
npm install
cp .env.example .env            # fill in the database URLs and JWT_SECRET
npx prisma migrate dev --name init
npm run db:seed
npm run dev                     # http://localhost:4000

# Frontend (new terminal)
cd frontend
npm install
cp .env.example .env            # VITE_API_URL=http://localhost:4000
npm run dev                     # http://localhost:5173
```

Backend environment variables: `DATABASE_URL` (pooled), `DATABASE_URL_UNPOOLED` / `DIRECT_URL` (direct, for migrations), `JWT_SECRET` (32+ characters), `JWT_EXPIRES_IN`, `CORS_ORIGIN` (comma-separated allowed origins).

## Deployment

Two Vercel projects from this one repository:

1. **Backend:** Root Directory `backend`, framework Other. Env vars as above. Vercel runs the Express app serverlessly.
2. **Frontend:** Root Directory `frontend`, framework Vite, env var `VITE_API_URL=<backend URL>` (no trailing slash).
3. Set the backend's `CORS_ORIGIN` to the frontend URL, then redeploy the backend.

## Design decisions and trade-offs

- **PostgreSQL + Prisma:** the data is relational (users, tickets, comments, logs), and Prisma gives typed queries, readable schema and migrations.
- **Layered architecture:** routes, controllers, services and listeners each have a single job.
- **Awaited in-process event bus:** on serverless platforms a function is frozen once the response is sent, so fire-and-forget listeners can be lost. Listeners are awaited with `Promise.allSettled`, which keeps delivery reliable while a failing listener can never fail the request. For a long-running production system I would replace the bus with a durable queue (BullMQ, SQS) to get retries and decoupling.
- **Notifications are in-app and polled** every 30 seconds. WebSockets or SSE would make them instant but need a long-lived connection, which fits poorly with serverless.
- **Rate limiting is in-memory**, so it is per serverless instance. A shared store such as Redis would make it strict.
- **JWT in localStorage** keeps the SPA simple; httpOnly cookies with CSRF protection would be stronger against XSS.

## Challenges faced

- **Reliable events on serverless:** solved by awaiting listeners instead of firing and forgetting (see above).
- **Authorization without leaks:** one `getTicketOrThrow` function enforces visibility for every ticket route, returning 404 for non-owners.
- **Deployment and CORS:** a trailing slash in the API URL produced a redirect that browsers reject on CORS preflight requests; fixed by normalising the base URL and correcting the environment variable.

## Future improvements

Automated unit and integration tests, email notifications, refresh tokens with httpOnly cookies, file attachments, SLA timers and assignment to any admin, a durable job queue, and Docker support.