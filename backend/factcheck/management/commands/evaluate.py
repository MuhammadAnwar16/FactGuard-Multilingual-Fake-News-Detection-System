"""Measure FactGuard and write the numbers the website displays.

claims: the whole pipeline on data/claims.csv, against live sources
roman:  the same, on data/claims_roman_urdu.csv
nli:    the stance model alone on the XNLI test set
"""

import csv
import json
import statistics
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from dataclasses import asdict
from datetime import UTC, datetime
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from factcheck.pipeline import checker, evidence, roman_urdu, stance
from factcheck.pipeline import entities as ner

DATA = Path(__file__).resolve().parents[2] / "data"
REPORT = DATA / "evaluation.json"
CACHE = DATA / "cache"
FILES = {"claims": "claims.csv", "roman": "claims_roman_urdu.csv"}
NLI_LANGUAGES = ("en", "ur", "ar", "hi", "es", "fr")
NLI_LABELS = ("entailment", "neutral", "contradiction")
LABELS = (checker.TRUE, checker.FALSE, checker.UNVERIFIED)


def summarise(rows):
    """rows: [(gold, predicted)]"""
    out = {"n": len(rows), "accuracy": round(sum(g == p for g, p in rows) / len(rows), 4)}
    decided = [(g, p) for g, p in rows if p != checker.UNVERIFIED]
    out["decided"] = len(decided)
    out["accuracy_when_decided"] = round(sum(g == p for g, p in decided) / len(decided), 4) if decided else None
    return out


def macro_f1(rows, labels):
    scores = []
    for label in labels:
        hit = sum(g == p == label for g, p in rows)
        wrong = sum((g == label) != (p == label) for g, p in rows)
        scores.append(2 * hit / (2 * hit + wrong) if hit or wrong else 0.0)
    return round(statistics.mean(scores), 4)


class Command(BaseCommand):
    help = __doc__

    def add_arguments(self, parser):
        parser.add_argument("suite", choices=["claims", "roman", "nli"])
        parser.add_argument("--split", default="test", choices=["dev", "test", "holdout"])
        parser.add_argument("--limit", type=int, default=300, help="XNLI examples per language")
        parser.add_argument("--part", help="measure one part only, such as 1/4, to share the work between machines")
        parser.add_argument("--merge", nargs="+", metavar="FILE", help="write the report from the parts' judged files")
        parser.add_argument("--no-write", action="store_true", help="print only; keep the report as it is")

    def handle(self, *args, **options):
        if options["suite"] == "nli":
            result = self.nli(options["limit"])
        elif options["merge"]:
            judged = {j["claim"]: j for path in options["merge"] for j in json.loads(Path(path).read_text())}
            result = self.report([judged[r["claim"]] for r in self.rows(options["suite"], options["split"])])
        else:
            result = self.claims(options["suite"], options["split"], options["part"])
        if options["part"] or options["no_write"] or options["split"] == "dev":
            return
        report = json.loads(REPORT.read_text()) if REPORT.exists() else {}
        report[options["suite"]] = {"date": datetime.now(UTC).date().isoformat(), **result}
        REPORT.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
        self.stdout.write(self.style.SUCCESS(f"Wrote {REPORT}"))

    @staticmethod
    def rows(suite, split):
        with open(DATA / FILES[suite], encoding="utf-8") as f:
            return [r for r in csv.DictReader(f) if r["split"] == split]

    def claims(self, suite, split, part=None):
        rows, name = self.rows(suite, split), f"{suite}-{split}"
        if part:
            number, parts = map(int, part.split("/"))
            rows, name = rows[number - 1 :: parts], f"{name}-{number}of{parts}"
        read = [self.read(r["claim"]) for r in rows]
        documents = self.gather(read, name)
        judged = []
        for row, (claim, _), docs in zip(rows, read, documents, strict=True):
            items = checker.judge(claim, docs) if claim else []
            verdict, confidence = checker.decide(items)
            judged.append(
                {
                    **row,
                    "read_as": claim,
                    "predicted": verdict,
                    "confidence": confidence,
                    "web_results": any(d.kind == "web" for d in docs),
                    "evidence": items,
                }
            )
            mark = "ok  " if verdict == row["label"] else "MISS"
            counts = Counter(e["stance"] for e in items)
            self.stdout.write(
                f"{mark} {row['language']} {row['label']:10} -> {verdict:10} {confidence:.2f} "
                f"+{counts['supports']} -{counts['contradicts']} ={counts['neutral']}  {row['claim']}"
                + (f"  [read as: {claim}]" if claim != row["claim"] else "")
            )
        # The evidence behind each verdict, for working out why a claim was missed.
        readers = "" if settings.FACTGUARD["DOUBLE_CHECK"] else "-one-reader"
        (CACHE / f"judged-{name}{readers}.json").write_text(json.dumps(judged, ensure_ascii=False, indent=1))
        return self.report(judged)

    def report(self, details):
        pairs = [(d["label"], d["predicted"]) for d in details]
        result = {
            **summarise(pairs),
            "macro_f1": macro_f1(pairs, LABELS),
            "claims_without_web_results": sum(not d["web_results"] for d in details),
            "by_language": {
                lang: summarise([(d["label"], d["predicted"]) for d in details if d["language"] == lang])
                for lang in dict.fromkeys(d["language"] for d in details)
            },
            "confusion": {g: {p: pairs.count((g, p)) for p in LABELS} for g in LABELS},
            "claims": [{k: d[k] for k in ("language", "claim", "label", "predicted", "confidence")} for d in details],
        }
        self.stdout.write(json.dumps({k: v for k, v in result.items() if k != "claims"}, indent=2))
        return result

    @staticmethod
    def read(text):
        """(claim, language), or (None, None) if the app would refuse to check it. That scores as a miss."""
        try:
            return checker.read(text)
        except roman_urdu.Unreadable:
            return None, None

    def gather(self, read, name):
        """Search for every claim. Answers are kept on disk, so an interrupted run can be resumed."""
        CACHE.mkdir(exist_ok=True)
        path = CACHE / f"documents-{name}.json"
        known = json.loads(path.read_text()) if path.exists() else {}
        languages = {claim: lang for claim, lang in read if claim}
        todo = [claim for claim in languages if claim not in known]
        found = {claim: ner.extract(claim) for claim in todo}

        def search(claim):
            return claim, *evidence.collect(claim, found[claim], languages[claim])

        incomplete = []
        evidence.MAX_RETRY_WAIT = 90
        with ThreadPoolExecutor(1) as pool:
            for claim, docs, failed in pool.map(search, todo):
                # Search engines often refuse shared servers. That is reported, not retried.
                if set(failed) - {"Web search"}:
                    incomplete.append(claim)
                else:
                    known[claim] = [asdict(d) for d in docs]
                    path.write_text(json.dumps(known, ensure_ascii=False))
        if incomplete:
            raise CommandError(f"Sources failed for {len(incomplete)} claim(s). Run the command again to retry them.")
        return [[evidence.Document(**d) for d in known.get(claim, [])] for claim, _ in read]

    def nli(self, limit):
        import pandas as pd
        from huggingface_hub import hf_hub_download

        by_language = {}
        for lang in NLI_LANGUAGES:
            path = hf_hub_download("facebook/xnli", f"{lang}/test-00000-of-00001.parquet", repo_type="dataset")
            sample = pd.read_parquet(path)
            sample = sample.sample(min(limit, len(sample)), random_state=0)
            predicted = [
                max(p, key=p.get)
                for p in stance.classify(list(zip(sample.premise, sample.hypothesis, strict=True)), 32)
            ]
            gold = [NLI_LABELS[i] for i in sample.label]
            pairs = list(zip(gold, predicted, strict=True))
            by_language[lang] = {
                "n": len(pairs),
                "accuracy": round(sum(g == p for g, p in pairs) / len(pairs), 4),
                "macro_f1": macro_f1(pairs, NLI_LABELS),
            }
            self.stdout.write(f"{lang}: {by_language[lang]}")
        return {
            "model": settings.FACTGUARD["NLI_MODEL"],
            "dataset": "XNLI test",
            "accuracy": round(statistics.mean(r["accuracy"] for r in by_language.values()), 4),
            "by_language": by_language,
        }
