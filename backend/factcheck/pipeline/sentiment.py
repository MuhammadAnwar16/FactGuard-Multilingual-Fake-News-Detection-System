"""Tone of the claim. Shown as context only; it never influences the verdict."""

from . import models


def analyse(text):
    with models.inference_lock:
        result = models.sentiment()(text, truncation=True, max_length=512)[0]
    return {"label": result["label"].lower(), "score": round(float(result["score"]), 4)}
