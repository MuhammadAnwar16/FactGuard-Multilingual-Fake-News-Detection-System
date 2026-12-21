"""Measure FactGuard and write the numbers the website displays.

claims: the whole pipeline on data/claims.csv, against live sources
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

from factcheck.pipeline import checker, evidence, language, stance
from factcheck.pipeline import entities as ner

DATA = Path(__file__).resolve().parents[2] / "data"
REPORT = DATA / "evaluation.json"
CACHE = DATA / "cache"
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
        parser.add_argument("suite", choices=["claims", "nli"])
        parser.add_argument("--split", default="test", choices=["dev", "test"])
        parser.add_argument("--limit", type=int, default=300, help="XNLI examples per language")
        parser.add_argument("--no-write", action="store_true", help="print only; keep the report as it is")

    def handle(self, *args, **options):
        result = self.claims(options["split"]) if options["suite"] == "claims" else self.nli(options["limit"])
        if options["no_write"] or options["split"] == "dev":
            return
        report = json.loads(REPORT.read_text()) if REPORT.exists() else {}
        report[options["suite"]] = {"date": datetime.now(UTC).date().isoformat(), **result}
        REPORT.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
        self.stdout.write(self.style.SUCCESS(f"Wrote {REPORT}"))

    def claims(self, split):
        with open(DATA / "claims.csv", encoding="utf-8") as f:
            rows = [r for r in csv.DictReader(f) if r["split"] == split]
        documents = self.gather(rows, split)
        no_web = 0
        details, judged = [], []
        for row, docs in zip(rows, documents, strict=True):
            no_web += not any(d.kind == "web" for d in docs)
            items = checker.judge(row["claim"], docs)
            verdict, confidence = checker.decide(items)
            details.append({**row, "predicted": verdict, "confidence": confidence})
            judged.append({**row, "predicted": verdict, "confidence": confidence, "evidence": items})
            mark = "ok  " if verdict == row["label"] else "MISS"
            counts = Counter(e["stance"] for e in items)
            self.stdout.write(
                f"{mark} {row['language']} {row['label']:10} -> {verdict:10} {confidence:.2f} "
                f"+{counts['supports']} -{counts['contradicts']} ={counts['neutral']}  {row['claim']}"
            )
        # The evidence behind each verdict, for working out why a claim was missed.
        (CACHE / f"judged-{split}.json").write_text(json.dumps(judged, ensure_ascii=False, indent=1))
        pairs = [(d["label"], d["predicted"]) for d in details]
        result = {
            **summarise(pairs),
            "macro_f1": macro_f1(pairs, LABELS),
            "claims_without_web_results": no_web,
            "by_language": {
                lang: summarise([(d["label"], d["predicted"]) for d in details if d["language"] == lang])
                for lang in dict.fromkeys(d["language"] for d in details)
            },
            "confusion": {g: {p: pairs.count((g, p)) for p in LABELS} for g in LABELS},
            "claims": [{k: d[k] for k in ("language", "claim", "label", "predicted", "confidence")} for d in details],
        }
        self.stdout.write(json.dumps({k: v for k, v in result.items() if k != "claims"}, indent=2))
        return result

    def gather(self, rows, split):
        """Search for every claim. Answers are kept on disk, so an interrupted run can be resumed."""
        CACHE.mkdir(exist_ok=True)
        path = CACHE / f"documents-{split}.json"
        known = json.loads(path.read_text()) if path.exists() else {}
        todo = [r["claim"] for r in rows if r["claim"] not in known]
        found = {claim: ner.extract(claim) for claim in todo}

        def search(claim):
            return claim, *evidence.collect(claim, found[claim], language.detect(claim))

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
        return [[evidence.Document(**d) for d in known[r["claim"]]] for r in rows]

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
