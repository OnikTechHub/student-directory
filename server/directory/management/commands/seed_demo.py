"""Seed the directory with demo courses and students.

Run with::

    python manage.py seed_demo

The command is safe to re-run: existing records (matched by course
title / student e-mail) are kept as they are, only missing ones are
created.
"""

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from directory.models import Course, Student

# A ready-to-use login for the React client (safe to re-run).
DEMO_EMAIL = "demo@example.com"
DEMO_PASSWORD = "demo12345"
DEMO_NAME = "Demo Teacher"

COURSES = [
    (
        "Python Backend Foundations",
        "Functions, modules, data modelling and testing with Python.",
        5,
    ),
    (
        "Django Web Applications",
        "Requests, the MVT pattern, models, forms and the ORM in practice.",
        5,
    ),
    (
        "Frontend Foundations",
        "Modern HTML, CSS and responsive page layout.",
        3,
    ),
    (
        "Databases & SQL",
        "Relational modelling, joins and querying with SQL.",
        4,
    ),
]

STUDENTS = [
    ("Ayesha Rahman", "ayesha.rahman@example.com",
     ["Python Backend Foundations", "Django Web Applications"]),
    ("Bilal Hassan", "bilal.hassan@example.com",
     ["Django Web Applications", "Databases & SQL"]),
    ("Chloe Tan", "chloe.tan@example.com",
     ["Frontend Foundations"]),
    ("Daniyal Ahmed", "daniyal.ahmed@example.com",
     ["Python Backend Foundations", "Django Web Applications", "Databases & SQL"]),
    ("Farah Iqbal", "farah.iqbal@example.com", []),
    ("Haroon Malik", "haroon.malik@example.com",
     ["Frontend Foundations", "Django Web Applications"]),
    ("Nadia Chowdhury", "nadia.chowdhury@example.com",
     ["Databases & SQL"]),
    ("Samir Uddin", "samir.uddin@example.com",
     ["Python Backend Foundations"]),
]


class Command(BaseCommand):
    help = "Seed the directory with demo courses and students (safe to re-run)."

    @transaction.atomic
    def handle(self, *args, **options):
        courses = {}
        for title, description, credits in COURSES:
            course, created = Course.objects.get_or_create(
                title=title,
                defaults={"description": description, "credits": credits},
            )
            courses[title] = course
            self._report(created, f"course  {title}")

        for name, email, course_titles in STUDENTS:
            student, created = Student.objects.get_or_create(
                email=email,
                defaults={"name": name},
            )
            if created:
                student.courses.set(courses[title] for title in course_titles)
            self._report(created, f"student {name}")

        user_model = get_user_model()
        user, created = user_model.objects.get_or_create(
            username=DEMO_EMAIL,
            defaults={"email": DEMO_EMAIL, "first_name": DEMO_NAME},
        )
        if created:
            user.set_password(DEMO_PASSWORD)
            user.save(update_fields=["password"])
        self._report(created, f"login   {DEMO_EMAIL} / {DEMO_PASSWORD}")

        self.stdout.write(
            self.style.SUCCESS(
                f"Done: {Course.objects.count()} courses, "
                f"{Student.objects.count()} students."
            )
        )

    def _report(self, created: bool, label: str) -> None:
        state = "created" if created else "exists "
        self.stdout.write(f"  {state}  {label}")
