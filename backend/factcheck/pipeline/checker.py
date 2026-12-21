"""The fact-checking pipeline: claim -> entities -> evidence -> stance -> verdict."""

import re
import time

from django.conf import settings

from . import entities as ner
from . import evidence, language, roman_urdu, sentiment, similarity, stance

TRUE, FALSE, UNVERIFIED = "TRUE", "FALSE", "UNVERIFIED"

MAX_PASSAGES = 14
MAX_PASSAGES_PER_DOCUMENT = 3
# Compared with other values on the "dev" split of data/claims.csv. Never tune them on "test".
MIN_RELEVANCE = 0.45
MIN_STANCE = 0.7
MIN_STANCE_ONE_READER = 0.6  # when the second reader is switched off
MIN_CONFIDENCE = 0.6

_SENTENCE_END = re.compile(r"(?<=[.!?؟۔।])\s+|\n+")
_RATING_FALSE = re.compile(r"\b(false|fake|incorrect|misleading|pants on fire|hoax|fabricated|altered|wrong)\b", re.I)
_RATING_TRUE = re.compile(r"\b(true|correct|accurate)\b", re.I)
_RATING_MIXED = re.compile(r"\b(half|partly|partially|mixture|mixed|not true|missing context)\b", re.I)


class SourcesUnavailable(Exception):
    """No source answered, so "not verified" would be misleading."""


def split_passages(document):
    """Overlapping two-sentence windows, so a fact and its subject usually stay together."""
    sentences = [s.strip() for s in _SENTENCE_END.split(document.text) if len(s.strip()) > 20]
    if len(sentences) < 2:
        return sentences or ([document.text.strip()] if document.text.strip() else [])
    return [" ".join(pair)[:700] for pair in zip(sentences, sentences[1:], strict=False)]


def select_passages(claim, documents):
    """The passages closest in meaning to the claim, across languages."""
    candidates = [(d, p) for d in documents if d.kind != "fact-check" for p in split_passages(d)]
    relevance = similarity.scores(claim, [f"{d.title}. {p}" for d, p in candidates])
    ranked = sorted(zip(relevance, candidates, strict=True), key=lambda x: -x[0])
    chosen, used = [], {}
    for score, (document, passage) in ranked:
        if score < MIN_RELEVANCE or len(chosen) == MAX_PASSAGES:
            break
        seen = used.setdefault(document.url, [])
        # Neighbouring windows share a sentence; keep only the better one.
        if len(seen) < MAX_PASSAGES_PER_DOCUMENT and not any(_overlap(passage, s) for s in seen):
            seen.append(passage)
            chosen.append((score, document, passage))
    return chosen


def _overlap(a, b):
    first, second = set(_SENTENCE_END.split(a)), set(_SENTENCE_END.split(b))
    return bool(first & second)


def rating_direction(rating):
    """Map a publisher's free-text rating to "supports", "contradicts" or None."""
    if _RATING_MIXED.search(rating) and not re.search(r"\bnot true\b", rating, re.I):
        return None
    if _RATING_FALSE.search(rating) or re.search(r"\bnot true\b", rating, re.I):
        return "contradicts"
    return "supports" if _RATING_TRUE.search(rating) else None


def judge(claim, documents):
    """Turn documents into evidence items, each with a stance towards the claim."""
    passages = select_passages(claim, documents)
    reviews = [d for d in documents if d.kind == "fact-check"]
    probabilities = stance.classify(
        [(f"{d.title}. {p}", claim) for _, d, p in passages] + [(d.text, claim) for d in reviews]
    )
    items = []
    first = probabilities[: len(passages)]
    minimum = MIN_STANCE_ONE_READER
    if settings.FACTGUARD["DOUBLE_CHECK"]:
        minimum = MIN_STANCE
        first = double_check(claim, passages, first)
    for (relevance, document, passage), p in zip(passages, first, strict=True):
        label, strength = "neutral", p["neutral"]
        if p["entailment"] >= minimum:
            label, strength = "supports", p["entailment"]
        elif p["contradiction"] >= minimum:
            label, strength = "contradicts", p["contradiction"]
        items.append(_item(document, passage, label, strength, relevance))
    for document, p in zip(reviews, probabilities[len(passages) :], strict=True):
        # The rating only applies if the reviewed claim says the same thing as ours.
        direction = rating_direction(document.rating)
        if direction and p["entailment"] >= 0.7:
            text = f"Claim reviewed: {document.text} Rating: {document.rating}"
            items.append(_item(document, text, direction, p["entailment"], 1.0))
    return items


def double_check(claim, passages, first):
    """Combine the first reader's probabilities with a second opinion.

    Support needs both readers, because wrongly confirming a false claim is the worst mistake.
    Contradiction is their average. The second reader is slow, so it only sees the passages where
    it could make a difference.
    """
    open_cases = [
        i for i, p in enumerate(first) if p["entailment"] >= MIN_STANCE or p["contradiction"] >= 2 * MIN_STANCE - 1
    ]
    second = stance.second_opinion(claim, [(passages[i][1].title, passages[i][2]) for i in open_cases])
    combined = [{"entailment": 0.0, "contradiction": 0.0, "neutral": p["neutral"]} for p in first]
    for i, other in zip(open_cases, second, strict=True):
        support = min(first[i]["entailment"], other["entailment"])
        against = (first[i]["contradiction"] + other["contradiction"]) / 2
        combined[i] = {"entailment": support, "contradiction": against, "neutral": 1 - max(support, against)}
    return combined


def _item(document, passage, label, strength, relevance):
    return {
        "title": document.title,
        "url": document.url,
        "source": document.source,
        "kind": document.kind,
        "passage": passage,
        "stance": label,
        "strength": round(strength, 4),
        "relevance": round(relevance, 4),
    }


def decide(items):
    """Weigh the evidence. Returns (verdict, confidence between 0 and 1).

    Each side is worth its three strongest sources, one passage per source, so a single long page
    cannot outvote several independent ones.
    """
    weight = {}
    for side in ("supports", "contradicts"):
        best = {}
        for e in items:
            if e["stance"] == side:
                best[e["url"]] = max(best.get(e["url"], 0), e["strength"] * e["relevance"])
        weight[side] = sum(sorted(best.values(), reverse=True)[:3])
    total = weight["supports"] + weight["contradicts"]
    if not total:
        return UNVERIFIED, 0.0
    winner = max(weight, key=weight.get)
    agreement = weight[winner] / total
    coverage = min(1.0, weight[winner] / 0.6)  # one strong, relevant source is about 0.6
    confidence = round(agreement * coverage, 4)
    if confidence < MIN_CONFIDENCE:
        return UNVERIFIED, confidence
    return (TRUE if winner == "supports" else FALSE), confidence


def explain(verdict, items):
    count = {side: len({e["url"] for e in items if e["stance"] == side}) for side in ("supports", "contradicts")}
    if not items:
        return "No passage closely related to this claim was found, so it could not be checked."
    found = f"Sources that support the claim: {count['supports']}. Sources that contradict it: {count['contradicts']}."
    if verdict == UNVERIFIED:
        return f"{found} That is not enough agreement to call it true or false."
    return found


def read(text):
    """Return (claim, language code), with Roman Urdu converted to Urdu script."""
    claim = " ".join(text.split())
    if not roman_urdu.is_roman_urdu(claim):
        return claim, language.detect(claim)
    if not settings.FACTGUARD["ROMAN_URDU"]:
        raise roman_urdu.Unreadable("switched off")
    return roman_urdu.to_urdu(claim), "ur"


def check(text, compare_to=""):
    started = time.monotonic()
    claim, lang = read(text)
    original = " ".join(text.split())
    found = ner.extract(claim)
    documents, failed = evidence.collect(claim, found, lang)
    if failed and not documents:
        raise SourcesUnavailable(failed)
    items = judge(claim, documents)
    verdict, confidence = decide(items)
    order = {"supports": 0, "contradicts": 0, "neutral": 1}
    items.sort(key=lambda e: (order[e["stance"]], -e["strength"] * e["relevance"]))
    return {
        "claim": claim,
        "original": original if original != claim else None,
        "language": lang,
        "verdict": verdict,
        "confidence": confidence,
        "explanation": explain(verdict, items),
        "evidence": items,
        "entities": found,
        "sentiment": sentiment.analyse(claim) if settings.FACTGUARD["SENTIMENT"] else None,
        "similarity": similarity.compare(claim, read(compare_to)[0]) if compare_to.strip() else None,
        "documents_searched": len(documents),
        "failed_sources": failed,
        "seconds": round(time.monotonic() - started, 1),
    }
