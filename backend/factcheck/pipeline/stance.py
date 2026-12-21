"""Decide whether a passage supports or contradicts the claim.

The first reader is a natural language inference model. It is fast, but it tends to say that a passage
supports a claim when both are only about the same things. The second reader is a small language model
that is asked to compare the details.
"""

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


QUESTION = """Passage from "{title}":
{passage}

Claim: {claim}

Compare the claim with the passage only. Check every name, place, date and role.
A: the passage clearly states what the claim says
B: the passage shows that the claim is wrong
C: the passage does not settle it
Answer with one letter."""
ANSWERS = {"entailment": "A", "contradiction": "B", "neutral": "C"}


def second_opinion(claim, passages):
    """For each (title, passage) return the same probabilities as `classify`, from the language model."""
    if not passages:
        return []
    import torch

    results = []
    with models.inference_lock, torch.inference_mode():
        tokenizer, model, device = models.language_model()
        letters = [tokenizer.encode(letter, add_special_tokens=False)[0] for letter in ANSWERS.values()]
        with models.without_adapter(model):
            for title, passage in passages:
                question = QUESTION.format(title=title, passage=passage, claim=claim)
                inputs = tokenizer.apply_chat_template(
                    [{"role": "user", "content": question}],
                    add_generation_prompt=True,
                    return_dict=True,
                    return_tensors="pt",
                ).to(device)
                logits = model(**inputs, logits_to_keep=1).logits[0, -1, letters]
                results.append(dict(zip(ANSWERS, logits.float().softmax(-1).cpu().tolist(), strict=True)))
    return results
