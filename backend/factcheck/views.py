import logging

from django.conf import settings
from rest_framework import mixins, status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import Check
from .pipeline import checker, roman_urdu
from .serializers import AnalyzeRequestSerializer, CheckSerializer

logger = logging.getLogger(__name__)


class HealthView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"status": "ok", "sign_in": bool(settings.FACTGUARD["FIREBASE_PROJECT_ID"])})


class IpScopedRateThrottle(ScopedRateThrottle):
    """Throttle by address: a guest can mint new client ids, so ids cannot be the limit."""

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


class AnalyzeView(APIView):
    throttle_classes = [IpScopedRateThrottle]
    throttle_scope = "analyze"

    def post(self, request):
        body = AnalyzeRequestSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        try:
            result = checker.check(body.validated_data["text"], body.validated_data.get("compare_to", ""))
        except roman_urdu.Unreadable:
            return Response(
                {"detail": "This looks like Roman Urdu that could not be read reliably. Write it in Urdu script."},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )
        except checker.SourcesUnavailable:
            return Response(
                {"detail": "None of the sources could be reached, so the claim was not checked. Try again shortly."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except Exception:
            logger.exception("Fact-check failed")
            return Response(
                {"detail": "The fact-check could not be completed."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        saved = Check.objects.create(
            owner=request.user.owner,
            claim=result["claim"],
            language=result["language"],
            verdict=result["verdict"],
            confidence=result["confidence"],
            result=result,
        )
        return Response(CheckSerializer(saved).data, status=status.HTTP_201_CREATED)


class CheckViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet):
    """The caller's own checks. Other people's are indistinguishable from missing ones."""

    serializer_class = CheckSerializer

    def get_queryset(self):
        return Check.objects.filter(owner=self.request.user.owner)
