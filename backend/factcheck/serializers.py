from django.conf import settings
from rest_framework import serializers

from .models import Check


class AnalyzeRequestSerializer(serializers.Serializer):
    text = serializers.CharField(max_length=settings.FACTGUARD["MAX_CLAIM_CHARS"], min_length=8)
    compare_to = serializers.CharField(max_length=5000, required=False, allow_blank=True)


class CheckSerializer(serializers.ModelSerializer):
    class Meta:
        model = Check
        fields = ["id", "claim", "language", "verdict", "confidence", "result", "created_at"]
        read_only_fields = fields
