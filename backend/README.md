# Helpdesk API – Support Ticket Management System

REST API where users raise support tickets and admins triage and resolve them.
Built with **Node.js, Express, TypeScript, PostgreSQL (Neon) and Prisma**, deployed on **Vercel**.

- Live API: `https://<your-app>.vercel.app/api/health`
- Reviewer logins (seeded): `admin@helpdesk.com / Admin@12345` and `user@helpdesk.com / User@12345`

## Features
- JWT auth, bcrypt hashing, roles `USER` / `ADMIN`, role-based route guards
- Ticket CRUD with ownership rules, status tracking, comments
- Admin: view all, filter by status/priority/category, search, sort, paginate, update status/priority/assignee, stats dashboard endpoint
- Event-driven workflow: `TICKET_CREATED`, `TICKET_UPDATED`, `STATUS_CHANGED`, `COMMENT_ADDED`, `TICKET_RESOLVED` -> activity log + in-app notifications
- Zod validation, central error handler, helmet, CORS allow-list, rate-limited auth routes

## Local setup
```bash
npm install
cp .env.example .env        # fill DATABASE_URL, DIRECT_URL, JWT_SECRET
npx prisma migrate dev --name init
npm run db:seed
npm run dev                 # http://localhost:4000
```

## Deploy to Vercel
1. Push to GitHub, import the repo in Vercel (framework preset: **Other**).
2. Storage tab -> add **Neon Postgres**. Set env vars: `DATABASE_URL` (pooled), `DIRECT_URL` (unpooled), `JWT_SECRET`, `CORS_ORIGIN`.
3. Run migrations once from your machine against the production DB:
   `DATABASE_URL=... DIRECT_URL=... npx prisma migrate deploy && npm run db:seed`
4. Deploy. `vercel.json` rewrites every route to `api/index.ts`, which exports the Express app.

## Architecture
```
routes -> middleware (auth, validate) -> controllers (thin) -> services (business rules) -> Prisma
                                                                  \-> eventBus -> listeners (activity, notification)
```

## Database design
| Table | Purpose | Key points |
|---|---|---|
| User | accounts | unique email, role enum |
| Ticket | support requests | createdBy, optional assignedTo, status/priority/category enums, resolvedAt; indexes on (createdById,status), (status,priority), createdAt |
| Comment | discussion | separate table (unbounded growth, paginated), index (ticketId, createdAt) |
| ActivityLog | audit trail | eventType + JSON metadata of old/new values |
| Notification | in-app alerts | recipient, read flag, index (recipientId, read, createdAt) |

Deleting a ticket cascades to its comments, activity and notifications.

## API
All routes are prefixed `/api`. Auth = `Authorization: Bearer <token>`. Lists return `{ data, meta:{page,limit,total,totalPages} }`.

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | /auth/register | public | always creates USER |
| POST | /auth/login | public | returns JWT |
| GET | /auth/me | auth | |
| POST | /tickets | auth | title, description, category?, priority? |
| GET | /tickets | auth | own tickets (admin: all); `status priority category search sort order page limit` |
| GET | /tickets/:id | owner/admin | 404 for others |
| PATCH | /tickets/:id | owner | only while OPEN |
| DELETE | /tickets/:id | owner (OPEN) / admin | |
| GET/POST | /tickets/:id/comments | owner/admin | no comments on CLOSED |
| GET | /tickets/:id/activity | owner/admin | event history |
| GET | /admin/tickets | admin | same filters as above |
| PATCH | /admin/tickets/:id | admin | `status`, `priority`, `assignedToId` |
| GET | /admin/stats | admin | counts by status/priority/category |
| GET | /notifications?unread=true | auth | |
| PATCH | /notifications/:id/read, /notifications/read-all | auth | |

## Design decisions
- **Mass-assignment safe:** registration schema has no `role`; admins come from the seed script.
- **404 over 403** for other users' tickets, so ticket IDs can't be probed.
- **Status state machine:** `OPEN -> IN_PROGRESS -> RESOLVED -> CLOSED`; CLOSED is terminal.
- **Fresh user lookup per request** so role changes/deleted users apply immediately.
- **Awaited event bus:** serverless freezes after the response, so listeners are awaited (`allSettled`); one failing listener never breaks a request.
- **Trade-offs / next steps:** swap the in-process bus for a queue (BullMQ/SQS), Redis-backed rate limiting, refresh tokens, email listener, automated tests.
