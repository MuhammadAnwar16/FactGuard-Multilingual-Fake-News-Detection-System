"""Identify the caller by a Firebase ID token or, for guests, an unguessable browser id."""

import hashlib
import uuid

from django.conf import settings
from google.auth.exceptions import GoogleAuthError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from rest_framework import authentication, exceptions


class Caller:
    is_authenticated = True

    def __init__(self, owner):
        self.owner = owner
        self.pk = owner  # used by DRF throttling


class FirebaseOrGuestAuthentication(authentication.BaseAuthentication):
    def authenticate_header(self, request):
        return "Bearer"

    def authenticate(self, request):
        header = request.headers.get("Authorization", "")
        if header:
            return self._firebase(header), None
        client_id = request.headers.get("X-Client-Id", "")
        if not client_id:
            return None
        try:
            parsed = uuid.UUID(client_id)
        except ValueError:
            raise exceptions.AuthenticationFailed("X-Client-Id must be a UUID.") from None
        digest = hashlib.sha256(str(parsed).encode()).hexdigest()
        return Caller(f"guest:{digest}"), None

    def _firebase(self, header):
        project = settings.FACTGUARD["FIREBASE_PROJECT_ID"]
        scheme, _, token = header.partition(" ")
        if scheme.lower() != "bearer" or not token:
            raise exceptions.AuthenticationFailed("Expected 'Authorization: Bearer <token>'.")
        if not project:
            raise exceptions.AuthenticationFailed("Sign-in is not configured on this server.")
        try:
            claims = id_token.verify_firebase_token(token, google_requests.Request(), audience=project)
        except (ValueError, GoogleAuthError):
            raise exceptions.AuthenticationFailed("Invalid or expired sign-in token.") from None
        if not claims or claims.get("iss") != f"https://securetoken.google.com/{project}" or not claims.get("sub"):
            raise exceptions.AuthenticationFailed("Invalid sign-in token.")
        return Caller(f"user:{claims['sub']}")
