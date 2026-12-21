import csv

from django.core.management.base import BaseCommand

from factcheck.models import Check


class Command(BaseCommand):
    help = "Export every stored check to a CSV file."

    def add_arguments(self, parser):
        parser.add_argument("--output", default="history.csv")

    def handle(self, *args, **options):
        with open(options["output"], "w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(["id", "created_at", "language", "verdict", "confidence", "claim", "sources"])
            count = 0
            for c in Check.objects.iterator():
                sources = " ".join(e["url"] for e in c.result.get("evidence", []))
                writer.writerow([c.id, c.created_at.isoformat(), c.language, c.verdict, c.confidence, c.claim, sources])
                count += 1
        self.stdout.write(self.style.SUCCESS(f"Exported {count} checks to {options['output']}"))
