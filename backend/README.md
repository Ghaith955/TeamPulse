# TeamPulse API (Express + MongoDB)

## Setup
1. `npm install`
2. Copy `.env.example` to `.env` and fill in `JWT_SECRET`, `HR_EMAIL` and `HR_PASSWORD`
3. Make sure MongoDB is running
4. `npm run dev` (restarts on file changes) or `npm start`
5. Optional: `npm run seed:demo` adds demo employees (`npm run seed:demo -- --clear` removes them)

## Signing in
There is one account: the HR manager from `.env`. The server creates it on startup
and updates its password whenever `HR_PASSWORD` changes. There is no sign-up.

The session is a JWT in an httpOnly cookie (`tp_session`, 8 hours). Browsers send
it automatically; the Angular app calls the API with `withCredentials: true`.

## Endpoints (all start with /api; everything except login needs the session)
- POST /auth/login, POST /auth/logout, GET /auth/me
- GET/POST /employees, GET/PUT/DELETE /employees/:id
  (list filters: `search`, `department`, `status`, `contractType`, `sort=newest|oldest|name`, `page`, `limit`)
- GET/POST /departments, PUT/DELETE /departments/:id (list includes `headcount`)
- GET/POST /leaves, PATCH /leaves/:id/status, DELETE /leaves/:id
- GET /attendance, POST /attendance/check-in, POST /attendance/check-out (body: `{ employee }`)
- GET /dashboard

## Security notes
- Passwords hashed with bcrypt (12 rounds); sign-in limited to 10 failures per IP per 15 minutes
- JWT algorithm pinned to HS256; secret checked for length at startup
- CSRF: SameSite=Strict cookie plus an Origin check on every request that changes data
- Only listed fields are accepted from request bodies; query values are type- and allow-list-checked
- Security headers on every response; errors never include stack traces
