"""Serializers for the student/course directory API.

Validation lives here now that the server no longer renders forms:
``ModelSerializer`` gives us field validation (required, e-mail format,
unique e-mail, numeric credits) and the ``validate_*`` hooks add the
normalisation the old ``ModelForms`` performed (trimmed names/titles,
lower-cased e-mails, credits capped at 60).
"""

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Q
from rest_framework import serializers

from .models import Course, Student

User = get_user_model()


class CourseSummarySerializer(serializers.ModelSerializer):
    """Compact course payload embedded in student responses."""

    class Meta:
        model = Course
        fields = ["id", "title", "credits"]


class StudentSummarySerializer(serializers.ModelSerializer):
    """Compact student payload embedded in course responses."""

    class Meta:
        model = Student
        fields = ["id", "name", "email"]


class StudentSerializer(serializers.ModelSerializer):
    """Full student record, including the courses they are enrolled in.

    Writes accept ``course_ids`` (a list of primary keys) so the client can
    replace the enrolment set in a single request.
    """

    courses = CourseSummarySerializer(many=True, read_only=True)
    course_ids = serializers.PrimaryKeyRelatedField(
        source="courses",
        many=True,
        queryset=Course.objects.all(),
        required=False,
        write_only=True,
    )

    class Meta:
        model = Student
        fields = ["id", "name", "email", "enrolled_at", "courses", "course_ids"]
        read_only_fields = ["id", "enrolled_at"]

    def to_internal_value(self, data):
        # Normalise before the field validators run so the unique-e-mail
        # check sees the same value that will be stored.
        data = data.copy()
        for field in ("name", "email"):
            value = data.get(field)
            if isinstance(value, str):
                data[field] = value.strip().lower() if field == "email" else value.strip()
        return super().to_internal_value(data)


class CourseSerializer(serializers.ModelSerializer):
    """Full course record, including enrolled students and their count."""

    students = StudentSummarySerializer(many=True, read_only=True)
    student_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Course
        fields = ["id", "title", "description", "credits", "student_count", "students"]
        read_only_fields = ["id", "student_count", "students"]

    def validate_title(self, value):
        title = value.strip()
        if not title:
            raise serializers.ValidationError("Title cannot be blank.")
        return title

    def validate_credits(self, value):
        if not 1 <= value <= 60:
            raise serializers.ValidationError("Credits must be between 1 and 60.")
        return value


# ---------------------------------------------------------------------------
# Authentication
# ---------------------------------------------------------------------------


def find_user(identifier: str):
    """Look an account up by username or e-mail, case-insensitively."""

    return (
        User.objects.filter(
            Q(username__iexact=identifier) | Q(email__iexact=identifier)
        )
        .order_by("id")
        .first()
    )


class UserSerializer(serializers.ModelSerializer):
    """The signed-in account, as sent to the React client."""

    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "username", "email", "name", "is_staff", "date_joined"]
        read_only_fields = fields

    def get_name(self, user):
        return user.get_full_name() or user.get_username()


class RegisterSerializer(serializers.Serializer):
    """Public sign-up: an e-mail address is both the login and the username."""

    name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    password_confirm = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_email(self, value):
        email = value.strip().lower()
        if find_user(email):
            raise serializers.ValidationError(
                "An account with this e-mail already exists."
            )
        return email

    def validate(self, attrs):
        password = attrs["password"]
        if password != attrs["password_confirm"]:
            raise serializers.ValidationError(
                {"password_confirm": "The two passwords do not match."}
            )

        candidate = User(
            username=attrs["email"],
            email=attrs["email"],
            first_name=attrs.get("name", "").strip(),
        )
        try:
            validate_password(password, user=candidate)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"password": list(error.messages)})

        attrs["name"] = candidate.first_name
        return attrs

    def create(self, validated_data):
        return User.objects.create_user(
            username=validated_data["email"],
            email=validated_data["email"],
            password=validated_data["password"],
            first_name=validated_data.get("name", ""),
        )


class LoginSerializer(serializers.Serializer):
    """Sign in with either an e-mail address or a username."""

    email = serializers.CharField(trim_whitespace=True)
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        user = find_user(attrs["email"])
        if user is None or not user.check_password(attrs["password"]):
            raise serializers.ValidationError(
                {"non_field_errors": ["Incorrect e-mail or password."]}
            )
        if not user.is_active:
            raise serializers.ValidationError(
                {"non_field_errors": ["This account has been disabled."]}
            )

        attrs["user"] = user
        return attrs
