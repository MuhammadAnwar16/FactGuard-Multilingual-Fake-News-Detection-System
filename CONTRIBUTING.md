# Contributing

Work on v2 in `backend/` and `frontend/`. `legacy/` is an archive and is not changed.

## Set up

Follow "Run it" in the [README](README.md). You do not need the AI models to run the tests.

## Before you open a pull request

```bash
cd backend
.venv/bin/pip install ruff
.venv/bin/python manage.py test
.venv/bin/ruff check . && .venv/bin/ruff format .

cd ../frontend
npm test && npm run lint && npm run build
```

- Keep a pull request to one change and say why it is needed.
- Add a test for new behaviour or a fixed bug.
- If you change how verdicts are decided, tune on `evaluate claims --split dev` only, and include the `test` result before and after.
- Never commit keys, `.env` files or other people's data.

## Add test claims

New claims in [`claims.csv`](backend/factcheck/data/claims.csv) are very useful, especially in languages that are missing. A good claim is one sentence, has an answer that will not change, and can be checked in public sources. Add true and false claims in equal numbers, and explain in the pull request where each can be verified.
