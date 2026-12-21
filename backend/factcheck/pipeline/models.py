"""Lazy, shared model loading. Nothing is downloaded or loaded until it is first needed."""

import threading
from contextlib import nullcontext
from functools import lru_cache

from django.conf import settings

_load_lock = threading.RLock()
# PyTorch inference is serialised: on a small machine parallel requests would only fight for memory.
inference_lock = threading.RLock()


def _device():
    import torch

    if torch.cuda.is_available():
        return "cuda"
    if torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def _once(load):
    cached = lru_cache(maxsize=1)(load)

    def get():
        with _load_lock:
            return cached()

    return get


@_once
def ner():
    from transformers import pipeline

    return pipeline("ner", model=settings.FACTGUARD["NER_MODEL"], aggregation_strategy="simple", device=_device())


@_once
def sentiment():
    from transformers import pipeline

    return pipeline("text-classification", model=settings.FACTGUARD["SENTIMENT_MODEL"], device=_device())


@_once
def embedder():
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(settings.FACTGUARD["EMBEDDING_MODEL"], device=_device())


@_once
def nli():
    """Return (tokenizer, model, device, {"entailment": i, "neutral": j, "contradiction": k})."""
    from transformers import AutoModelForSequenceClassification, AutoTokenizer

    name = settings.FACTGUARD["NLI_MODEL"]
    device = _device()
    tokenizer = AutoTokenizer.from_pretrained(name)
    model = AutoModelForSequenceClassification.from_pretrained(name).to(device).eval()
    labels = {label.lower(): int(i) for i, label in model.config.id2label.items()}
    return tokenizer, model, device, labels


@_once
def language_model():
    """Return (tokenizer, model, device). The Roman Urdu adapter is on top if that feature is enabled."""
    from transformers import AutoModelForCausalLM, AutoTokenizer

    config = settings.FACTGUARD
    name, revision = config["LANGUAGE_MODEL"], config["LANGUAGE_MODEL_REVISION"]
    device = _device()
    tokenizer = AutoTokenizer.from_pretrained(name, revision=revision)
    model = AutoModelForCausalLM.from_pretrained(name, revision=revision, torch_dtype="auto")
    if config["ROMAN_URDU"]:
        from peft import PeftModel

        model = PeftModel.from_pretrained(
            model, config["ROMAN_URDU_ADAPTER"], revision=config["ROMAN_URDU_ADAPTER_REVISION"]
        )
    return tokenizer, model.to(device).eval(), device


def without_adapter(model):
    """Context manager: the language model as published, without the Roman Urdu adapter."""
    return model.disable_adapter() if hasattr(model, "disable_adapter") else nullcontext()
