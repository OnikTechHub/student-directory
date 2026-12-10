"""Database models for the student/course directory.

The Student <-> Course link is a many-to-many relationship so a
student can enrol in several courses and a course can hold several
students.
"""

from django.db import models


class Course(models.Model):
    """A course that students can enrol in."""

    title = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    credits = models.PositiveIntegerField(default=3)

    class Meta:
        ordering = ["title"]

    def __str__(self):
        return self.title


class Student(models.Model):
    """A learner recorded in the directory."""

    name = models.CharField(max_length=120)
    email = models.EmailField(unique=True)
    enrolled_at = models.DateField(auto_now_add=True)
    courses = models.ManyToManyField(
        Course,
        blank=True,
        related_name="students",
    )

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name
