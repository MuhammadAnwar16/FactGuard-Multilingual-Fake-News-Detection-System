"""Claim language detection, tuned for short text."""

import re

from langdetect import DetectorFactory, LangDetectException, detect_langs

DetectorFactory.seed = 0  # langdetect is otherwise non-deterministic

_URDU = re.compile("[ٹڈڑےںۓ]")  # letters used in Urdu but not in Arabic or Persian
_ARABIC = re.compile("[\u0600-\u06ff]")
_DEVANAGARI = re.compile("[\u0900-\u097f]")


def detect(text):
    if _URDU.search(text):
        return "ur"
    try:
        best = detect_langs(text)[0]
    except LangDetectException:
        return "en"
    if _ARABIC.search(text):
        return best.lang if best.lang in {"ar", "fa", "ur"} else "ar"
    if _DEVANAGARI.search(text):
        return best.lang if best.lang in {"hi", "mr", "ne"} else "hi"
    # Short Latin-script sentences are often mistaken for a neighbouring language.
    return best.lang.split("-")[0] if best.prob >= 0.8 else "en"
