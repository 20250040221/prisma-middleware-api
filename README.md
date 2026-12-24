# Library API (Express + Prisma)

Session #11 assignment implementation using Express, Prisma ORM, SQLite, Zod, JWT, Jest, and Supertest.

## Setup

```powershell
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate dev --name init
npm test
npm start
```

Set `DATABASE_URL`, `JWT_SECRET`, `PORT`, and `MAINTENANCE` as needed.

## API

- `GET /health` is public and remains available during maintenance.
- `POST /api/auth/register` is public.
- `POST /api/auth/login` is public.
- `POST /api/books/:id/borrow` requires `MEMBER` or `LIBRARIAN`.
- `POST /api/books/:id/return` uses the same auth, role, and Zod validation chain as borrow.
- Borrow and return use the standard JSON error format: `{ "error": "message" }`.

## Maintenance Mode

`src/middlewares/maintenanceMode.js` exports a factory. When `MAINTENANCE=true`, it returns `503` with `Retry-After` for every request except `GET /health`. The health check is matched by stripping `?query` from `req.originalUrl`.

## Return Authorization

The return service finds the active loan for the book, requires that the requester is the loan owner or is a `LIBRARIAN`, and then updates `returnedAt` and increments `Book.stock` inside the same `prisma.$transaction`.

## 3-Loan Limit Decision

The 3-unreturned-loan limit is enforced in `bookService.borrowBook`, inside `prisma.$transaction`, not in middleware.

This is a database-backed domain invariant rather than a transport concern. Checking and creating the loan within the same transaction prevents separate middleware checks and borrow writes from producing a race that lets concurrent requests exceed the limit. It also keeps the rule reusable by every caller of the service, independently of HTTP middleware.
