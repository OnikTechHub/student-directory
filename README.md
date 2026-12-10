# Student Directory

A student/course directory split into two independent apps:

| Folder | Stack | Role |
| --- | --- | --- |
| `server/` | Django 6.1 + Django REST Framework | JSON API only — models, validation, token auth, database, admin |
| `client/` | React 19 + Vite + Tailwind CSS 4 | The UI — sign-in, students and courses, responsive on phones |

## Features

- **Accounts**: sign up, sign in and sign out. The panel is private — every API
  endpoint requires a token, and the client redirects to `/login` without one.
- Student and course list, detail, create, update and delete
- Validated input on the server (trimmed names/titles, lower-cased unique
  e-mails, credits between 1 and 60, password rules) with errors surfaced per
  field in the UI
- Many-to-many enrolment (students ↔ courses)
- Live search on both list pages (`?search=`), client-side deletion
  confirmation, toast feedback
- Responsive layout: sidebar on desktop, slide-over navigation and card lists on
  phones
- Django admin for staff-facing management at `/admin/`

## Quick start

Two terminals, one per folder.

### 1. API (`server/`)

```bash
cd server
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt

python manage.py migrate
python manage.py seed_demo       # optional: demo records + demo login
python manage.py createsuperuser # optional: staff account for /admin/
python manage.py runserver       # http://127.0.0.1:8000
```

`seed_demo` also creates a ready-to-use login (it never resets the password of
an existing account):

```
demo@example.com / demo12345
```

### 2. Client (`client/`)

```bash
cd client
npm install
npm run dev                      # http://127.0.0.1:3000
```

The Vite dev server proxies `/api`, `/admin` and `/static` to
`http://127.0.0.1:8000`, so the browser only talks to one origin and no CORS
configuration is needed. Point it somewhere else with
`VITE_API_PROXY_TARGET=http://host:port npm run dev`.

Open <http://127.0.0.1:3000>, sign in with the demo account (or create your own
from the sign-up screen), and manage the directory. The Django admin is still
available at <http://127.0.0.1:8000/admin/>, or through the client's proxy at
`/admin/`.

## API

Base URL: `/api/`

### Authentication

| Route | Methods | Notes |
| --- | --- | --- |
| `/api/auth/register/` | POST | `name`, `email`, `password`, `password_confirm` → `{token, user}` |
| `/api/auth/login/` | POST | `email` (or username) + `password` → `{token, user}` |
| `/api/auth/logout/` | POST | Deletes the calling token |
| `/api/auth/me/` | GET | The signed-in account |

Send the token on every other request:

```
Authorization: Token <token>
```

Login and registration are rate limited (`30/min` per client). Anonymous
requests to the directory endpoints return `401`.

### Directory

| Route | Methods | Notes |
| --- | --- | --- |
| `/api/students/` | GET, POST | `?search=` matches name or e-mail, `?course=<id>` filters by enrolment |
| `/api/students/<id>/` | GET, PUT, PATCH, DELETE | Writes accept `course_ids: [id, ...]` |
| `/api/courses/` | GET, POST | `?search=` matches title; each record carries `student_count` |
| `/api/courses/<id>/` | GET, PUT, PATCH, DELETE | Records embed their enrolled `students` |

Validation failures return `400` with a `{ "field": ["message"] }` body, which
the client renders next to the matching input. The browsable API is available
while `DEBUG` is on.

## Tests

```bash
cd server
python manage.py test
```

The suite covers the models, the CRUD endpoints, validation, search, seeding and
the whole auth flow (sign-up, sign-in, token access, sign-out).

## Production build

```bash
cd client
npm run build     # static files in client/dist/
```

Serve `client/dist/` from the same origin as the API (or set
`VITE_API_BASE_URL=https://api.example.com/api` at build time) and add the
hostnames to `DJANGO_ALLOWED_HOSTS`.

## Configuration

The server reads its settings from the environment, with development-friendly
defaults:

| Variable | Default |
| --- | --- |
| `DJANGO_SECRET_KEY` | the insecure development key |
| `DJANGO_DEBUG` | `1` |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1,[::1]` |
| `DJANGO_DB_NAME` | `db.sqlite3` |

The client reads:

| Variable | Default |
| --- | --- |
| `VITE_API_BASE_URL` | `/api` |
| `VITE_API_PROXY_TARGET` | `http://127.0.0.1:8000` |
| `PORT` | `3000` |

## Project structure

```
server/
  config/            project settings, root URLconf (admin + /api/)
  directory/
    models.py        Student & Course (many-to-many enrolment)
    serializers.py   API validation, normalisation and auth serializers
    views.py         StudentViewSet & CourseViewSet (DRF)
    auth_views.py    sign-up, sign-in, sign-out, current user
    urls.py          /api/ routes
    admin.py         staff-side admin
    tests.py         API + auth test suite
    management/commands/seed_demo.py

client/
  index.html
  vite.config.js     dev server + /api proxy
  src/
    api.js           fetch wrapper, token header, auth endpoints
    auth.jsx         session context (token in localStorage + /auth/me/)
    App.jsx          routes and auth guards
    components/      layout, auth shell, forms, dialog, toasts, UI primitives
    pages/           students, courses and sign-in/sign-up screens
```
