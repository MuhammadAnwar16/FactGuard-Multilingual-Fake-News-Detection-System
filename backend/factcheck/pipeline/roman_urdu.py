"""Roman Urdu: recognise it and convert it to Urdu script, which the other models understand.

The conversion is done by a small language model and can be wrong, so callers must show the
converted text to the user.
"""

import re
import unicodedata

from . import models

MAX_WORDS = 40  # the model was built for single sentences
INSTRUCTION = "Convert the Roman Urdu text into Urdu script. Return only the Urdu text, with no explanation."

# Common words with their usual spellings. "Strong" ones are not ordinary words in other languages
# written in Latin script; the others only count next to a strong one.
_STRONG = set(
    "hai hain hy hein nahi nahin nhi thay thi tha gaya gayi gaye kya kyun kyon aur wala wali walay "
    "raha rahi rahay karta karti kartay kiya hota hoti hotay hua hui huay hue paida jata jati "
    "sakta sakti saktay unhon unhone isne usne jeeta jeeti banaya".split()
)
_WEAK = set("ka ki ke kay ko ne se say mein main mai par per aik ek ye yeh wo woh ho sab sabse liye bhi".split())


class Unreadable(Exception):
    """The text could not be converted reliably."""


def is_roman_urdu(text):
    words = re.findall(r"[a-z]+", text.lower())
    strong = sum(w in _STRONG for w in words)
    return strong >= 1 and strong + sum(w in _WEAK for w in words) >= 2


def _numbers(text):
    """Every number in the text, with Urdu and Arabic digits read as 0-9."""
    plain = "".join(str(unicodedata.digit(c)) if c.isdigit() else c for c in text)
    return sorted(re.findall(r"\d+", plain))


def to_urdu(text):
    if len(text.split()) > MAX_WORDS:
        raise Unreadable("too long")
    urdu = " ".join(re.sub(r"<think>.*?</think>", "", _generate(text), flags=re.S).split())
    letters = [c for c in urdu if c.isalpha()]
    arabic = sum("\u0600" <= c <= "\u06ff" for c in letters)
    if not letters or arabic / len(letters) < 0.8:
        raise Unreadable("not Urdu script")
    if not 0.5 <= len(urdu.split()) / len(text.split()) <= 2:
        raise Unreadable("words were lost or added")
    if _numbers(urdu) != _numbers(text):
        raise Unreadable("a number changed")
    return urdu


def _generate(text):
    import torch

    with models.inference_lock, torch.inference_mode():
        tokenizer, model, device = models.roman_urdu()
        messages = [{"role": "system", "content": INSTRUCTION}, {"role": "user", "content": text}]
        prompt = tokenizer.apply_chat_template(
            messages, add_generation_prompt=True, enable_thinking=False, return_dict=True, return_tensors="pt"
        ).to(device)
        output = model.generate(**prompt, max_new_tokens=200, do_sample=False)
        return tokenizer.decode(output[0, prompt["input_ids"].shape[1] :], skip_special_tokens=True)
