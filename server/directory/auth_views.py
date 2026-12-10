"""Authentication endpoints for the React client.

Token authentication is used instead of Django sessions so the client can
talk to the API from one origin without CSRF plumbing:

POST /api/auth/register/  create an account, returns ``{token, user}``
POST /api/auth/login/     exchange e-mail/username + password for a token
POST /api/auth/logout/    delete the calling token
GET  /api/auth/me/        the signed-in account

Login and registration are open to everyone (with a per-IP throttle); every
other directory endpoint requires a valid token.
"""

from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .serializers import LoginSerializer, RegisterSerializer, UserSerializer


def token_payload(user):
    """Ensure the user has a token and return ``{token, user}``."""
    token, _created = Token.objects.get_or_create(user=user)
    return {"token": token.key, "user": UserSerializer(user).data}


class ThrottledAuthView(APIView):
    """Auth endpoints are public but rate-limited per client address."""

    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"


class RegisterView(ThrottledAuthView):
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(token_payload(user), status=status.HTTP_201_CREATED)


class LoginView(ThrottledAuthView):
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(token_payload(serializer.validated_data["user"]))


class LogoutView(APIView):
    def post(self, request):
        token = getattr(request, "auth", None)
        if isinstance(token, Token):
            token.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)
