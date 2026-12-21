"""Multilingual sentence similarity."""

from . import models


def embed(texts):
    with models.inference_lock:
        return models.embedder().encode(texts, normalize_embeddings=True, batch_size=64, show_progress_bar=False)


def scores(query, texts):
    """Cosine similarity of `query` to each text."""
    if not texts:
        return []
    vectors = embed([query, *texts])
    return [float(s) for s in vectors[1:] @ vectors[0]]


def compare(first, second):
    score = scores(first, [second])[0]
    label = "high" if score > 0.7 else "moderate" if score > 0.4 else "low"
    return {"label": label, "score": round(score, 4)}
