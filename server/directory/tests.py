"""Tests for the student/course directory API.

Covers the models, the list/detail endpoints, the full create → update →
delete flow for both resources (including validation errors), the search
filters and the seed_demo command.
"""

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Course, Student


def make_course(title="Django Web Applications", **kwargs):
    return Course.objects.create(title=title, **kwargs)


def make_student(name="Ayesha Rahman", email="ayesha@example.com", **kwargs):
    return Student.objects.create(name=name, email=email, **kwargs)


class DirectoryApiTestCase(APITestCase):
    """Base class that signs a user in: the whole API is private."""

    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="tester@example.com",
            email="tester@example.com",
            password="test-pass-123",
        )
        self.client.force_authenticate(self.user)


class ModelTests(DirectoryApiTestCase):
    def test_course_str_returns_title(self):
        self.assertEqual(str(make_course(title="Databases & SQL")), "Databases & SQL")

    def test_student_str_returns_name(self):
        self.assertEqual(str(make_student()), "Ayesha Rahman")

    def test_student_can_enrol_in_many_courses(self):
        student = make_student()
        student.courses.add(make_course("Course A"), make_course("Course B"))
        self.assertEqual(student.courses.count(), 2)

    def test_course_students_related_name(self):
        course = make_course()
        course.students.add(make_student(), make_student(name="B", email="b@x.com"))
        self.assertEqual(course.students.count(), 2)

    def test_model_ordering(self):
        make_student(name="Zoe", email="zoe@example.com")
        make_student(name="Adam", email="adam@example.com")
        self.assertEqual(
            list(Student.objects.all()),
            [Student.objects.get(name="Adam"), Student.objects.get(name="Zoe")],
        )


class StudentApiTests(DirectoryApiTestCase):
    def test_list_returns_students_with_courses(self):
        student = make_student(name="Bilal Hassan", email="bilal@example.com")
        student.courses.add(make_course(title="Django Web Applications"))
        response = self.client.get(reverse("directory:student-list"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["name"], "Bilal Hassan")
        self.assertEqual(
            [course["title"] for course in response.data[0]["courses"]],
            ["Django Web Applications"],
        )

    def test_list_is_empty_when_no_students(self):
        response = self.client.get(reverse("directory:student-list"))
        self.assertEqual(response.data, [])

    def test_list_search_matches_name_and_email(self):
        make_student(name="Bilal Hassan", email="bilal@example.com")
        make_student(name="Chloe Tan", email="chloe@example.com")
        response = self.client.get(reverse("directory:student-list"), {"search": "chloe"})
        self.assertEqual([row["name"] for row in response.data], ["Chloe Tan"])

    def test_list_filters_by_course(self):
        course = make_course()
        make_student(name="Enrolled", email="enrolled@example.com").courses.add(course)
        make_student(name="Outside", email="outside@example.com")
        response = self.client.get(reverse("directory:student-list"), {"course": course.pk})
        self.assertEqual([row["name"] for row in response.data], ["Enrolled"])

    def test_detail_returns_fields_and_courses(self):
        student = make_student()
        student.courses.add(make_course(title="Django Web Applications"))
        response = self.client.get(reverse("directory:student-detail", args=[student.pk]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["email"], "ayesha@example.com")
        self.assertEqual(response.data["courses"][0]["title"], "Django Web Applications")
        self.assertIn("enrolled_at", response.data)

    def test_detail_unknown_student_returns_404(self):
        response = self.client.get(reverse("directory:student-detail", args=[999]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_create_saves_and_returns_record(self):
        response = self.client.post(
            reverse("directory:student-list"),
            {"name": "Chloe Tan", "email": "chloe@example.com"},
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Student.objects.count(), 1)
        self.assertEqual(response.data["name"], "Chloe Tan")

    def test_create_normalises_name_and_email(self):
        self.client.post(
            reverse("directory:student-list"),
            {"name": "  Chloe Tan  ", "email": " Chloe@Example.COM "},
        )
        student = Student.objects.get()
        self.assertEqual(student.name, "Chloe Tan")
        self.assertEqual(student.email, "chloe@example.com")

    def test_create_with_blank_name_is_rejected(self):
        response = self.client.post(
            reverse("directory:student-list"),
            {"name": "   ", "email": "chloe@example.com"},
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("name", response.data)
        self.assertEqual(Student.objects.count(), 0)

    def test_create_with_invalid_email_is_rejected(self):
        response = self.client.post(
            reverse("directory:student-list"), {"name": "Chloe", "email": "not-an-email"}
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)
        self.assertEqual(Student.objects.count(), 0)

    def test_create_with_duplicate_email_is_rejected_case_insensitively(self):
        make_student(email="taken@example.com")
        response = self.client.post(
            reverse("directory:student-list"),
            {"name": "Other Person", "email": "TAKEN@example.com"},
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)
        self.assertEqual(Student.objects.count(), 1)

    def test_create_with_course_ids_enrols_student(self):
        course = make_course()
        response = self.client.post(
            reverse("directory:student-list"),
            {"name": "New Student", "email": "new@example.com", "course_ids": [course.pk]},
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Student.objects.get().courses.first(), course)

    def test_patch_updates_name_and_keeps_email(self):
        student = make_student()
        response = self.client.patch(
            reverse("directory:student-detail", args=[student.pk]),
            {"name": "Ayesha R. Karim"},
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        student.refresh_from_db()
        self.assertEqual(student.name, "Ayesha R. Karim")
        self.assertEqual(student.email, "ayesha@example.com")

    def test_patch_can_replace_enrolments(self):
        student = make_student()
        first, second = make_course("Course A"), make_course("Course B")
        student.courses.add(first)
        self.client.patch(
            reverse("directory:student-detail", args=[student.pk]),
            {"course_ids": [second.pk]},
        )
        self.assertEqual(list(student.courses.all()), [second])

    def test_patch_keeps_own_email_valid(self):
        student = make_student()
        response = self.client.patch(
            reverse("directory:student-detail", args=[student.pk]),
            {"email": "ayesha@example.com"},
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_delete_removes_student(self):
        student = make_student()
        response = self.client.delete(
            reverse("directory:student-detail", args=[student.pk])
        )
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(Student.objects.count(), 0)


class CourseApiTests(DirectoryApiTestCase):
    def test_list_includes_student_count(self):
        course = make_course(title="Django Web Applications")
        course.students.add(make_student(), make_student(name="B", email="b@x.com"))
        response = self.client.get(reverse("directory:course-list"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data[0]["student_count"], 2)

    def test_list_search_matches_title(self):
        make_course(title="Databases & SQL")
        make_course(title="Frontend Foundations")
        response = self.client.get(reverse("directory:course-list"), {"search": "sql"})
        self.assertEqual([row["title"] for row in response.data], ["Databases & SQL"])

    def test_detail_shows_description_and_enrolled_students(self):
        course = make_course(title="Databases & SQL", description="Joins and queries.")
        course.students.add(
            make_student(name="Nadia Chowdhury", email="nadia@example.com")
        )
        response = self.client.get(reverse("directory:course-detail", args=[course.pk]))
        self.assertEqual(response.data["description"], "Joins and queries.")
        self.assertEqual(response.data["students"][0]["name"], "Nadia Chowdhury")

    def test_detail_unknown_course_returns_404(self):
        response = self.client.get(reverse("directory:course-detail", args=[999]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_create_saves_course(self):
        response = self.client.post(
            reverse("directory:course-list"),
            {"title": "Cloud Deployment", "description": "Ship it.", "credits": 3},
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Course.objects.count(), 1)

    def test_create_defaults_credits_to_three(self):
        self.client.post(reverse("directory:course-list"), {"title": "Minimal"})
        self.assertEqual(Course.objects.get().credits, 3)

    def test_create_with_blank_title_is_rejected(self):
        response = self.client.post(reverse("directory:course-list"), {"title": "  "})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("title", response.data)

    def test_create_with_credits_out_of_range_is_rejected(self):
        response = self.client.post(
            reverse("directory:course-list"), {"title": "Too much", "credits": 99}
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("credits", response.data)
        self.assertEqual(Course.objects.count(), 0)

    def test_duplicate_titles_are_allowed(self):
        # Course titles are not unique; only student e-mails are.
        self.client.post(reverse("directory:course-list"), {"title": "Same", "credits": 2})
        self.client.post(reverse("directory:course-list"), {"title": "Same", "credits": 2})
        self.assertEqual(Course.objects.count(), 2)

    def test_patch_updates_credits(self):
        course = make_course(credits=3)
        response = self.client.patch(
            reverse("directory:course-detail", args=[course.pk]), {"credits": 5}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        course.refresh_from_db()
        self.assertEqual(course.credits, 5)

    def test_delete_removes_course(self):
        course = make_course()
        response = self.client.delete(
            reverse("directory:course-detail", args=[course.pk])
        )
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(Course.objects.count(), 0)


class SeedDemoTests(DirectoryApiTestCase):
    def test_seed_creates_expected_records(self):
        call_command("seed_demo", verbosity=0)
        self.assertEqual(Course.objects.count(), 4)
        self.assertEqual(Student.objects.count(), 8)

    def test_seed_is_safe_to_re_run(self):
        call_command("seed_demo", verbosity=0)
        call_command("seed_demo", verbosity=0)
        self.assertEqual(Course.objects.count(), 4)
        self.assertEqual(Student.objects.count(), 8)

    def test_seed_wires_enrolments(self):
        call_command("seed_demo", verbosity=0)
        ayesha = Student.objects.get(email="ayesha.rahman@example.com")
        self.assertEqual(ayesha.courses.count(), 2)

    def test_seed_creates_a_demo_login(self):
        call_command("seed_demo", verbosity=0)
        user = get_user_model().objects.get(username="demo@example.com")
        self.assertTrue(user.check_password("demo12345"))

    def test_seed_does_not_reset_the_demo_password(self):
        call_command("seed_demo", verbosity=0)
        user = get_user_model().objects.get(username="demo@example.com")
        user.set_password("changed-by-the-owner")
        user.save()

        call_command("seed_demo", verbosity=0)
        user.refresh_from_db()
        self.assertTrue(user.check_password("changed-by-the-owner"))


class AuthApiTests(APITestCase):
    """Sign-up, sign-in and token behaviour of /api/auth/."""

    register_url = reverse("directory:auth-register")
    login_url = reverse("directory:auth-login")
    logout_url = reverse("directory:auth-logout")
    me_url = reverse("directory:auth-me")

    def register(self, **overrides):
        payload = {
            "name": "New Teacher",
            "email": "new.teacher@example.com",
            "password": "strong-pass-123",
            "password_confirm": "strong-pass-123",
        }
        payload.update(overrides)
        return self.client.post(self.register_url, payload)

    def test_api_rejects_anonymous_requests(self):
        response = self.client.get(reverse("directory:student-list"))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_api_rejects_anonymous_writes(self):
        response = self.client.post(
            reverse("directory:course-list"), {"title": "Private"}
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(Course.objects.count(), 0)

    def test_register_creates_account_and_returns_token(self):
        response = self.register()
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("token", response.data)
        self.assertEqual(response.data["user"]["email"], "new.teacher@example.com")
        self.assertEqual(response.data["user"]["name"], "New Teacher")
        self.assertNotIn("password", response.data["user"])
        user = get_user_model().objects.get(username="new.teacher@example.com")
        self.assertTrue(user.check_password("strong-pass-123"))

    def test_register_normalises_the_email(self):
        response = self.register(email="  Mixed.Case@Example.COM ")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(
            get_user_model().objects.filter(email="mixed.case@example.com").exists()
        )

    def test_register_rejects_a_taken_email(self):
        self.register()
        response = self.register(name="Someone Else")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)
        self.assertEqual(get_user_model().objects.count(), 1)

    def test_register_rejects_mismatched_passwords(self):
        response = self.register(password_confirm="something-else-123")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password_confirm", response.data)
        self.assertEqual(get_user_model().objects.count(), 0)

    def test_register_rejects_a_weak_password(self):
        response = self.register(password="123", password_confirm="123")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data)
        self.assertEqual(get_user_model().objects.count(), 0)

    def test_register_rejects_an_invalid_email(self):
        response = self.register(email="not-an-email")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)

    def login(self, email="demo@example.com", password="demo-pass-123"):
        return self.client.post(self.login_url, {"email": email, "password": password})

    def test_login_returns_a_token_for_a_valid_password(self):
        get_user_model().objects.create_user(
            username="demo@example.com",
            email="demo@example.com",
            password="demo-pass-123",
        )
        response = self.login()
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["token"])
        self.assertEqual(response.data["user"]["email"], "demo@example.com")

    def test_login_is_case_insensitive(self):
        get_user_model().objects.create_user(
            username="demo@example.com",
            email="demo@example.com",
            password="demo-pass-123",
        )
        self.assertEqual(
            self.login(email="DEMO@Example.com").status_code, status.HTTP_200_OK
        )

    def test_login_accepts_a_username(self):
        get_user_model().objects.create_user(
            username="teacher", email="teacher@example.com", password="demo-pass-123"
        )
        response = self.login(email="teacher")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_login_rejects_a_wrong_password(self):
        get_user_model().objects.create_user(
            username="demo@example.com",
            email="demo@example.com",
            password="demo-pass-123",
        )
        response = self.login(password="wrong-password")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("non_field_errors", response.data)

    def test_login_rejects_an_unknown_account(self):
        response = self.login(email="nobody@example.com")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_token_unlocks_the_directory(self):
        get_user_model().objects.create_user(
            username="demo@example.com",
            email="demo@example.com",
            password="demo-pass-123",
        )
        token = self.login().data["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        response = self.client.get(reverse("directory:student-list"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_me_returns_the_signed_in_user(self):
        user = get_user_model().objects.create_user(
            username="demo@example.com", email="demo@example.com", password="demo-pass-123"
        )
        self.client.force_authenticate(user)
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["username"], "demo@example.com")

    def test_me_requires_authentication(self):
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_logout_invalidates_the_token(self):
        get_user_model().objects.create_user(
            username="demo@example.com",
            email="demo@example.com",
            password="demo-pass-123",
        )
        token = self.login().data["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        self.assertEqual(
            self.client.post(self.logout_url).status_code, status.HTTP_204_NO_CONTENT
        )
        self.assertEqual(
            self.client.get(reverse("directory:student-list")).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
