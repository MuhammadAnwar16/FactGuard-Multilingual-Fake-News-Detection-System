"""Find documents that may confirm or refute a claim.

Sources: Wikipedia in the claim's language and in English, web search results, and (with an API
key) published fact-checks. Every source is optional: one that fails is logged and skipped.
"""

import logging
import re
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from functools import lru_cache
from urllib.parse import urlsplit

import requests
from django.conf import settings

logger = logging.getLogger(__name__)

TIMEOUT = 15
MAX_RETRY_WAIT = 8
MAX_WIKIPEDIA_PAGES = 8
MAX_DOCUMENT_CHARS = 30_000
# User-generated pages repeat claims without checking them, so they are never used as evidence.
EXCLUDED = (
    "facebook.com", "instagram.com", "tiktok.com", "x.com", "twitter.com", "reddit.com", "quora.com",
    "pinterest.com", "youtube.com", "brainly.com", "brainly.in", "answers.com", "chegg.com", "scribd.com",
)  # fmt: skip


class Incomplete(Exception):
    """A source answered only some of the requests. Carries the documents that did arrive."""

    def __init__(self, documents):
        super().__init__("source answered only partly")
        self.documents = documents


@dataclass(frozen=True)
class Document:
    title: str
    url: str
    text: str
    kind: str  # "encyclopedia", "web" or "fact-check"
    rating: str = ""  # publisher's verdict; fact-checks only

    @property
    def source(self):
        return urlsplit(self.url).netloc.removeprefix("www.")


# Wikimedia asks clients to keep requests nearly serial and answers bursts with HTTP 429.
_wikimedia_slots = threading.BoundedSemaphore(2)
_RETRY_STATUS = {429, 502, 503, 504}


def _get(url, params, attempts=3):
    for attempt in range(attempts):
        response = requests.get(
            url, params=params, timeout=TIMEOUT, headers={"User-Agent": settings.FACTGUARD["USER_AGENT"]}
        )
        if response.status_code not in _RETRY_STATUS or attempt == attempts - 1:
            break
        wait = response.headers.get("Retry-After", "")
        time.sleep(min(int(wait) if wait.isdigit() else 2**attempt, MAX_RETRY_WAIT))
    response.raise_for_status()
    return response.json()


@lru_cache(maxsize=512)
def _wiki(lang, **params):
    with _wikimedia_slots:
        data = _get(
            f"https://{lang}.wikipedia.org/w/api.php",
            {"action": "query", "format": "json", "formatversion": 2, "redirects": 1, **params},
        )
    return data.get("query", {}).get("pages", [])


def _wiki_search(lang, query, limit):
    """Return [(title, English title or None)] in rank order."""
    pages = _wiki(lang, generator="search", gsrsearch=query, gsrlimit=limit, prop="langlinks", lllang="en", lllimit=50)
    pages = sorted(pages, key=lambda p: p.get("index", 0))
    return [(p["title"], next((x["title"] for x in p.get("langlinks", [])), None)) for p in pages]


def _wiki_page(lang, title):
    pages = _wiki(lang, titles=title, prop="extracts|info", explaintext=1, inprop="url")
    if not pages or not pages[0].get("extract"):
        return []
    page = pages[0]
    return [Document(page["title"], page["fullurl"], page["extract"][:MAX_DOCUMENT_CHARS], "encyclopedia")]


def keywords(claim, limit=8):
    """Longest words first: a cheap, language-independent stand-in for stop-word removal."""
    words = dict.fromkeys(re.findall(r"[^\W_][\w'’\u0900-\u097f]*", claim))
    chosen = set(sorted((w for w in words if len(w) > 2 or w.isdigit()), key=len, reverse=True)[:limit])
    return [w for w in words if w in chosen]


def wikipedia(claim, entities, lang):
    names = [e["text"] for e in entities[:3]]
    # The whole sentence finds the most specific pages. Names add the pages about its subject.
    queries = [claim.rstrip(" .!?؟۔।"), *names[:2]]
    pages, errors = {}, []

    def attempt(function, *args):
        try:
            return function(*args)
        except requests.RequestException as error:
            errors.append(error)
            return []

    with ThreadPoolExecutor(2) as pool:
        found = list(pool.map(lambda q: attempt(_wiki_search, lang, q, 3), dict.fromkeys(queries)))
        if not found[0]:  # every word had to match; try any of the main ones
            found[0] = attempt(_wiki_search, lang, " OR ".join(keywords(claim)), 3)
        # Interleave, so the best hit of every query comes before any second hit.
        for rank in range(3):
            for hits in found:
                if rank < len(hits):
                    title, english = hits[rank]
                    pages[(lang, title)] = None
                    if lang != "en" and english:
                        pages[("en", english)] = None
        docs = [
            d
            for batch in pool.map(lambda key: attempt(_wiki_page, *key), list(pages)[:MAX_WIKIPEDIA_PAGES])
            for d in batch
        ]
    if errors:
        raise Incomplete(docs)
    return docs


def web(claim):
    from ddgs import DDGS

    # An empty answer raises too. It nearly always means that the engines refused the request.
    results = DDGS(timeout=TIMEOUT).text(claim, max_results=10)
    docs = [Document(r["title"], r["href"], r["body"], "web") for r in results if r.get("body")]
    return [d for d in docs if not is_excluded(d.source) and "wikipedia.org" not in d.source]


def is_excluded(host):
    return any(host == domain or host.endswith("." + domain) for domain in EXCLUDED)


def fact_checks(claim, lang):
    data = _get(
        "https://factchecktools.googleapis.com/v1alpha1/claims:search",
        {"query": claim, "languageCode": lang, "pageSize": 5, "key": settings.FACTGUARD["GOOGLE_FACTCHECK_API_KEY"]},
    )
    return [
        Document(r.get("title") or item["text"], r["url"], item["text"], "fact-check", r["textualRating"])
        for item in data.get("claims", [])
        for r in item.get("claimReview", [])[:1]
        if item.get("text") and r.get("url") and r.get("textualRating")
    ]


def collect(claim, entities, lang):
    """Return (documents, names of the sources that failed or answered only partly)."""
    jobs = [("Wikipedia", wikipedia, claim, entities, lang)]
    if settings.FACTGUARD["WEB_SEARCH"]:
        jobs.append(("Web search", web, claim))
    if settings.FACTGUARD["GOOGLE_FACTCHECK_API_KEY"]:
        jobs.append(("Google Fact Check", fact_checks, claim, lang))
    documents, failed = {}, []
    with ThreadPoolExecutor(len(jobs)) as pool:
        running = [(name, pool.submit(function, *args)) for name, function, *args in jobs]
        for name, future in running:
            try:
                found = future.result()
            except Exception as error:  # one source being down must not sink the whole check
                # The message can contain the request URL, and with it the API key: log only the type.
                logger.warning("%s failed: %s", name, type(error).__name__)
                failed.append(name)
                found = getattr(error, "documents", [])
            documents.update({d.url: d for d in found if d.url.startswith(("http://", "https://"))})
    return list(documents.values()), failed
