from unittest.mock import Mock, patch

from django.test import SimpleTestCase, override_settings

from factcheck.pipeline import checker, entities, evidence, language
from factcheck.pipeline.evidence import Document


def _down():
    raise evidence.requests.ConnectionError


def item(stance, url="https://a.org", strength=0.95, relevance=0.8):
    return {"stance": stance, "url": url, "strength": strength, "relevance": relevance}


class DecideTests(SimpleTestCase):
    def test_no_evidence_is_unverified(self):
        self.assertEqual(checker.decide([]), (checker.UNVERIFIED, 0.0))

    def test_neutral_evidence_is_unverified(self):
        self.assertEqual(checker.decide([item("neutral")])[0], checker.UNVERIFIED)

    def test_clear_support_and_contradiction(self):
        self.assertEqual(checker.decide([item("supports")])[0], checker.TRUE)
        self.assertEqual(checker.decide([item("contradicts")])[0], checker.FALSE)

    def test_split_evidence_is_unverified(self):
        items = [item("supports", "https://a.org"), item("contradicts", "https://b.org")]
        self.assertEqual(checker.decide(items)[0], checker.UNVERIFIED)

    def test_one_page_cannot_outvote_several_sources(self):
        items = [item("supports", "https://a.org")] * 5
        items += [item("contradicts", f"https://{h}.org") for h in "bcd"]
        self.assertEqual(checker.decide(items)[0], checker.FALSE)


class PassageTests(SimpleTestCase):
    def test_windows_overlap(self):
        text = "The first sentence is here. The second sentence is here. The third sentence is here."
        self.assertEqual(len(checker.split_passages(Document("t", "https://a.org", text, "web"))), 2)

    def test_urdu_full_stop_splits(self):
        text = "اسلام آباد پاکستان کا دارالحکومت ہے۔ کراچی پاکستان کا سب سے بڑا شہر ہے۔ لاہور پنجاب کا دارالحکومت ہے۔"
        self.assertEqual(len(checker.split_passages(Document("t", "https://a.org", text, "web"))), 2)

    def test_irrelevant_passages_are_dropped(self):
        doc = Document("t", "https://a.org", "Nothing to do with the claim at all.", "web")
        with patch("factcheck.pipeline.similarity.scores", return_value=[0.1]):
            self.assertEqual(checker.select_passages("claim", [doc]), [])


class RatingTests(SimpleTestCase):
    def test_directions(self):
        cases = {
            "False": "contradicts", "Mostly False": "contradicts", "Not true": "contradicts",
            "True": "supports", "Half True": None, "Missing context": None, "Satire": None,
        }  # fmt: skip
        for rating, expected in cases.items():
            with self.subTest(rating):
                self.assertEqual(checker.rating_direction(rating), expected)

    def test_rating_ignored_when_reviewed_claim_differs(self):
        review = Document("r", "https://f.org", "A different claim", "fact-check", "False")
        for entailment, expected in ((0.2, 0), (0.95, 1)):
            probabilities = [{"entailment": entailment, "neutral": 1 - entailment, "contradiction": 0}]
            with patch("factcheck.pipeline.stance.classify", return_value=probabilities):
                self.assertEqual(len(checker.judge("claim", [review])), expected)


def reading(entailment=0.0, contradiction=0.0):
    return {
        "entailment": entailment,
        "contradiction": contradiction,
        "neutral": 1 - entailment - contradiction,
    }


class DoubleCheckTests(SimpleTestCase):
    def judge(self, first, second, double_check=True):
        """Stance of one passage, and how many passages the second reader saw."""
        document = Document("t", "https://a.org", "Mumbai is the capital of Maharashtra.", "web")
        with (
            override_settings(FACTGUARD={"DOUBLE_CHECK": double_check}),
            patch.object(checker, "select_passages", return_value=[(0.8, document, document.text)]),
            patch.object(checker.stance, "classify", return_value=[first]),
            patch.object(checker.stance, "second_opinion", side_effect=lambda _, p: [second] * len(p)) as reader,
        ):
            (item,) = checker.judge("Mumbai is the capital of India.", [document])
        return item["stance"], sum(len(call.args[1]) for call in reader.call_args_list)

    def test_support_needs_both_readers(self):
        self.assertEqual(self.judge(reading(0.95), reading(0.9)), ("supports", 1))
        self.assertEqual(self.judge(reading(0.95), reading(0.1)), ("neutral", 1))

    def test_contradiction_is_the_average(self):
        self.assertEqual(self.judge(reading(0, 0.5), reading(0, 0.95)), ("contradicts", 1))
        self.assertEqual(self.judge(reading(0, 0.95), reading(0, 0.1)), ("neutral", 1))

    def test_second_reader_is_skipped_when_it_cannot_matter(self):
        self.assertEqual(self.judge(reading(0.3, 0.3), reading(0, 1)), ("neutral", 0))

    def test_one_reader_only(self):
        self.assertEqual(self.judge(reading(0.65), reading(0), double_check=False), ("supports", 0))


class LanguageTests(SimpleTestCase):
    def test_detect(self):
        cases = {
            "en": "The Eiffel Tower is located in Berlin.",
            "ur": "اسلام آباد پاکستان کا دارالحکومت ہے۔",
            "ar": "القاهرة هي عاصمة مصر.",
            "hi": "ताजमहल आगरा में स्थित है।",
            "es": "La capital de Argentina es Buenos Aires y no Santiago.",
        }
        for expected, text in cases.items():
            with self.subTest(expected):
                self.assertEqual(language.detect(text), expected)

    def test_no_letters_does_not_crash(self):
        self.assertEqual(language.detect("12345678"), "en")


class EntityTests(SimpleTestCase):
    def test_word_pieces_are_joined_and_deduplicated(self):
        text = "Islamabad and Islamabad"
        raw = [
            {"entity_group": "LOC", "start": 0, "end": 5},
            {"entity_group": "LOC", "start": 5, "end": 9},
            {"entity_group": "LOC", "start": 14, "end": 23},
        ]
        self.assertEqual(entities.merge(raw, text), [{"text": "Islamabad", "label": "LOC"}])


class EvidenceTests(SimpleTestCase):
    def test_social_media_is_excluded(self):
        self.assertTrue(evidence.is_excluded("m.facebook.com"))
        self.assertTrue(evidence.is_excluded("x.com"))
        self.assertFalse(evidence.is_excluded("netflix.com"))

    @override_settings(FACTGUARD={"WEB_SEARCH": True, "GOOGLE_FACTCHECK_API_KEY": ""})
    def test_failing_source_does_not_stop_the_others(self):
        doc = Document("t", "https://a.org", "text", "web")
        with (
            patch.object(evidence, "wikipedia", side_effect=OSError("down")),
            patch.object(evidence, "web", return_value=[doc]),
            self.assertLogs("factcheck", "WARNING"),
        ):
            self.assertEqual(evidence.collect("claim", [], "en"), ([doc], ["Wikipedia"]))

    @override_settings(FACTGUARD={"WEB_SEARCH": True, "GOOGLE_FACTCHECK_API_KEY": ""})
    def test_unsafe_links_are_dropped(self):
        doc = Document("t", "javascript:alert(1)", "text", "web")
        with patch.object(evidence, "wikipedia", return_value=[]), patch.object(evidence, "web", return_value=[doc]):
            self.assertEqual(evidence.collect("claim", [], "en"), ([], []))

    def test_partial_wikipedia_answer_is_kept_and_reported(self):
        page = Document("t", "https://a.org", "text", "encyclopedia")
        with (
            patch.object(evidence, "_wiki_search", return_value=[("Good", None), ("Bad", None)]),
            patch.object(evidence, "_wiki_page", side_effect=lambda _, title: [page] if title == "Good" else _down()),
            patch.object(evidence, "web", return_value=[]),
            self.assertLogs("factcheck", "WARNING"),
        ):
            self.assertEqual(evidence.collect("claim", [], "en"), ([page], ["Wikipedia"]))

    def test_rate_limited_request_is_retried(self):
        busy = Mock(status_code=429, headers={"Retry-After": "3"})
        fine = Mock(status_code=200, json=lambda: {"ok": True})
        with (
            patch.object(evidence.requests, "get", side_effect=[busy, fine]),
            patch.object(evidence.time, "sleep") as sleep,
        ):
            self.assertEqual(evidence._get("https://example.org", {}), {"ok": True})
        sleep.assert_called_once_with(3)

    def test_no_reachable_source_is_an_error_not_a_verdict(self):
        with (
            patch("factcheck.pipeline.entities.extract", return_value=[]),
            patch.object(evidence, "collect", return_value=([], ["Wikipedia", "Web search"])),
            self.assertRaises(checker.SourcesUnavailable),
        ):
            checker.check("The claim text")
