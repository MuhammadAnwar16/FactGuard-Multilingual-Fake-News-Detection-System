# FactGuard

[![CI](https://github.com/MuhammadAnwar16/FactGuard-Multilingual-Fake-News-Detection-System/actions/workflows/ci.yml/badge.svg)](https://github.com/MuhammadAnwar16/FactGuard-Multilingual-Fake-News-Detection-System/actions/workflows/ci.yml)

**Check a claim against its sources, in the language it was written in.**

FactGuard searches Wikipedia and the web for a claim, then shows the passages that support it next to the ones that contradict it, with a verdict you can trace back to its sources. It works with Urdu, Roman Urdu, English, Arabic, Hindi and other languages, runs on a laptop and needs no paid API.

![A result page: the Urdu claim that the Taj Mahal is in Pakistan, marked as contradicted, with the source passages highlighted](docs/images/v2-result.png)

*The interface, shown with sample data.*

[Two versions](#two-versions) · [How it works](#how-it-works) · [What you need](#what-you-need-to-run-it) · [Run it](#run-it) · [API](#api) · [Accuracy](#tests-and-accuracy) · [Limits](#limits)

## Two versions

This repository holds both the current FactGuard and the university project it grew out of.

| | **v2: current** | **v1: final year project** |
|---|---|---|
| Where | [`backend/`](backend) and [`frontend/`](frontend) | [`legacy/`](legacy) |
| What it does | Finds evidence for and against a claim and derives the verdict from it | Sends the claim to a private AI server and shows its answer |
| Who decides the verdict | Open code in this repository, using public models | The private server, whose code is not included |
| Evidence shown | Each passage, its source, and whether it supports or contradicts | A written explanation and a list of links |
| Can it fact-check today | Yes by design, but the full run with real models is still to be tested | No, its AI server is offline |
| Sign-in | Optional | Required |
| History | Private to each user | Shared by everyone |
| Database | SQLite, or PostgreSQL | PostgreSQL |
| Automated tests | Yes | No |
| Status | Beta, developed here | Archived, see its [README](legacy/README.md) |

**Use v2** to check claims or build on the project. **Look at v1** to see where it started. [CHANGELOG.md](CHANGELOG.md) lists what changed.

## How it works

```mermaid
flowchart LR
    A[Claim] --> B[Find names<br/>multilingual BERT]
    B --> C[Search<br/>Wikipedia, web,<br/>published fact-checks]
    C --> D[Rank passages<br/>multilingual MiniLM]
    D --> E[Compare with claim<br/>mDeBERTa NLI]
    E --> F[Supported,<br/>contradicted or<br/>not verified]
```

1. **Read it.** Roman Urdu ("Taj Mahal Pakistan mein hai") is converted to Urdu script, and the page shows how it was read so you can correct it.
2. **Find names.** A named entity model picks out people, places and organisations.
3. **Search.** The names and the claim are looked up in Wikipedia, in the claim's language and in English, and on the web. Social media is excluded. Published fact-checks are added if you supply a free Google key.
4. **Rank.** Documents are cut into two-sentence passages. The ones closest in meaning to the claim are kept, whatever language they are in.
5. **Compare.** A natural language inference model decides whether each passage supports the claim, contradicts it, or neither.
6. **Weigh.** Each side is scored by its three strongest sources. When neither side clearly wins, the answer is "not verified".

More detail, including how the score is calculated, is in [docs/architecture.md](docs/architecture.md).

## What you need to run it

The AI models are **not in this repository**. They download from Hugging Face once, on your machine, and are cached in `~/.cache/huggingface`.

| Requirement | Details |
|---|---|
| Python | 3.12 |
| Node.js | 20.19 or newer |
| Disk | About 8 GB: 5 GB of models, the rest Python and Node packages |
| Memory | 8 GB or more suggested. Roman Urdu needs about 3 GB of it. A GPU is optional |
| Internet | Needed for setup and for every check, because evidence is searched live |
| Accounts and API keys | None |

| Model | Job | Download |
|---|---|---|
| [mDeBERTa-v3-base-xnli-multilingual-nli-2mil7](https://huggingface.co/MoritzLaurer/mDeBERTa-v3-base-xnli-multilingual-nli-2mil7) | Compares passages with the claim | 0.6 GB |
| [paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) | Finds relevant passages | 0.5 GB |
| [bert-base-multilingual-cased-ner-hrl](https://huggingface.co/Davlan/bert-base-multilingual-cased-ner-hrl) | Finds names | 0.7 GB |
| [Qwen2.5-1.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct) with the [Roman Urdu adapter](https://huggingface.co/masoodd/qwen2.5-1.5b-roman-urdu-translit) by Masood Ahmed | Converts Roman Urdu. Optional, on by default | 3.2 GB |
| [twitter-xlm-roberta-base-sentiment-multilingual](https://huggingface.co/cardiffnlp/twitter-xlm-roberta-base-sentiment-multilingual) | Tone of the claim. Optional, off by default | 1.1 GB |

These are existing public models, used as published. FactGuard does not train its own.

## Run it

```bash
git clone https://github.com/MuhammadAnwar16/FactGuard-Multilingual-Fake-News-Detection-System.git factguard
cd factguard

# 1. Install
python3.12 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt
npm --prefix frontend install
cp backend/.env.example backend/.env

# 2. Download the models (5 GB, once)
backend/.venv/bin/python backend/manage.py download_models

# 3. Start the API and the website
./dev.sh
```

Then open http://localhost:5173. If you skip step 2, the models download during the first check. On Windows, run the commands inside `dev.sh` by hand in two terminals.

### Optional settings

Backend settings go in `backend/.env`. Frontend settings go in `frontend/.env.local`; copy `frontend/.env.example` to start.

| Setting | What it adds |
|---|---|
| `GOOGLE_FACTCHECK_API_KEY` | Published fact-checks as evidence |
| `FIREBASE_PROJECT_ID` and `VITE_FIREBASE_*` | Accounts. Without them everyone is a guest with a private, per-browser history |
| `DATABASE_URL` | PostgreSQL instead of SQLite |
| `ROMAN_URDU_ENABLED` | On by default. Set to `false` to skip its 3.2 GB model |
| `SENTIMENT_ENABLED` | The tone of the claim, shown as context (another 1.1 GB model) |

## API

Guests send any UUID as `X-Client-Id`. Signed-in users send a Firebase ID token as `Authorization: Bearer <token>`.

```bash
curl -X POST http://localhost:8000/api/analyze/ \
  -H "Content-Type: application/json" \
  -H "X-Client-Id: 5f0c7f0e-5c1b-4f0e-9d53-0c7d5e6a1b2c" \
  -d '{"text": "The Eiffel Tower is located in Berlin."}'
```

| Endpoint | |
|---|---|
| `POST /api/analyze/` | Check a claim. Optional `compare_to` measures similarity to a second text |
| `GET /api/history/` | Your past checks, 50 per page |
| `GET`, `DELETE /api/history/<id>/` | One of your checks |
| `GET /api/health/` | Is the server up |

## Tests and accuracy

```bash
cd backend
.venv/bin/python manage.py test                # logic and API, no models needed
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/python manage.py evaluate claims     # whole pipeline, live sources
.venv/bin/python manage.py evaluate roman      # the same, for Roman Urdu
.venv/bin/python manage.py evaluate nli        # comparison model on XNLI

cd ../frontend
npm test && npm run lint
```

**On 54 test claims, FactGuard gave the right answer for 39 (72%).** When it said "supported" or "contradicted", it was right for 36 of 47 (77%). Measured on 21 December 2026 with live sources.

| Correct answer | Said supported | Said contradicted | Said not verified |
|---|---|---|---|
| Supported (25) | **24** | 1 | 0 |
| Contradicted (25) | 9 | **12** | 4 |
| Not verifiable (4) | 0 | 1 | **3** |

**Its main weakness is false claims: 9 of 25 came back as "supported".** Examples are "the Sun goes around the Earth" in Urdu and "the Earth is flat" in French. Read the sources before trusting a "supported" result.

| Language | Whole claims | Comparison model alone (XNLI, 300 each) |
|---|---|---|
| English | 14 of 19 | 87% |
| Urdu | 8 of 11 | 72% |
| Arabic | 5 of 6 | 75% |
| Hindi | 3 of 6 | 75% |
| Spanish | 5 of 6 | 80% |
| French | 4 of 6 | 80% |

**Roman Urdu was tested separately: 12 of 16 claims right.** All four misses were false claims reported as supported. Four of the 16 conversions changed a name or key word, such as "physics" or "Malala", so check how your text was read.

This is a small test of mostly well-known facts and rumours, so the figures are rough, especially for a single language. Web search returned nothing for 20 of the 54 claims, which then relied on Wikipedia alone. Results also change as sources change.

[`claims.csv`](backend/factcheck/data/claims.csv) holds 75 labelled claims: 21 `dev` rows, used for tuning, and these 54 `test` rows, run once after the settings were fixed. Every answer is in [`evaluation.json`](backend/factcheck/data/evaluation.json), and the Method page on the website shows the same results.

You can also run it on GitHub without downloading anything: open the Actions tab, choose **Evaluate**, and start it.

## Limits

- It often accepts false claims as supported: 9 of 25 in the test above.
- It reports what sources say. If they are wrong or silent, so is FactGuard.
- An article that quotes a rumour to debunk it can be misread as supporting it.
- Breaking news, sarcasm, exact figures and claims with several parts are hard for it.
- Roman Urdu conversion makes mistakes, especially with English words. A changed name can change the claim, so check how it was read.

Do not use it as the only basis for medical, legal or voting decisions.

## Repository layout

```
backend/                 v2 API (Django)
  factcheck/pipeline/      the fact-checking steps, one file each
  factcheck/data/          labelled test claims
frontend/                v2 website (React)
legacy/                  v1, the original final year project
docs/                    architecture and images
.github/workflows/       tests on every change, accuracy test on demand
```

## Contributing

Bug reports, test claims in more languages and code are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems as described in [SECURITY.md](SECURITY.md).

## Team

Built by Muhammad Anwar, Asfandyar Shabbir and Anamta Nadeem as a final year project at COMSATS University Islamabad, Abbottabad Campus, supervised by Dr. Faisal Rehman.

## License

[MIT](LICENSE). The AI models are downloaded separately and have their own licenses, linked in the table above.
