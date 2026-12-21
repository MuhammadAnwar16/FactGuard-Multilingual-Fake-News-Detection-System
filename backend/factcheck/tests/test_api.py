import uuid
from unittest.mock import patch

from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APITestCase

from factcheck.models import Check
from factcheck.pipeline.roman_urdu import Unreadable

RESULT = {"claim": "The claim text", "language": "en", "verdict": "FALSE", "confidence": 0.9, "evidence": []}
FIREBASE = {"FIREBASE_PROJECT_ID": "demo"}


class ApiTests(APITestCase):
    def setUp(self):
        cache.clear()  # throttle counters
        self.alice = {"X-Client-Id": str(uuid.uuid4())}
        self.bob = {"X-Client-Id": str(uuid.uuid4())}

    def analyze(self, headers, text="The claim text"):
        with patch("factcheck.views.checker.check", return_value=RESULT) as check:
            return self.client.post("/api/analyze/", {"text": text}, format="json", headers=headers), check

    def test_health_is_public(self):
        self.assertEqual(self.client.get("/api/health/").status_code, 200)

    def test_analyze_saves_and_returns_the_check(self):
        response, _ = self.analyze(self.alice)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["verdict"], "FALSE")
        self.assertEqual(Check.objects.count(), 1)

    def test_caller_must_identify_themselves(self):
        response, check = self.analyze({})
        self.assertEqual(response.status_code, 401)
        check.assert_not_called()

    def test_bad_input_is_rejected(self):
        for text in ("", "short", "x" * 1001):
            with self.subTest(len(text)):
                response, check = self.analyze(self.alice, text)
                self.assertEqual(response.status_code, 400)
                check.assert_not_called()

    def test_pipeline_error_does_not_leak_details(self):
        with (
            patch("factcheck.views.checker.check", side_effect=RuntimeError("secret path")),
            self.assertLogs("factcheck", "ERROR"),
        ):
            response = self.client.post("/api/analyze/", {"text": "The claim text"}, format="json", headers=self.alice)
        self.assertEqual(response.status_code, 500)
        self.assertNotIn("secret", str(response.data))

    def test_unreadable_roman_urdu_is_explained(self):
        with patch("factcheck.views.checker.check", side_effect=Unreadable):
            response = self.client.post("/api/analyze/", {"text": "Taj Mahal hai"}, format="json", headers=self.alice)
        self.assertEqual(response.status_code, 422)
        self.assertIn("Urdu script", response.data["detail"])
        self.assertEqual(Check.objects.count(), 0)

    def test_history_is_private_to_its_owner(self):
        pk = self.analyze(self.alice)[0].data["id"]
        self.assertEqual(self.client.get("/api/history/", headers=self.alice).data["count"], 1)
        self.assertEqual(self.client.get("/api/history/", headers=self.bob).data["count"], 0)
        self.assertEqual(self.client.get(f"/api/history/{pk}/", headers=self.bob).status_code, 404)
        self.assertEqual(self.client.delete(f"/api/history/{pk}/", headers=self.bob).status_code, 404)
        self.assertEqual(self.client.delete(f"/api/history/{pk}/", headers=self.alice).status_code, 204)

    def test_client_id_is_not_stored_in_the_clear(self):
        self.analyze(self.alice)
        self.assertNotIn(self.alice["X-Client-Id"], Check.objects.get().owner)

    def test_rate_limit_cannot_be_reset_with_a_new_client_id(self):
        codes = [self.analyze({"X-Client-Id": str(uuid.uuid4())})[0].status_code for _ in range(21)]
        self.assertEqual(codes[-2:], [201, 429])

    def test_token_refused_when_sign_in_is_off(self):
        with override_settings(FACTGUARD={"FIREBASE_PROJECT_ID": ""}):
            response = self.client.get("/api/history/", headers={"Authorization": "Bearer x"})
        self.assertEqual(response.status_code, 401)

    @override_settings(FACTGUARD=FIREBASE)
    def test_firebase_token(self):
        good = {"sub": "u1", "iss": "https://securetoken.google.com/demo"}
        headers = {"Authorization": "Bearer token"}
        with patch("factcheck.auth.id_token.verify_firebase_token", return_value=good):
            self.assertEqual(self.client.get("/api/history/", headers=headers).status_code, 200)
        with patch("factcheck.auth.id_token.verify_firebase_token", return_value={**good, "iss": "https://evil"}):
            self.assertEqual(self.client.get("/api/history/", headers=headers).status_code, 401)
        with patch("factcheck.auth.id_token.verify_firebase_token", side_effect=ValueError("expired")):
            self.assertEqual(self.client.get("/api/history/", headers=headers).status_code, 401)
