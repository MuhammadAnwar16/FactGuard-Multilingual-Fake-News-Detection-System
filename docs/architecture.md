# Architecture (v2)

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as API (Django)
    participant S as Wikipedia, web, fact-checks
    participant M as Local models
    B->>A: POST /api/analyze/
    A->>M: Find names in the claim
    A->>S: Search with the names and key words
    S-->>A: Documents
    A->>M: Rank passages by meaning
    A->>M: Does each passage support or contradict?
    A->>A: Weigh the evidence, save the check
    A-->>B: Verdict and passages
```

## The pipeline

Everything is in [`backend/factcheck/pipeline/`](../backend/factcheck/pipeline).

| File | Job |
|---|---|
| `roman_urdu.py` | Recognises Roman Urdu and converts it to Urdu script |
| `language.py` | Detects the claim's language |
| `entities.py` | Finds people, places and organisations |
| `evidence.py` | Searches the sources |
| `similarity.py` | Measures closeness in meaning across languages |
| `stance.py` | Classifies a passage as supporting, contradicting or neutral |
| `checker.py` | Runs the steps and decides the verdict |
| `models.py` | Loads each model once, when first needed |
| `sentiment.py` | Optional tone of the claim. Never affects the verdict |

## How the verdict is decided

1. Passages with a similarity below 0.45 are dropped. At most 14 remain, and at most 3 from one document.
2. A passage counts as supporting or contradicting if the model gives that label a probability of 0.6 or more.
3. A source's weight is its best passage's probability times its similarity.
4. Each side adds up its three heaviest sources, so one long page cannot outvote several independent ones.
5. The score is the winning side's share of the total weight, reduced when the winning side has a weight below 0.6.
6. A score of 0.6 or more gives `TRUE` or `FALSE`. Anything lower is `UNVERIFIED`.

The score measures how one-sided the evidence is. It is not a probability that the verdict is right, so the website shows it in words. The thresholds were compared with other values on the 21 `dev` claims only.

## Design choices

- **Roman Urdu is never converted silently.** The result shows the converted text with a link to correct it. The check is refused if a number changed, words were lost, or the output is not Urdu script.
- **A failed source is never hidden.** The result names it. If no source answers, the API returns an error, because "not verified" would be misleading.
- **Social media is not evidence.** It repeats claims without checking them.
- **Web pages are not fetched.** Only the search engine's extract is used, so a result cannot make the server open arbitrary addresses.
- **Wikipedia requests are limited to two at a time** and wait when asked to, because it rejects bursts.
- **One model runs at a time.** Parallel requests would compete for memory on a small machine.

## Identity and privacy

A guest's browser creates a random UUID and sends it as `X-Client-Id`. The server stores only its SHA-256 hash. Signed-in users send a Firebase ID token, which the server verifies. Every history query is filtered by owner, and another person's check looks the same as one that does not exist. Requests are limited per IP address. Behind a reverse proxy, configure Django REST Framework's `NUM_PROXIES`.
