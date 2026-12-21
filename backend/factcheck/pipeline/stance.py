"""Decide whether a passage supports or contradicts the claim (natural language inference)."""

from . import models


def classify(pairs, batch_size=16):
    """For each (premise, hypothesis) return {"entailment", "neutral", "contradiction"} probabilities."""
    import torch

    results = []
    with models.inference_lock, torch.inference_mode():
        tokenizer, model, device, labels = models.nli()
        for i in range(0, len(pairs), batch_size):
            batch = pairs[i : i + batch_size]
            inputs = tokenizer(
                [p for p, _ in batch],
                [h for _, h in batch],
                truncation="only_first",
                max_length=384,
                padding=True,
                return_tensors="pt",
            ).to(device)
            for row in model(**inputs).logits.float().softmax(-1).cpu().tolist():
                results.append({name: row[index] for name, index in labels.items()})
    return results
