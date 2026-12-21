from django.urls import include, path
from rest_framework.routers import SimpleRouter

from .views import AnalyzeView, CheckViewSet, HealthView

router = SimpleRouter()
router.register("history", CheckViewSet, basename="history")

urlpatterns = [
    path("health/", HealthView.as_view()),
    path("analyze/", AnalyzeView.as_view()),
    path("", include(router.urls)),
]
