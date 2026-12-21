from django.conf import settings
from django.core.management.base import BaseCommand

from factcheck.pipeline import models


class Command(BaseCommand):
    help = "Download the AI models now, so that the first check does not have to wait for them."

    def handle(self, *args, **options):
        loaders = [("NER_MODEL", models.ner), ("EMBEDDING_MODEL", models.embedder), ("NLI_MODEL", models.nli)]
        if settings.FACTGUARD["ROMAN_URDU"] or settings.FACTGUARD["DOUBLE_CHECK"]:
            loaders.append(("LANGUAGE_MODEL", models.language_model))
        if settings.FACTGUARD["SENTIMENT"]:
            loaders.append(("SENTIMENT_MODEL", models.sentiment))
        for name, load in loaders:
            self.stdout.write(f"{settings.FACTGUARD[name]} ...")
            load()
        self.stdout.write(self.style.SUCCESS("All models are ready."))
