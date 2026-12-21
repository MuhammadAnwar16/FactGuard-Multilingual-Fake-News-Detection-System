# FactGuard v1: the final year project

This is the original FactGuard, our degree project at COMSATS University Islamabad, Abbottabad Campus, as it stood in December 2025. It is kept for reference and is no longer developed. The current version is in the [main folder](../README.md).

![The v1 home page: dark theme, with the title FactGuard, AI-Powered Misinformation Detection](../docs/images/v1-home.png)

## What it does

1. The user signs in with Firebase and enters a headline, or uploads a text file, PDF or image.
2. A Django API finds named entities and sentiment, and can compare two texts.
3. The claim is sent to a **separate private AI server**, which returns the verdict, credibility score, reasoning and sources.
4. The result is stored in PostgreSQL and listed on the History page.

An earlier iteration used Google Gemini with search results in step 3.

## What to know before running it

- **It cannot give verdicts any more.** The private AI server is offline and its code was not part of this project. Everything else can still run, but the fact-check result will be an error.
- **It needs your own Firebase project and PostgreSQL database.** Without Firebase settings the website does not start.
- **History is shared.** Every stored check can be read or deleted by anyone who can reach the API. Do not deploy it publicly.
- **The accuracy figures on its "Our Models" page are placeholders.** There is no evaluation behind them, so please do not cite them.
- The trending news, contact form and contact details are sample content.

## Changes made for this archive

The code is as it was, except that:

- keys, passwords and server addresses were replaced by environment variables
- an unused Supabase file, an unedited template README, the build output and local data were removed

## Run it

Backend (Python 3.12). `requirements.txt` was made on Linux and lists NVIDIA packages; on a Mac, delete the lines that start with `nvidia-` and `triton`.

```bash
cd legacy
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
export DB_PASSWORD=...           # database "nerdb", user "neruser"
export CUSTOM_MODEL_URL=...      # your own model server
export CUSTOM_MODEL_API_KEY=...
.venv/bin/python manage.py migrate
.venv/bin/python manage.py runserver
```

Website:

```bash
cd legacy/factguard
npm ci
# create .env.local with VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN,
# VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_APP_ID
npm run dev
```
