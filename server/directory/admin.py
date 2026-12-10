"""Admin registration so staff can manage directory records."""

from django.contrib import admin

from .models import Course, Student


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ("title", "credits")
    search_fields = ("title",)


@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = ("name", "email", "enrolled_at")
    search_fields = ("name", "email")
    filter_horizontal = ("courses",)
