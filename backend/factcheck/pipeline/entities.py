"""Named entity recognition. The entities drive evidence search."""

from . import models


def merge(raw, text):
    """Join word pieces that the tokenizer split, using character offsets, and drop duplicates."""
    spans = []
    for item in sorted(raw, key=lambda r: r["start"]):
        label, start, end = item["entity_group"], item["start"], item["end"]
        if spans and spans[-1][0] == label and start <= spans[-1][2]:
            spans[-1][2] = max(end, spans[-1][2])
        else:
            spans.append([label, start, end])
    found = {}
    for label, start, end in spans:
        word = text[start:end].strip()
        if len(word) > 1:
            found.setdefault((word.casefold(), label), {"text": word, "label": label})
    return list(found.values())


def extract(text):
    with models.inference_lock:
        raw = models.ner()(text)
    return merge(raw, text)
