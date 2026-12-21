"""Django settings. Everything environment-specific is read from the environment (see .env.example)."""

import os
import sys
from pathlib import Path

import dj_database_url
from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def env_bool(name, default=False):
    return os.getenv(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}


def env_list(name, default=""):
    return [item.strip() for item in os.getenv(name, default).split(",") if item.strip()]


DEBUG = env_bool("DJANGO_DEBUG", False)
SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", "")
if not SECRET_KEY:
    if not (DEBUG or "test" in sys.argv):
        raise ImproperlyConfigured("Set DJANGO_SECRET_KEY, or DJANGO_DEBUG=true for local development.")
    SECRET_KEY = "insecure-development-only-key-do-not-use-in-production"

ALLOWED_HOSTS = env_list("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1")
CORS_ALLOWED_ORIGINS = env_list("CORS_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
CORS_ALLOW_HEADERS = ["accept", "authorization", "content-type", "x-client-id"]

INSTALLED_APPS = [
    "django.contrib.contenttypes",
    "django.contrib.auth",
    "rest_framework",
    "corsheaders",
    "factcheck",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.common.CommonMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"

DATABASES = {"default": dj_database_url.config(default=f"sqlite:///{BASE_DIR / 'db.sqlite3'}")}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_TZ = True

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["factcheck.auth.FirebaseOrGuestAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser"],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 50,
    "DEFAULT_THROTTLE_RATES": {"analyze": os.getenv("ANALYZE_RATE_LIMIT", "20/min")},
}

FACTGUARD = {
    "NER_MODEL": os.getenv("NER_MODEL", "Davlan/bert-base-multilingual-cased-ner-hrl"),
    "SENTIMENT_MODEL": os.getenv("SENTIMENT_MODEL", "cardiffnlp/twitter-xlm-roberta-base-sentiment-multilingual"),
    # Off by default: a 1.1 GB model whose output is only shown as context.
    "SENTIMENT": env_bool("SENTIMENT_ENABLED", False),
    "EMBEDDING_MODEL": os.getenv("EMBEDDING_MODEL", "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"),
    "NLI_MODEL": os.getenv("NLI_MODEL", "MoritzLaurer/mDeBERTa-v3-base-xnli-multilingual-nli-2mil7"),
    # A small language model with two jobs: double-checking what a passage says, and (with the
    # adapter) converting Roman Urdu to Urdu script.
    "LANGUAGE_MODEL": os.getenv("LANGUAGE_MODEL", "Qwen/Qwen2.5-1.5B-Instruct"),
    "LANGUAGE_MODEL_REVISION": os.getenv("LANGUAGE_MODEL_REVISION", "989aa7980e4cf806f80c7fef2b1adb7bc71aa306"),
    "DOUBLE_CHECK": env_bool("DOUBLE_CHECK_ENABLED", True),
    "ROMAN_URDU": env_bool("ROMAN_URDU_ENABLED", True),
    "ROMAN_URDU_ADAPTER": os.getenv("ROMAN_URDU_ADAPTER", "masoodd/qwen2.5-1.5b-roman-urdu-translit"),
    "ROMAN_URDU_ADAPTER_REVISION": os.getenv("ROMAN_URDU_ADAPTER_REVISION", "72be153513abf17d08ff23ffd26cc3dcf446d730"),
    "WEB_SEARCH": env_bool("WEB_SEARCH_ENABLED", True),
    "GOOGLE_FACTCHECK_API_KEY": os.getenv("GOOGLE_FACTCHECK_API_KEY", ""),
    "FIREBASE_PROJECT_ID": os.getenv("FIREBASE_PROJECT_ID", ""),
    "USER_AGENT": os.getenv(
        "FACTGUARD_USER_AGENT",
        "FactGuard/1.0 (open-source fact-checking project)",
    ),
    "MAX_CLAIM_CHARS": 1000,
}

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "loggers": {"factcheck": {"handlers": ["console"], "level": os.getenv("LOG_LEVEL", "INFO")}},
}
