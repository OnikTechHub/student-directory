"""JSON API views for the student/course directory.

The server no longer renders HTML: every route here is a DRF viewset that
serves and accepts JSON. The React client in ``client/`` is the only
consumer.

Endpoints
---------
GET    /api/students/            list (``?search=`` matches name or e-mail,
                                 ``?course=<id>`` filters by enrolment)
POST   /api/students/            create
GET    /api/students/<id>/       retrieve
PUT    /api/students/<id>/       replace
PATCH  /api/students/<id>/       partial update
DELETE /api/students/<id>/       delete

GET/POST/PUT/PATCH/DELETE on /api/courses/ mirror the same shape.
"""

from django.db.models import Count, Q
from rest_framework import viewsets

from .models import Course, Student
from .serializers import CourseSerializer, StudentSerializer


class StudentViewSet(viewsets.ModelViewSet):
    """CRUD for students, courses prefetched to avoid N+1 queries."""

    serializer_class = StudentSerializer

    def get_queryset(self):
        queryset = Student.objects.prefetch_related("courses").order_by("name")

        search = self.request.query_params.get("search", "").strip()
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) | Q(email__icontains=search)
            )

        course = self.request.query_params.get("course", "").strip()
        if course.isdigit():
            queryset = queryset.filter(courses__id=int(course))

        return queryset


class CourseViewSet(viewsets.ModelViewSet):
    """CRUD for courses, annotated with the enrolled student count."""

    serializer_class = CourseSerializer

    def get_queryset(self):
        queryset = (
            Course.objects.annotate(student_count=Count("students"))
            .prefetch_related("students")
            .order_by("title")
        )

        search = self.request.query_params.get("search", "").strip()
        if search:
            queryset = queryset.filter(title__icontains=search)

        return queryset
