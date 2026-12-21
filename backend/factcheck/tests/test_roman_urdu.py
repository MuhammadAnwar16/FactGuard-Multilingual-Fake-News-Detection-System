import csv
from pathlib import Path
from unittest.mock import patch

from django.test import SimpleTestCase, override_settings

from factcheck.pipeline import checker, roman_urdu

DATA = Path(__file__).resolve().parents[1] / "data"


def claims(name):
    with open(DATA / name, encoding="utf-8") as f:
        return [row["claim"] for row in csv.DictReader(f)]


class DetectionTests(SimpleTestCase):
    def test_roman_urdu_is_recognised(self):
        for text in [*claims("claims_roman_urdu.csv"), "ye khabar jhoot hy", "Imran Khan cricketer nahi thay"]:
            with self.subTest(text):
                self.assertTrue(roman_urdu.is_roman_urdu(text))

    def test_other_languages_are_left_alone(self):
        others = ["Das ist mein Haus und mein Auto.", "Il ne se rend pas en ville.", "Shanghai is the main port."]
        for text in [*claims("claims.csv"), *others]:
            with self.subTest(text):
                self.assertFalse(roman_urdu.is_roman_urdu(text))


class ConversionTests(SimpleTestCase):
    def convert(self, text, output):
        with patch.object(roman_urdu, "_generate", return_value=output):
            return roman_urdu.to_urdu(text)

    def test_thinking_block_is_removed(self):
        output = "<think>\n\n</think>\n\nتاج محل پاکستان میں ہے"
        self.assertEqual(self.convert("Taj Mahal Pakistan mein hai", output), "تاج محل پاکستان میں ہے")

    def test_urdu_digits_match_latin_digits(self):
        self.convert("Pakistan 1947 mein azad hua", "پاکستان ۱۹۴۷ میں آزاد ہوا")

    def test_unreliable_output_is_refused(self):
        cases = {
            "number changed": ("Pakistan 1947 mein azad hua", "پاکستان 1974 میں آزاد ہوا"),
            "echoed": ("Taj Mahal Pakistan mein hai", "Taj Mahal Pakistan mein hai"),
            "words lost": ("Taj Mahal Pakistan mein hai", "تاج محل"),
            "empty": ("Taj Mahal Pakistan mein hai", ""),
        }
        for name, (text, output) in cases.items():
            with self.subTest(name), self.assertRaises(roman_urdu.Unreadable):
                self.convert(text, output)

    def test_long_text_is_refused_before_loading_the_model(self):
        with patch.object(roman_urdu, "_generate") as generate, self.assertRaises(roman_urdu.Unreadable):
            roman_urdu.to_urdu("hai " * 41)
        generate.assert_not_called()

    def test_read_converts_only_roman_urdu(self):
        with patch.object(roman_urdu, "_generate", return_value="تاج محل پاکستان میں ہے"):
            self.assertEqual(checker.read("Taj Mahal Pakistan mein hai"), ("تاج محل پاکستان میں ہے", "ur"))
            self.assertEqual(checker.read("Paris is in France today."), ("Paris is in France today.", "en"))

    @override_settings(FACTGUARD={"ROMAN_URDU": False})
    def test_switched_off(self):
        with self.assertRaises(roman_urdu.Unreadable):
            checker.read("Taj Mahal Pakistan mein hai")
