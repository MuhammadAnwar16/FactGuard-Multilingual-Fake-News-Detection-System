from django.db import models


class Check(models.Model):
    """One fact-check request and its full result."""

    # "user:<firebase uid>" or "guest:<sha256 of the browser's client id>"
    owner = models.CharField(max_length=160, db_index=True)
    claim = models.TextField()
    language = models.CharField(max_length=8, blank=True)
    verdict = models.CharField(max_length=16)
    confidence = models.FloatField()
    result = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return f"{self.verdict}: {self.claim[:60]}"
