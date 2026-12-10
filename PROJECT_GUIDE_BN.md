# Student Directory — সম্পূর্ণ প্রজেক্ট গাইড (A to Z বাংলায়)

এই ডকুমেন্টটি **Student Directory** প্রজেক্টটির **ফ্রন্টএন্ড (React + Vite)** এবং **ব্যাকএন্ড (Python + Django + DRF)** কীভাবে তৈরি হয়েছে, কীভাবে একে অপরের সাথে কানেক্টেড, এবং ভবিষ্যতে কীভাবে নতুন ফিচার আপডেট করতে হবে — তার ধাপে ধাপে বিস্তারিত গাইড।

> **টিপস:** আপনি যেহেতু আগে **Node.js + Express** দিয়ে ফুল-স্ট্যাক প্রজেক্ট করেছেন, তাই প্রতিটি গুরুত্বপূর্ণ ধাপে Express-এর সাথে Django-র তুলনাও দেওয়া হয়েছে যাতে আপনার বুঝতে অনেক সহজ হয়।

---

## সূচিপত্র

1. [প্রজেক্টের বড় চিত্র (Architecture Overview)](#১-প্রজেক্টের-বড়-চিত্র-architecture-overview)
2. [Node.js / Express বনাম Python / Django (তুলনামূলক ম্যাপ)](#২-nodejs--express-বনাম-python--django-তুলনামূলক-ম্যাপ)
3. [ফোল্ডার স্ট্রাকচার](#৩-ফোল্ডার-স্ট্রাকচার)
4. [ব্যাকএন্ড (server/) — ধাপে ধাপে বিশ্লেষণ](#৪-ব্যাকএন্ড-server--ধাপে-ধাপে-বিশ্লেষণ)
5. [ফ্রন্টএন্ড (client/) ও ব্যাকএন্ড কানেকশন — ধাপে ধাপে বিশ্লেষণ](#৫-ফ্রন্টএন্ড-client-ও-ব্যাকএন্ড-কানেকশন--ধাপে-ধাপে-বিশ্লেষণ)
6. [একটি রিকোয়েস্টের সম্পূর্ণ লাইফসাইকেল (End-to-End Trace)](#৬-একটি-রিকোয়েস্টের-সম্পূর্ণ-লাইফসাইকেল-end-to-end-trace)
7. [API এন্ডপয়েন্ট রেফারেন্স](#৭-api-এন্ডপয়েন্ট-রেফারেন্স)
8. [প্রজেক্ট রান ও টেস্ট করার নিয়ম (Windows PowerShell)](#৮-প্রজেক্ট-রান-ও-টেস্ট-করার-নিয়ম-windows-powershell)
9. [ভবিষ্যতে প্রজেক্ট আপডেট করার চেকলিস্ট](#৯-ভবিষ্যতে-প্রজেক্ট-আপডেট-করার-চেকলিস্ট)

---

## ১. প্রজেক্টের বড় চিত্র (Architecture Overview)

এই প্রজেক্টটি **Decoupled (আলাদা) Client-Server** আর্কিটেকচারে তৈরি:

- **`server/` (Backend):** Python, **Django 6.1.3** এবং **Django REST Framework (DRF 3.18.3)** দিয়ে তৈরি। এটি কোনো HTML পেজ রেন্ডার করে না (শুধু `/admin/` প্যানেল ছাড়া)। এর কাজ শুধু **JSON API** দেওয়া, ডেটা ভ্যালিডেট করা, অথেনটিকেশন চেক করা এবং **SQLite (`db.sqlite3`)** ডাটাবেজে ডেটা সেভ করা।
- **`client/` (Frontend):** **React 19**, **React Router DOM 7**, **Vite 8** এবং **Tailwind CSS 4** দিয়ে তৈরি। এটি ব্রাউজারে পুরো UI দেখায় এবং ব্যাকএন্ডের JSON API-তে `fetch()` রিকোয়েস্ট পাঠিয়ে ডেটা আনে বা সেভ করে।

```mermaid
flowchart LR
    U["User Browser<br/>http://127.0.0.1:3000"] -->|React UI + /api/... fetch| V["Vite Dev Server<br/>(client/vite.config.js)"]
    V -->|/api, /admin, /static proxy| D["Django + DRF Server<br/>http://127.0.0.1:8000"]
    D --> Auth["TokenAuthentication<br/>& IsAuthenticated"]
    Auth --> Views["DRF Views / ViewSets"]
    Views --> Ser["Serializers<br/>(Validation + JSON)"]
    Ser --> ORM["Django ORM<br/>(models.py)"]
    ORM --> DB[("SQLite<br/>server/db.sqlite3")]
```

### এখানে সবচেয়ে গুরুত্বপূর্ণ বিষয়:
ব্রাউজার কখনো সরাসরি `8000` পোর্টে রিকোয়েস্ট পাঠায় না (ডেভেলপমেন্ট মোডে)। ব্রাউজার পাঠায় `http://127.0.0.1:3000/api/...`-এ, আর **Vite dev server** সেই রিকোয়েস্টটা পেছন থেকে `http://127.0.0.1:8000/api/...`-এ ফরওয়ার্ড (proxy) করে দেয়। তাই ব্রাউজারের কাছে দুটোই একই origin মনে হয় এবং **আলাদা CORS কনফিগারেশনের দরকার হয়নি**।

---

## ২. Node.js / Express বনাম Python / Django (তুলনামূলক ম্যাপ)

আপনার Express-এর অভিজ্ঞতার সাথে Django-র প্রতিটি অংশ মিলিয়ে দেখুন:

| কাজ / কনসেপ্ট | Node.js + Express | এই প্রজেক্ট (Python + Django + DRF) |
| --- | --- | --- |
| প্যাকেজ লিস্ট | `package.json` | `server/requirements.txt` |
| আইসোলেটেড এনভায়রনমেন্ট | `node_modules/` | `.venv/` (Python Virtual Environment) |
| সার্ভার চালু করা | `npm run dev` / `node index.js` | `python manage.py runserver` |
| মেইন কনফিগ ও মিডলওয়্যার | `app.js` / `server.js` | `server/config/settings.py` |
| রুট রাউটার | `app.use('/api', apiRoutes)` | `server/config/urls.py` |
| রাউট ডেফিনিশন | `router.get('/students', ...)` | `server/directory/urls.py` (`DefaultRouter` + `path`) |
| কন্ট্রোলার (`req, res`) | `controllers/studentController.js` | `server/directory/views.py` & `auth_views.py` |
| ডাটাবেজ মডেল / স্কিমা | Mongoose Schema / Prisma / Sequelize | `server/directory/models.py` (`Student`, `Course`) |
| স্কিমা চেঞ্জ হিস্ট্রি | Prisma Migrate / SQL scripts | `python manage.py makemigrations` ও `migrate` (`migrations/`) |
| ইনপুট ভ্যালিডেশন ও ফিল্টারিং | Zod / Joi / `express-validator` | `server/directory/serializers.py` (`ModelSerializer`) |
| Auth (JWT / Token) | `jsonwebtoken` + auth middleware | `rest_framework.authtoken` (`TokenAuthentication`) |
| রিকোয়েস্ট প্রোটেকশন | `router.use(verifyToken)` | `REST_FRAMEWORK['DEFAULT_PERMISSION_CLASSES'] = [IsAuthenticated]` |
| রেট লিমিটিং | `express-rate-limit` | `ScopedRateThrottle` (`'auth': '30/min'`) |
| এডমিন প্যানেল | আলাদাভাবে বানাতে হয় | Django-তে বিল্ট-ইন (`/admin/`, কনফিগ `directory/admin.py`-এ) |

---

## ৩. ফোল্ডার স্ট্রাকচার

```text
student-directory/
├── README.md                              # মূল ইংরেজি ডকুমেন্টেশন
├── PROJECT_GUIDE_BN.md                    # এই বাংলা গাইড ফাইলটি
├── server/                                # ব্যাকএন্ড (Django + DRF)
│   ├── manage.py                          # Django CLI রানার (runserver, migrate, test...)
│   ├── requirements.txt                   # Python প্যাকেজ লিস্ট (Django, DRF)
│   ├── db.sqlite3                         # লোকাল SQLite ডাটাবেজ ফাইল
│   ├── config/                            # প্রজেক্ট-লেভেল কনফিগারেশন
│   │   ├── settings.py                    # অ্যাপ, ডাটাবেজ, DRF, Auth, Throttle সেটিংস
│   │   ├── urls.py                        # রুট URL (/admin/ এবং /api/)
│   │   ├── wsgi.py / asgi.py              # প্রোডাকশন সার্ভার এন্ট্রিপয়েন্ট
│   └── directory/                         # আসল অ্যাপ (Students, Courses, Auth)
│       ├── models.py                      # Course ও Student ডাটাবেজ টেবিল
│       ├── migrations/0001_initial.py     # ডাটাবেজ টেবিল তৈরির মাইগ্রেশন
│       ├── serializers.py                 # JSON রূপান্তর + ভ্যালিডেশন + নরমালাইজেশন
│       ├── views.py                       # StudentViewSet ও CourseViewSet (CRUD + Search)
│       ├── auth_views.py                  # Register, Login, Logout, Me API ভিউ
│       ├── urls.py                        # /api/ এর ভেতরের সব রাউট
│       ├── admin.py                       # /admin/ প্যানেল কনফিগ
│       ├── tests.py                       # স্বয়ংক্রিয় API, মডেল ও Auth টেস্ট স্যুইট
│       └── management/commands/seed_demo.py # ডেমো ডেটা ও demo@example.com তৈরি করে
└── client/                                # ফ্রন্টএন্ড (React + Vite + Tailwind)
    ├── index.html                         # সিঙ্গেল পেজ অ্যাপের রুট HTML (<div id="root">)
    ├── package.json                       # React, React Router, Vite, Tailwind ডিপেন্ডেন্সি
    ├── vite.config.js                     # পোর্ট ৩০০০ এবং /api -> :8000 প্রক্সি সেটিংস
    └── src/
        ├── main.jsx                       # BrowserRouter দিয়ে App রেন্ডার করে
        ├── App.jsx                        # সব রাউট + RequireAuth / GuestOnly গার্ড
        ├── api.js                         # fetch wrapper, Token হেডার, Error হ্যান্ডলার
        ├── auth.jsx                       # AuthContext (localStorage টোকেন + /auth/me/)
        ├── index.css                      # Tailwind CSS 4 + কাস্টম অ্যানিমেশন
        ├── components/                    # Reusable UI কম্পোনেন্ট
        │   ├── Layout.jsx                 # সাইডবার (Desktop) + ড্রয়ার (Mobile) + আউটলেট
        │   ├── AuthShell.jsx              # Login/Register পেজের দুই-কলাম ডিজাইন
        │   ├── FormField.jsx              # TextField, TextareaField, PasswordField + এরর
        │   ├── ConfirmDialog.jsx          # ডিলিট কনফার্মেশন পপ-আপ মডাল
        │   ├── Toast.jsx                  # সফল/ব্যর্থ মেসেজের টোস্ট নোটিফিকেশন
        │   └── ui.jsx                     # Button, Card, Badge, Avatar, SearchInput ইত্যাদি
        └── pages/                         # প্রতিটি স্ক্রিনের পেজ কম্পোনেন্ট
            ├── LoginPage.jsx
            ├── RegisterPage.jsx
            ├── StudentsPage.jsx           # স্টুডেন্ট লিস্ট + সার্চ + ডিলিট
            ├── StudentDetailPage.jsx      # একজন স্টুডেন্টের বিস্তারিত ও কোর্স
            ├── StudentFormPage.jsx        # স্টুডেন্ট Add / Edit ফর্ম
            ├── CoursesPage.jsx            # কোর্স লিস্ট + সার্চ + ডিলিট
            ├── CourseDetailPage.jsx       # একটি কোর্সের বিস্তারিত ও স্টুডেন্ট লিস্ট
            ├── CourseFormPage.jsx         # কোর্স Add / Edit ফর্ম
            └── NotFoundPage.jsx           # 404 পেজ
```

---

## ৪. ব্যাকএন্ড (`server/`) — ধাপে ধাপে বিশ্লেষণ

### ধাপ ১: প্রজেক্ট কনফিগারেশন (`server/config/settings.py` ও `urls.py`)

Django-তে প্রজেক্টের মূল সেটিংস থাকে `server/config/settings.py`-এ:

1. **`INSTALLED_APPS`:**
   - Django-র ডিফল্ট অ্যাপ (`admin`, `auth`, `sessions`, ইত্যাদি)
   - `'rest_framework'` — JSON API বানানোর ফ্রেমওয়ার্ক (DRF)
   - `'rest_framework.authtoken'` — ডাটাবেজে টোকেন টেবিল তৈরি করে (`authtoken_token`), যাতে প্রতি ইউজারের জন্য একটি ইউনিক টোকেন রাখা যায়।
   - `'directory.apps.DirectoryConfig'` — আমাদের কাস্টম `directory` অ্যাপ।
2. **`DATABASES`:**
   - ডিফল্ট হিসেবে SQLite ব্যবহার করা হয়েছে (`server/db.sqlite3`)। `DJANGO_DB_NAME` এনভায়রনমেন্ট ভেরিয়েবল দিয়ে নাম বদলানো যায়।
3. **`REST_FRAMEWORK` ডিকশনারি (খুব গুরুত্বপূর্ণ):**
   - `DEFAULT_AUTHENTICATION_CLASSES`:
     - `TokenAuthentication`: রিকোয়েস্ট হেডারে `Authorization: Token <key>` চেক করে `request.user` সেট করে।
     - `SessionAuthentication`: ব্রাউজার থেকে `/admin/` বা DRF Browsable API ব্যবহার করার জন্য।
   - `DEFAULT_PERMISSION_CLASSES`:
     - `IsAuthenticated`: অর্থাৎ **সারা অ্যাপের সব API এন্ডপয়েন্ট প্রাইভেট**। ভ্যালিড টোকেন ছাড়া রিকোয়েস্ট পাঠালে সরাসরি `401 Unauthorized` রিটার্ন করবে। (শুধু Login ও Register-এ এটি ওভাররাইড করে `AllowAny` করা হয়েছে)।
   - `DEFAULT_THROTTLE_RATES`:
     - `'auth': '30/min'` — Login এবং Register-এ প্রতি ক্লায়েন্ট IP থেকে মিনিটে সর্বোচ্চ ৩০ বার রিকোয়েস্ট করা যাবে (Brute-force ঠেকাতে)।
   - `DEFAULT_PAGINATION_CLASS: None`: পেজিনেশন বন্ধ রাখা হয়েছে, তাই লিস্ট API সরাসরি JSON Array `[...]` রিটার্ন করে।
4. **রুট URL (`server/config/urls.py`):**
   - `admin/` -> Django অ্যাডমিন প্যানেল।
   - `api/` -> `directory/urls.py`-এ পাঠিয়ে দেয়।

---

### ধাপ ২: ডাটাবেজ মডেল ও রিলেশনশিপ (`server/directory/models.py`)

এখানে দুটি মডেল (ডাটাবেজ টেবিল) আছে:

1. **`Course` মডেল:**
   - `title`: `CharField(max_length=120)`
   - `description`: `TextField(blank=True)` (অপশনাল)
   - `credits`: `PositiveIntegerField(default=3)`
   - `Meta.ordering = ["title"]` — ডিফল্টভাবে কোর্সগুলো নামের বর্ণানুক্রমে (`A-Z`) সাজানো থাকবে।

2. **`Student` মডেল:**
   - `name`: `CharField(max_length=120)`
   - `email`: `EmailField(unique=True)` — প্রতিটি স্টুডেন্টের ইমেইল ইউনিক হতে হবে।
   - `enrolled_at`: `DateField(auto_now_add=True)` — স্টুডেন্ট তৈরি হওয়ার দিনের তারিখ অটোমেটিক সেভ হয়।
   - `courses`: `ManyToManyField(Course, blank=True, related_name="students")`

#### Many-to-Many সম্পর্ক কীভাবে কাজ করে?
- একজন স্টুডেন্ট অনেকগুলো কোর্সে ভর্তি হতে পারে, আবার একটি কোর্সে অনেক স্টুডেন্ট থাকতে পারে।
- `python manage.py migrate` চালানোর সময় Django (`0001_initial.py`) নিজেই `directory_student_courses` নামে একটি **junction/pivot table** তৈরি করে দেয়।
- `related_name="students"` দেওয়ার ফলে:
  - `student.courses.all()` -> ওই স্টুডেন্টের সব কোর্স পাওয়া যায়।
  - `course.students.all()` -> ওই কোর্সের সব স্টুডেন্ট পাওয়া যায়।
- কোনো কোর্স বা স্টুডেন্ট ডিলিট করলে শুধু মাঝখানের এনরোলমেন্ট লিংক মুছে যায়; অন্য টেবিলের রেকর্ড ডিলিট হয় না।

---

### ধাপ ৩: সিরিয়ালাইজার ও ভ্যালিডেশন (`server/directory/serializers.py`)

Express-এ যেমন `req.body` ভ্যালিডেট করতে Zod/Joi ব্যবহার করা হয় আর রেসপন্স পাঠাতে ম্যানুয়ালি `res.json(...)` সাজাতে হয়, DRF-এ দুটো কাজই **Serializer** করে।

1. **Summary Serializers (`CourseSummarySerializer`, `StudentSummarySerializer`):**
   - এগুলো ছোট ভার্সন: স্টুডেন্টের ভেতর কোর্স দেখাতে গেলে শুধু `id, title, credits` দেখায়; আর কোর্সের ভেতর স্টুডেন্ট দেখাতে গেলে শুধু `id, name, email` দেখায় (যাতে ইনফিনিট লুপ বা অপ্রয়োজনীয় বড় ডেটা না যায়)।

2. **`StudentSerializer`:**
   - পড়ার সময় (`GET`): `courses` ফিল্ডে `CourseSummarySerializer(many=True, read_only=True)` দিয়ে কোর্সগুলোর পুরো অবজেক্ট দেখায়।
   - লেখার সময় (`POST` / `PATCH`): `course_ids` ফিল্ড (`PrimaryKeyRelatedField`, `write_only=True`) দিয়ে শুধু কোর্সের ID-র লিস্ট নেয়, যেমন `[1, 2]`। `source="courses"` থাকায় DRF অটোমেটিক `student.courses` সেট করে দেয়।
   - **`to_internal_value(self, data)`:** ভ্যালিডেশন চলার আগেই `name` ও `email` থেকে বাড়তি স্পেস (`strip()`) ফেলে দেয় এবং `email`-কে lowercase (`lower()`) করে। ফলে `"  Ayesha@Example.COM "` আর `"ayesha@example.com"` ডুপ্লিকেট হিসেবে ধরা পড়ে!

3. **`CourseSerializer`:**
   - `students`: read-only তালিকা।
   - `student_count`: `read_only=True` (এটি ভিউ থেকে `annotate` করে আসে)।
   - `validate_title`: শুধু স্পেস দিলে `"Title cannot be blank."` এরর দেয়।
   - `validate_credits`: ক্রেডিট `1` থেকে `60` এর বাইরে হলে `"Credits must be between 1 and 60."` এরর দেয়।

4. **Auth Serializers:**
   - `find_user(identifier)`: ইমেইল বা ইউজারনেম দিয়ে case-insensitive ভাবে (`iexact`) Django-র বিল্ট-ইন `User` খুঁজে বের করে।
   - `UserSerializer`: `id, username, email, name, is_staff, date_joined` রিটার্ন করে (পাসওয়ার্ড কখনোই পাঠায় না)।
   - `RegisterSerializer`:
     - চেক করে ইমেইলটি আগে ব্যবহার হয়েছে কি না।
     - `password` ও `password_confirm` মিলিয়ে দেখে।
     - Django-র বিল্ট-ইন `validate_password` দিয়ে স্ট্রং পাসওয়ার্ড নিয়ম চেক করে (`settings.py`-এর `AUTH_PASSWORD_VALIDATORS`)।
     - `User.objects.create_user(...)` দিয়ে পাসওয়ার্ড হ্যাশ করে ইউজার সেভ করে (ইমেইলকেই `username` ও `email` হিসেবে সেভ করে)।
   - `LoginSerializer`:
     - ইউজার খুঁজে `user.check_password(...)` এবং `user.is_active` চেক করে। ভুল হলে `non_field_errors` দেয়।

> **নোট:** DRF-এ কোনো ভ্যালিডেশন ফেল করলে অটোমেটিক `400 Bad Request` স্ট্যাটাস কোড এবং `{ "field_name": ["error message"] }` ফরম্যাটে JSON রিটার্ন করে। React ফ্রন্টএন্ড ঠিক এই ফরম্যাট ধরেই প্রতিটি ইনপুটের নিচে এরর দেখায়!

---

### ধাপ ৪: ভিউ ও বিজনেস লজিক (`views.py` এবং `auth_views.py`)

#### ক) `server/directory/views.py`
এখানে DRF-এর `viewsets.ModelViewSet` ব্যবহার করা হয়েছে। Express-এ যেটার জন্য ৫টি আলাদা ফাংশন (`getAll`, `getOne`, `create`, `update`, `delete`) লিখতে হতো, `ModelViewSet` একাই সেই ৫টি কাজ করে দেয়!

- **`StudentViewSet`:**
  - `Student.objects.prefetch_related("courses").order_by("name")` — `prefetch_related` ব্যবহার করা হয়েছে যাতে N+1 কুয়েরি সমস্যা না হয় (অর্থাৎ প্রতি স্টুডেন্টের জন্য আলাদা আলাদা SQL কুয়েরি না চলে)।
  - `?search=...`: `Q(name__icontains=search) | Q(email__icontains=search)` দিয়ে নাম বা ইমেইলে সার্চ করে।
  - `?course=<id>`: নির্দিষ্ট কোর্সে এনরোল করা স্টুডেন্ট ফিল্টার করে।

- **`CourseViewSet`:**
  - `Course.objects.annotate(student_count=Count("students")).prefetch_related("students").order_by("title")` — ডাটাবেজ থেকেই `COUNT` করে `student_count` নিয়ে আসে।
  - `?search=...`: `title__icontains=search` দিয়ে কোর্স সার্চ করে।

#### খ) `server/directory/auth_views.py`
- **`token_payload(user)`:** `Token.objects.get_or_create(user=user)` দিয়ে ইউজারের টোকেন নেয় বা বানায় এবং `{"token": token.key, "user": UserSerializer(user).data}` রিটার্ন করে।
- **`ThrottledAuthView`:** এটি একটি বেস ক্লাস যেখানে:
  - `authentication_classes = []` (লগইন করার আগে তো টোকেন থাকবে না)
  - `permission_classes = [AllowAny]` (পাবলিক অ্যাক্সেস)
  - `throttle_classes = [ScopedRateThrottle]`, `throttle_scope = "auth"` (মিনিটে ৩০ বারের লিমিট)
- **`RegisterView` (`POST`):** নতুন ইউজার তৈরি করে `201 Created` ও `{token, user}` দেয়।
- **`LoginView` (`POST`):** লগইন ভেরিফাই করে `200 OK` ও `{token, user}` দেয়।
- **`LogoutView` (`POST`):** বর্তমান টোকেনটি (`request.auth`) ডাটাবেজ থেকে `delete()` করে দেয় এবং `204 No Content` দেয়। ফলে ওই টোকেন দিয়ে আর কাজ করা যায় না।
- **`MeView` (`GET`):** বর্তমানে লগইন করা ইউজারের তথ্য রিটার্ন করে।

---

### ধাপ ৫: রাউটিং (`server/directory/urls.py`)

```python
router = DefaultRouter()
router.register("students", views.StudentViewSet, basename="student")
router.register("courses", views.CourseViewSet, basename="course")
```
`DefaultRouter` নিজে থেকেই নিচের URL-গুলো তৈরি করে:
- `students/` -> List (`GET`), Create (`POST`)
- `students/<pk>/` -> Retrieve (`GET`), Update (`PUT`/`PATCH`), Delete (`DELETE`)
- `courses/` এবং `courses/<pk>/` -> একইভাবে।

আর `urlpatterns`-এ যোগ করা হয়েছে:
- `auth/register/`, `auth/login/`, `auth/logout/`, `auth/me/`।

(যেহেতু `config/urls.py`-এ `path("api/", include("directory.urls"))` আছে, তাই সব রাউটের শুরুতে `/api/` যুক্ত হয়।)

---

### ধাপ ৬: অ্যাডমিন, ডেমো সিডার ও টেস্ট (`admin.py`, `seed_demo.py`, `tests.py`)

- **`directory/admin.py`:** `CourseAdmin` ও `StudentAdmin` রেজিস্টার করা আছে। `filter_horizontal = ("courses",)` দেওয়ায় অ্যাডমিন প্যানেলে কোর্স সিলেক্ট করার সুন্দর দুই-বক্স UI পাওয়া যায়।
- **`management/commands/seed_demo.py`:** কাস্টম ম্যানেজমেন্ট কমান্ড। `python manage.py seed_demo` চালালে `get_or_create` ব্যবহার করে ৪টি কোর্স, ৮টি স্টুডেন্ট (এনরোলমেন্ট সহ) এবং `demo@example.com` / `demo12345` অ্যাকাউন্ট তৈরি করে। এটি বারবার চালালেও ডুপ্লিকেট তৈরি করে না বা পাসওয়ার্ড রিসেট করে না।
- **`directory/tests.py`:** ৪৬০ লাইনের পূর্ণাঙ্গ টেস্ট স্যুইট (`APITestCase`), যা মডেল, CRUD, ভ্যালিডেশন, সার্চ, ফিল্টার, `seed_demo` এবং পুরো Auth ফ্লো টেস্ট করে।

---

## ৫. ফ্রন্টএন্ড (`client/`) ও ব্যাকএন্ড কানেকশন — ধাপে ধাপে বিশ্লেষণ

### ধাপ ১: Vite Proxy — যেভাবে ফ্রন্টএন্ড ও ব্যাকএন্ড যুক্ত হয় (`client/vite.config.js`)

ডেভেলপমেন্টের সময় React চলে `http://127.0.0.1:3000`-এ এবং Django চলে `http://127.0.0.1:8000`-এ।

`client/vite.config.js`-এ লেখা আছে:
```js
const apiTarget = process.env.VITE_API_PROXY_TARGET ?? 'http://127.0.0.1:8000'
...
proxy: {
  '/api': { target: apiTarget, changeOrigin: true },
  '/admin': { target: apiTarget, changeOrigin: true },
  '/static': { target: apiTarget, changeOrigin: true },
}
```
এর মানে:
- React কোড যখন `fetch('/api/students/')` কল করে, রিকোয়েস্ট যায় `http://127.0.0.1:3000/api/students/`-এ।
- Vite দেখে URL-এর শুরুতে `/api` আছে, তাই সে রিকোয়েস্টটি ট্রান্সফার করে দেয় `http://127.0.0.1:8000/api/students/`-এ।
- একইভাবে `/admin` ও `/static` প্রক্সি করা আছে, তাই ফ্রন্টএন্ডের সাইডবারের "Django admin" লিংকে ক্লিক করলেও সেটি কাজ করে!
- প্রোডাকশন বিল্ডে (`npm run build`) যদি API অন্য ডোমেইনে থাকে, তখন `VITE_API_BASE_URL` সেট করে দেওয়া যায়।

---

### ধাপ ২: সেন্ট্রাল API ক্লায়েন্ট (`client/src/api.js`)

পুরো ফ্রন্টএন্ডের সব নেটওয়ার্ক কল এই একটি ফাইলের `request()` ফাংশনের মাধ্যমে যায়:

1. **Base URL:** `import.meta.env.VITE_API_BASE_URL ?? '/api'`
2. **Token ইনজেকশন:** মডিউল-লেভেল ভেরিয়েবল `authToken` ধরে রাখে। `auth: true` থাকলে (ডিফল্ট) হেডারে যোগ করে:
   ```http
   Authorization: Token <authToken>
   ```
3. **JSON হ্যান্ডলিং:**
   - `body` থাকলে `Content-Type: application/json` পাঠায় এবং `JSON.stringify(body)` করে।
   - রেসপন্স `204 No Content` হলে (যেমন `DELETE` বা `logout`) `null` রিটার্ন করে।
4. **Error হ্যান্ডলিং ও Auto-Logout:**
   - সার্ভার বন্ধ থাকলে `ApiError('Cannot reach the API. Is the Django server running?', 0, null)` থ্রো করে।
   - `401 Unauthorized` পেলে (এবং `auth: true` হলে) `unauthorizedHandler()` কল করে — যা `auth.jsx`-এ সেশন ক্লিয়ার করে ইউজারকে `/login`-এ পাঠিয়ে দেয়।
   - `400 Bad Request` হলে `ApiError` তৈরি হয়। `fieldErrorMessages(error)` হেল্পার ফাংশন DRF-এর `{ email: ["..."] }` অ্যারে ফরম্যাটকে সাধারণ `{ email: "..." }` স্ট্রিং ম্যাপে রূপান্তর করে।
5. **এক্সপোর্ট করা API অবজেক্ট:**
   - `authApi`: `login`, `register`, `logout`, `me`
   - `studentsApi`: `list(params)`, `get(id)`, `create(payload)`, `update(id, payload)` (`PATCH`), `remove(id)`
   - `coursesApi`: `list(params)`, `get(id)`, `create(payload)`, `update(id, payload)` (`PATCH`), `remove(id)`

---

### ধাপ ৩: অথেনটিকেশন ও সেশন ম্যানেজমেন্ট (`client/src/auth.jsx`)

`AuthProvider` পুরো অ্যাপকে র‍্যাপ করে রাখে:
- **টোকেন স্টোরেজ:** ব্রাউজারের `localStorage`-এ `'student-directory:token'` কী-তে টোকেন সেভ থাকে, যাতে পেজ রিফ্রেশ করলেও লগইন না হারায়।
- **Boot Verification (`useEffect`):** অ্যাপ চালু বা রিফ্রেশ হলে:
  1. `token` না থাকলে `user = null`, `ready = true` হয়ে যায়।
  2. `token` থাকলে `ready = false` অবস্থায় `authApi.me()` (`/api/auth/me/`) কল করে।
  3. সার্ভার ভ্যালিড `user` দিলে `setUser(account)` ও `setReady(true)` হয়।
  4. টোকেন ভুল বা এক্সপায়ারড হলে (catch ব্লকে) টোকেন ও ইউজার ক্লিয়ার হয়ে `ready = true` হয়।
- **`login`, `register`, `logout`:**
  - `login`/`register` সফল হলে `startSession(data)` কল করে — সাথে সাথে `setAuthToken(data.token)`, `setToken`, `setUser` সেট করে।
  - `logout` করলে `/api/auth/logout/`-এ POST পাঠায় (যাতে সার্ভারের টোকেন ডিলিট হয়) এবং লোকাল সেশন ক্লিয়ার করে।

---

### ধাপ ৪: রাউটিং ও প্রোটেক্টেড গার্ড (`client/src/App.jsx`)

`main.jsx` -> `<BrowserRouter>` -> `<App />`।
`App.jsx`-এ দুটি স্পেশাল গার্ড কম্পোনেন্ট আছে:

1. **`GuestOnly`:**
   - শুধু `/login` ও `/register` পেজের জন্য।
   - `ready === false` হলে `BootSplash` (লোডিং স্ক্রিন) দেখায়।
   - আগে থেকেই `user` লগইন করা থাকলে `/` (বা যে পেজ থেকে এসেছিল) সেখানে পাঠিয়ে দেয়।
2. **`RequireAuth`:**
   - সব মূল পেজের জন্য।
   - `ready === false` হলে `BootSplash` দেখায়।
   - `user` না থাকলে `/login`-এ রিডাইরেক্ট করে (`state={{ from: location }}` সহ, যাতে লগইন করার পর আগের পেজে ফিরে আসা যায়)।
   - `user` থাকলে `<Outlet />` (অর্থাৎ `<Layout />` ও ভেতরের পেজ) দেখায়।

#### ফ্রন্টএন্ড রাউট লিস্ট:
- `/login` -> `LoginPage`
- `/register` -> `RegisterPage`
- `/` -> `StudentsPage` (মূল ড্যাশবোর্ড/স্টুডেন্ট তালিকা)
- `/students/new` -> `StudentFormPage` (Create মোড)
- `/students/:id` -> `StudentDetailPage`
- `/students/:id/edit` -> `StudentFormPage` (Edit মোড)
- `/courses` -> `CoursesPage`
- `/courses/new` -> `CourseFormPage` (Create মোড)
- `/courses/:id` -> `CourseDetailPage`
- `/courses/:id/edit` -> `CourseFormPage` (Edit মোড)
- `*` -> `NotFoundPage`

---

### ধাপ ৫: কম্পোনেন্ট ও পেজগুলোর কাজ

#### Reusable Components (`client/src/components/`)
- **`Layout.jsx`:** ডেস্কটপে ফিক্সড বাম দিকের সাইডবার, আর মোবাইলে টপ অ্যাপ বার + স্লাইড-ওভার ড্রয়ার (Escape কী ও ব্যাকড্রপ ক্লিক দিয়ে বন্ধ হয়)। নিচে ইউজারের নাম/ইমেইল ও Logout বাটন আছে। `user.is_staff` সত্য হলে `/admin/` লিংক দেখায়।
- **`AuthShell.jsx`:** Login ও Register পেজের বাম পাশে ডার্ক ব্র্যান্ডেড প্যানেল আর ডান পাশে ফর্ম।
- **`FormField.jsx`:** `TextField`, `TextareaField`, `PasswordField` (Show/Hide টগল সহ)। প্রতিটিতে `error` প্রপ থাকলে লাল বর্ডার ও নিচে এরর মেসেজ দেখায়।
- **`ConfirmDialog.jsx`:** কোনো স্টুডেন্ট বা কোর্স ডিলিট করার আগে কনফার্মেশন মডাল।
- **`Toast.jsx`:** `useToast()` হুক দিয়ে পেজের নিচে-ডানে ৪ সেকেন্ডের জন্য সবুজ/লাল নোটিফিকেশন দেখায়।
- **`ui.jsx`:** ডিজাইন সিস্টেমের মূল প্রিমিটিভগুলো (`Button`, `ButtonLink`, `Card`, `PageHeader`, `Badge`, `Avatar` — নামের অক্ষর থেকে ইনিশিয়াল ও রঙ বানায়, `SearchInput`, `LoadingState` skeleton, `ErrorState`, `EmptyState`)।

#### Pages (`client/src/pages/`)
- **`StudentsPage.jsx` ও `CoursesPage.jsx`:**
  - `useEffect`-এ `250ms` ডিবাউন্স টাইমার দিয়ে সার্চ করে (`studentsApi.list({ search: term })`), যাতে প্রতি অক্ষর টাইপ করার সাথে সাথে সার্ভারে অতিরিক্ত রিকোয়েস্ট না যায়।
  - মোবাইলে কার্ড লিস্ট (`md:hidden`) এবং ট্যাবলেট/ডেস্কটপে টেবিল (`hidden md:block`) দেখায়।
  - ডিলিট করার পর `reloadKey` বাড়িয়ে লিস্ট রি-ফেচ করে এবং Toast দেখায়।
- **`StudentDetailPage.jsx` ও `CourseDetailPage.jsx`:**
  - URL থেকে `useParams()` দিয়ে `id` নিয়ে `.get(id)` কল করে। `404` পেলে ইউজার-ফ্রেন্ডলি মেসেজ দেখায়।
  - স্টুডেন্ট ডিটেইলে কোর্সের লিংক আর কোর্স ডিটেইলে স্টুডেন্টের লিংক দেওয়া আছে (দুই দিক থেকেই নেভিগেট করা যায়)।
- **`StudentFormPage.jsx` ও `CourseFormPage.jsx`:**
  - `useParams()`-এ `id` থাকলে `isEdit = true`, না থাকলে `false`। এভাবে **একই কম্পোনেন্ট দিয়ে Create ও Edit দুটোই করা হয়েছে**।
  - `StudentFormPage`-এ প্রথমে `coursesApi.list()` দিয়ে সব কোর্স লোড করে চেকবক্স দেখায়। সাবমিট করলে `{ name, email, course_ids: [...] }` পাঠায়।
  - সার্ভার থেকে `400` এরর আসলে `setFieldErrors(fieldErrorMessages(err))` দিয়ে প্রতিটি ফিল্ডের নিচে সার্ভারের ভ্যালিডেশন মেসেজ বসিয়ে দেয়।

---

## ৬. একটি রিকোয়েস্টের সম্পূর্ণ লাইফসাইকেল (End-to-End Trace)

ধরুন আপনি **"Add student"** ফর্ম সাবমিট করলেন। শুরু থেকে শেষ পর্যন্ত ভেতরে কী কী ঘটে দেখুন:

```mermaid
sequenceDiagram
    participant UI as StudentFormPage.jsx
    participant API as api.js
    participant Vite as Vite Proxy (:3000)
    participant Auth as DRF TokenAuthentication
    participant View as StudentViewSet (views.py)
    participant Ser as StudentSerializer (serializers.py)
    participant DB as SQLite (db.sqlite3)

    UI->>API: studentsApi.create({name, email, course_ids})
    API->>Vite: POST /api/students/<br/>Header: Authorization: Token xyz...
    Vite->>Auth: Forward to 127.0.0.1:8000/api/students/
    Auth->>DB: Verify token in authtoken_token
    DB-->>Auth: Valid user found
    Auth->>View: request.user set -> StudentViewSet.create()
    View->>Ser: StudentSerializer(data=request.data)
    Ser->>Ser: to_internal_value() -> strip & lowercase email
    Ser->>Ser: Validate unique email & course_ids
    alt Validation Error (400)
        Ser-->>UI: { email: ["student with this email already exists."] }
        UI-->>UI: Show error under Email input
    else Valid Data (201)
        Ser->>DB: INSERT Student + INSERT student_courses rows
        DB-->>Ser: Saved Student object
        Ser-->>UI: 201 Created + JSON {id, name, email, enrolled_at, courses}
        UI-->>UI: Show Toast & navigate to /students/<id>
    end
```

---

## ৭. API এন্ডপয়েন্ট রেফারেন্স

সব API-এর Base URL হলো `/api/`। Auth বাদে বাকি সব রিকোয়েস্টে হেডার থাকতে হবে: `Authorization: Token <token>`।

### Authentication (`/api/auth/...`)

| Method | Endpoint | Body | Response | কাজ |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register/` | `name`, `email`, `password`, `password_confirm` | `201`: `{ token, user }` | নতুন অ্যাকাউন্ট তৈরি |
| `POST` | `/api/auth/login/` | `email` (বা username), `password` | `200`: `{ token, user }` | লগইন ও টোকেন নেওয়া |
| `POST` | `/api/auth/logout/` | *(খালি)* | `204 No Content` | ডাটাবেজ থেকে টোকেন ডিলিট |
| `GET` | `/api/auth/me/` | *(খালি)* | `200`: `user` object | বর্তমান ইউজারের তথ্য |

### Students & Courses (`/api/students/`, `/api/courses/`)

| Method | Endpoint | Query / Body | কাজ |
| --- | --- | --- | --- |
| `GET` | `/api/students/` | `?search=...` , `?course=<id>` | স্টুডেন্ট লিস্ট + এনরোল করা কোর্স |
| `POST` | `/api/students/` | `name`, `email`, `course_ids` | নতুন স্টুডেন্ট তৈরি |
| `GET` | `/api/students/<id>/` | — | নির্দিষ্ট স্টুডেন্টের বিস্তারিত |
| `PUT` / `PATCH` | `/api/students/<id>/` | `name`, `email`, `course_ids` | স্টুডেন্ট আপডেট |
| `DELETE` | `/api/students/<id>/` | — | স্টুডেন্ট ডিলিট (`204`) |
| `GET` | `/api/courses/` | `?search=...` | কোর্স লিস্ট (`student_count` সহ) |
| `POST` | `/api/courses/` | `title`, `description`, `credits` | নতুন কোর্স তৈরি |
| `GET` | `/api/courses/<id>/` | — | কোর্সের বিস্তারিত (`students` সহ) |
| `PUT` / `PATCH` | `/api/courses/<id>/` | `title`, `description`, `credits` | কোর্স আপডেট |
| `DELETE` | `/api/courses/<id>/` | — | কোর্স ডিলিট (`204`) |

---

## ৮. প্রজেক্ট রান ও টেস্ট করার নিয়ম (Windows PowerShell)

দুটি আলাদা টার্মিনাল খুলতে হবে — একটি `server/`-এর জন্য, আরেকটি `client/`-এর জন্য।

### টার্মিনাল ১: ব্যাকএন্ড (`server/`)

```powershell
cd "h:\Exabyte Project\student-directory\server"

# যদি আগে .venv তৈরি করা না থাকে:
python -m venv .venv

# ভার্চুয়াল এনভায়রনমেন্ট অ্যাক্টিভেট:
.\.venv\Scripts\Activate.ps1

# প্যাকেজ ইনস্টল (প্রথমবার):
python -m pip install -r requirements.txt

# ডাটাবেজ মাইগ্রেশন:
python manage.py migrate

# ডেমো ডেটা ও ডেমো লগইন তৈরি (অপশনাল, বারবার চালানো যায়):
python manage.py seed_demo

# Django সার্ভার চালু (http://127.0.0.1:8000):
python manage.py runserver
```

- **ডেমো লগইন:** `demo@example.com` / `demo12345`
- **অ্যাডমিন প্যানেল (`/admin/`) এর জন্য সুপারইউজার বানাতে:** `python manage.py createsuperuser`
- **ব্যাকএন্ড টেস্ট চালাতে:** `python manage.py test`

### টার্মিনাল ২: ফ্রন্টএন্ড (`client/`)

```powershell
cd "h:\Exabyte Project\student-directory\client"

# প্যাকেজ ইনস্টল (প্রথমবার):
npm install

# ডেভ সার্ভার চালু (http://127.0.0.1:3000):
npm run dev
```

তারপর ব্রাউজারে ওপেন করুন: `http://127.0.0.1:3000`

---

## ৯. ভবিষ্যতে প্রজেক্ট আপডেট করার চেকলিস্ট

আপনি যখন এই প্রজেক্টে নতুন কোনো ফিচার যোগ করবেন, নিচের ক্রম (order) অনুসরণ করলে কোনো কিছু মিস হবে না:

### উদাহরণ ক: বিদ্যমান মডেলে নতুন ফিল্ড যোগ করা (যেমন `Student`-এ `phone` যোগ করা)
1. **`server/directory/models.py`:** `Student` ক্লাসে `phone = models.CharField(max_length=20, blank=True)` যোগ করুন।
2. **টার্মিনালে মাইগ্রেশন করুন:**
   ```powershell
   python manage.py makemigrations
   python manage.py migrate
   ```
3. **`server/directory/serializers.py`:** `StudentSerializer.Meta.fields`-এ `"phone"` যোগ করুন (দরকার হলে `validate_phone` লিখুন)।
4. **`server/directory/admin.py`:** চাইলে `list_display`-তে `"phone"` যোগ করুন।
5. **`server/directory/tests.py`:** নতুন ফিল্ডের জন্য টেস্ট লিখুন এবং `python manage.py test` চালান।
6. **`client/src/pages/StudentFormPage.jsx` ও `StudentDetailPage.jsx`:** ফর্মে `TextField` যোগ করুন এবং ডিটেইল পেজে দেখান।

### উদাহরণ খ: একদম নতুন রিসোর্স/মডেল যোগ করা (যেমন `Department` বা `Teacher`)
1. **`models.py`** -> নতুন ক্লাস লিখুন এবং `Student` বা `Course`-এর সাথে সম্পর্ক (`ForeignKey` বা `ManyToManyField`) দিন।
2. **`makemigrations` + `migrate`** -> ডাটাবেজ টেবিল তৈরি করুন।
3. **`serializers.py`** -> নতুন `ModelSerializer` লিখুন।
4. **`views.py`** -> নতুন `ModelViewSet` লিখুন (সার্চ/ফিল্টার থাকলে `get_queryset` ওভাররাইড করুন)।
5. **`urls.py`** -> `router.register("teachers", views.TeacherViewSet, basename="teacher")` যোগ করুন।
6. **`admin.py` ও `tests.py`** -> অ্যাডমিনে রেজিস্টার করুন এবং টেস্ট লিখুন।
7. **`client/src/api.js`** -> `teachersApi` অবজেক্ট যোগ করুন।
8. **`client/src/pages/` ও `App.jsx` ও `Layout.jsx`** -> নতুন পেজ, রাউট এবং সাইডবার মেনু আইটেম যোগ করুন।
