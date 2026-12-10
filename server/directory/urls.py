"""API routes for the directory app.

Mounted under ``/api/`` by the project URLconf, so the client talks to
``/api/students/``, ``/api/courses/`` and ``/api/auth/...``.
"""

from django.urls import path
from rest_framework.routers import DefaultRouter

from . import auth_views, views

app_name = "directory"

router = DefaultRouter()
router.register("students", views.StudentViewSet, basename="student")
router.register("courses", views.CourseViewSet, basename="course")

urlpatterns = [
    path("auth/register/", auth_views.RegisterView.as_view(), name="auth-register"),
    path("auth/login/", auth_views.LoginView.as_view(), name="auth-login"),
    path("auth/logout/", auth_views.LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", auth_views.MeView.as_view(), name="auth-me"),
] + router.urls
