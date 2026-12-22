# StudyTrack

A small assignment tracker for university students. You add your courses, add tasks under them (homework, lab, quiz or project), and the dashboard shows what is due today, what is coming in the next seven days and what is already late.

Final project for **CMP309 Web Programming**, Fall 2026.

| Group member | Student ID | Main responsibility |
| --- | --- | --- |
| Baran Özakdağ | 230408039 | Backend, database, authentication |
| Taylan Emre Timur | 230408026 | Frontend, UI, dashboard, testing |

**GitHub repository:** https://github.com/230408026/studytrack

![Dashboard](docs/screenshots/dashboard.png)

## What the app does

There is no Moodle connection and no mobile app. StudyTrack is a personal checklist that sits next to Moodle:

- **Accounts:** register with name, email and password; log in and out. Passwords are hashed with bcrypt and the API returns a JWT. Private pages and API routes require a valid token, and every user only sees their own data.
- **Courses:** add, edit and delete a course with a code, name and colour. The course list shows how many tasks are still open.
- **Tasks:** add, edit and delete a task with a title, course, type (homework, lab, quiz, project), due date, priority (low, medium, high), notes and status (pending or done). Tasks are sorted by due date.
- **Dashboard:** due today, next 7 days, overdue and completed-this-week counts; an overall progress bar; and the upcoming pending tasks with course tag, due date and priority.
- **Search and filters:** search tasks by title and filter by course, type, status or priority.
- **Statistics:** total, completed, pending and overdue counts, plus a completion percentage for each course.

## Screens

| | |
| --- | --- |
| ![Login](docs/screenshots/login.png) | ![Courses](docs/screenshots/courses.png) |
| Login | Courses |
| ![Tasks](docs/screenshots/tasks.png) | ![Add assignment](docs/screenshots/task-form.png) |
| Tasks | Add / edit task |
| ![Statistics](docs/screenshots/statistics.png) | ![Mobile dashboard](docs/screenshots/mobile-dashboard.png) |
| Statistics | Mobile layout (390 px) |

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, React Router 7, plain CSS |
| Backend | Node.js, Express 5, ES modules |
| Database | SQLite with `better-sqlite3` (one file: `server/data/studytrack.db`) |
| Auth | JSON Web Tokens (`jsonwebtoken`) and `bcrypt` |
| Other packages | `cors` on the server |

The project uses only the technologies listed in the proposal. We kept the scope fixed: no Moodle integration, notifications, mobile app, file uploads or calendar sync.

## Project structure

```
studytrack/
├─ client/
│  ├─ index.html
│  ├─ package.json
│  ├─ vite.config.js
│  ├─ .env.example
│  └─ src/
│     ├─ main.jsx
│     ├─ App.jsx
│     ├─ styles.css
│     ├─ api/            client.js, auth.js, courses.js, tasks.js, stats.js
│     ├─ context/        AuthContext.jsx
│     ├─ components/     Layout.jsx, ProtectedRoute.jsx, TaskList.jsx, CourseTag.jsx,
│     │                  PriorityBadge.jsx, ProgressBar.jsx, EmptyState.jsx
│     ├─ pages/          Login.jsx, Register.jsx, Dashboard.jsx, Courses.jsx,
│     │                  Tasks.jsx, TaskForm.jsx, Statistics.jsx, NotFound.jsx
│     └─ utils/          format.js, validation.js
├─ server/
│  ├─ package.json
│  ├─ seed.js
│  ├─ .env.example
│  ├─ data/              studytrack.db is created here (not committed)
│  └─ src/
│     ├─ server.js       Express app, middleware, error handler
│     ├─ env.js          loads server/.env
│     ├─ config.js       port, CORS origin, JWT settings, database path
│     ├─ db.js           SQLite connection and schema
│     ├─ auth.js         JWT sign / verify and requireAuth middleware
│     ├─ errors.js       HttpError helper
│     ├─ rateLimit.js    in-memory IP and account rate limiting
│     ├─ validate.js     request validation
│     └─ routes/         auth.js, courses.js, tasks.js, stats.js
├─ docs/screenshots/
├─ .gitignore
└─ README.md
```

## Running the project

You need Node.js 20 or newer and npm. We developed and tested it on Node 25.9 on Windows.

### 1. Start the API

```bash
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run seed
npm start
```

The API runs on `http://localhost:3000`. For development with automatic restart, use `npm run dev` instead of `npm start`.

`npm run seed` resets the database: it deletes every user, course and task and inserts the demo account with sample courses and tasks. Run it again before a demo if you want a clean starting state.

### 2. Start the client

Open a second terminal:

```bash
cd client
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev
```

Open `http://localhost:5173`.

### Demo account

After `npm run seed`:

- Email: `demo@studytrack.app`
- Password: `demo1234`

You can also create a new account from the register page; a fresh account starts with no courses and no tasks.

### Environment variables

`server/.env`

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `3000` | Port the API listens on |
| `CLIENT_ORIGIN` | `http://localhost:5173` | The only origin allowed by CORS |
| `JWT_SECRET` | – | Required, at least 32 characters. The value in `.env.example` is only a placeholder for local runs |
| `JWT_EXPIRES_IN` | `24h` | How long a login token stays valid |
| `DB_FILE` | `./data/studytrack.db` | SQLite file, relative to the `server` folder |

To generate a proper secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

`client/.env`

| Variable | Default | Notes |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:3000/api` | Base URL of the API |

`.env` files are listed in `.gitignore`; only `.env.example` is committed.

## API

All responses are JSON. Errors use the shape `{ "error": "message" }`.

### Auth

| Method | Path | Auth | Body / result |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | no | `{ name, email, password }` → `201 { token, user }` |
| POST | `/api/auth/login` | no | `{ email, password }` → `200 { token, user }` |
| GET | `/api/auth/me` | yes | → `200 { user }` |

### Courses

All course routes need `Authorization: Bearer <token>`.

| Method | Path | Body / result |
| --- | --- | --- |
| GET | `/api/courses` | `200 { courses: [...] }` — each course includes `total_tasks` and `open_tasks` |
| POST | `/api/courses` | `{ code, name, color }` → `201 { course }` |
| PUT | `/api/courses/:id` | `{ code, name, color }` → `200 { course }` |
| DELETE | `/api/courses/:id` | `200 { message }` — tasks in that course are deleted as well |

### Tasks

All task routes need `Authorization: Bearer <token>`.

| Method | Path | Body / query / result |
| --- | --- | --- |
| GET | `/api/tasks` | Optional query: `q`, `courseId`, `type`, `status`, `priority` → `200 { tasks: [...] }`, sorted by `due_date` |
| GET | `/api/tasks/:id` | → `200 { task }` |
| POST | `/api/tasks` | `{ title, course_id, type, due_date, priority, notes?, status? }` → `201 { task }` |
| PUT | `/api/tasks/:id` | Same fields as POST → `200 { task }`; status is kept if omitted |
| PATCH | `/api/tasks/:id/status` | `{ status: "pending" }` or `{ status: "done" }` → `200 { task }` |
| DELETE | `/api/tasks/:id` | → `200 { message }` |

A task object returned by the API includes its course:

```json
{
  "id": 7,
  "title": "Auth with JWT Quiz",
  "type": "quiz",
  "due_date": "2026-12-19",
  "priority": "high",
  "status": "pending",
  "notes": "Review middleware order.",
  "completed_at": null,
  "course_id": 4,
  "course": {
    "id": 4,
    "code": "CMP309",
    "name": "Web Programming",
    "color": "#059669"
  }
}
```

### Statistics

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/stats` | Totals, day buckets and per-course completion |

```json
{
  "total": 12,
  "completed": 3,
  "pending": 9,
  "overdue": 1,
  "dueToday": 2,
  "next7Days": 4,
  "completedThisWeek": 3,
  "completionRate": 25,
  "byCourse": [
    {
      "id": 1,
      "code": "CMP301",
      "name": "Operating Systems",
      "color": "#2563eb",
      "total": 3,
      "completed": 0,
      "pending": 3,
      "completionRate": 0
    }
  ]
}
```

### Status codes

| Code | When |
| --- | --- |
| `200` | Normal GET, PUT, PATCH and DELETE responses |
| `201` | Register, course created, task created |
| `400` | Validation error, invalid JSON, invalid query filter, unknown course on a task |
| `401` | Missing, malformed or expired token; wrong login credentials |
| `404` | Resource does not exist or belongs to another user |
| `409` | Email already registered |
| `413` | Request body over 100 kB |
| `429` | Rate limit for that API was exceeded (see Rate limits) |

### Rate limits

Every API group has its own in-memory counter, keyed by client IP and HTTP method. Login and authenticated endpoints also enforce an account-based counter (by normalized email on `POST /api/auth/login` and by user id on authenticated routes). A request over either limit gets `429 { "error": "..." }` with a `Retry-After` header.

| API | Limit per IP and HTTP method | Limit per account and HTTP method | Window |
| --- | --- | --- | --- |
| `POST /api/auth/register` | 20 requests | – | 10 minutes |
| `POST /api/auth/login` | 20 requests | 10 requests (by email) | 10 minutes |
| `GET /api/auth/me` | 120 requests | 120 requests (by user) | 10 minutes |
| `/api/courses` (`GET`, `POST`, `PUT`, `DELETE` each) | 120 requests | 120 requests (by user) | 10 minutes |
| `/api/tasks` (`GET`, `POST`, `PUT`, `PATCH`, `DELETE` each) | 180 requests | 180 requests (by user) | 10 minutes |
| `/api/stats` | 120 requests | 120 requests (by user) | 10 minutes |
| `/api/health` | 120 requests | – | 10 minutes |

Example request:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@studytrack.app","password":"demo1234"}'
```

## Database

SQLite, with foreign keys enabled and three tables created in `server/src/db.js`:

```
users   (id, name, email, password_hash, created_at)
courses (id, user_id, code, name, color, created_at)
tasks   (id, user_id, course_id, title, type, due_date, priority, status, notes,
         completed_at, created_at, updated_at)
```

- A user has many courses, and a course has many tasks. A task also stores `user_id` so every query can filter by the logged-in user.
- `courses.user_id` and `tasks.user_id` reference `users(id)` with `ON DELETE CASCADE`; `tasks.course_id` references `courses(id)` with `ON DELETE CASCADE`. Deleting a course therefore removes its tasks.
- `users.email` is unique and compared case-insensitively.
- `due_date` is stored as `YYYY-MM-DD`. `completed_at` is set when a task is marked done and cleared when it goes back to pending.
- Every SELECT, UPDATE and DELETE for courses and tasks includes `user_id = ?` from the verified token, so one user cannot read or change another user's rows.

## Validation and error handling

- **Auth:** name 2-80 characters, valid email, password at least 8 characters and at most 72 bytes. Email is lowercased before storing. Duplicate email is rejected with `409`.
- **Course:** code 2–16 characters (stored uppercase), name 2–100 characters, colour in `#RRGGBB` form.
- **Task:** title 2–120 characters, course must exist and belong to the user, type in `homework | lab | quiz | project`, due date must be a real calendar date, priority in `low | medium | high`, notes up to 1000 characters.
- **Client:** the same rules run in the browser before a request is sent; field-level messages appear under the inputs. The server always validates again on its own.
- Express error handling turns validation failures and malformed JSON into JSON errors. Unknown `/api` paths return `404 { "error": "Not found" }`.

## Implementation notes

- **Auth session:** `AuthContext` keeps the user and token, stores the token in `localStorage` (key `studytrack_token`) so a refresh does not log out, and calls `GET /api/auth/me` on load. The key is just an origin-level namespace (not a secret); the token travels only in the `Authorization: Bearer <token>` header, never in a URL. The fetch wrapper in `src/api/client.js` adds that header to every private request. On a `401` it clears the session and sends the user to the login page with a "session expired" message.
- **JWT:** signed with HS256, payload contains only the user id as `sub`, default lifetime 24 hours. Changing `JWT_SECRET` invalidates existing tokens.
- **Passwords:** hashed with bcrypt, cost factor 12. The plain password is never stored or returned. Login compares against a dummy hash when the email is unknown, so both wrong-email and wrong-password attempts take about the same time and return the same `401` message.
- **Rate limits and headers:** each API group has its own rate limit (see Rate limits); `POST /api/auth/login` and `/register` allow 20 requests per IP per 10 minutes (login also allows 10 per email), `/api/health`, `/api/auth/me`, `/api/stats` and `/api/courses` allow 120 per IP and per user per method (except `/api/health`, which is IP-only), and `/api/tasks` allows 180 per IP and per user per method (`429` after that). Express disables `X-Powered-By` and sends `X-Content-Type-Options`, `X-Frame-Options` and `Referrer-Policy` on API responses.
- **Dates:** day buckets (`dueToday`, `next7Days`, `overdue`, `completedThisWeek`) are calculated from the current date in the server's local time zone. The completed-this-week bucket uses a Monday-to-Sunday week.
- **CORS:** the API accepts requests only from `CLIENT_ORIGIN` (default `http://localhost:5173`), plus preflight requests.
- **Seed data:** five courses (CMP301, CMP305, CMP307, CMP309, CMP446) and twelve tasks: three done, one overdue, two due today, four due in the next seven days and the rest later. Due dates are generated relative to the day you run `npm run seed`, so the dashboard always has something in every group before the demo.

## Demo walkthrough

A short flow for the presentation:

1. Run `npm run seed`, then start both servers.
2. Log in as `demo@studytrack.app` / `demo1234`. Dashboard shows 2 due today, 4 in the next 7 days, 1 overdue, 3 completed this week and 25% overall progress.
3. Click the circle next to a pending task to mark it done; the dashboard numbers and progress bar update.
4. Open **Courses** and add a course; edit its name and delete it (the confirm dialog mentions how many tasks will be removed with it).
5. Open **Tasks** and show the filters: type `Lab`, search `rest`, then clear. Add a task, edit it, toggle it done and delete it.
6. Open **Statistics** and show the per-course completion bars.
7. Log out, register a new account and show the empty states (no courses, no tasks, no statistics yet).

## Out of scope

These were excluded in the proposal and are not in the code: Moodle integration, notifications, a mobile app, file uploads and calendar sync.

## Known limits

- Built for local use and a single computer; there is no deployment configuration.
- Tokens are valid until they expire; there is no refresh token or password reset. Logout removes the token from the browser, so a copied token stays valid until it expires.
- API rate limits are in-memory counters: they reset when the server restarts and are only suitable for the single local server.
- As a small personal tool it uses one SQLite file and has not been tested with large data sets.
