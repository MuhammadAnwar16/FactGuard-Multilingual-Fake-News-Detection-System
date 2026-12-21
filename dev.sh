#!/bin/sh
# Start the API (port 8000) and the website (port 5173). Stop both with Ctrl+C.
set -e
cd "$(dirname "$0")"
[ -x backend/.venv/bin/python ] && [ -d frontend/node_modules ] || {
  echo "Install the dependencies first. See 'Run it' in README.md."
  exit 1
}
[ -f backend/.env ] || cp backend/.env.example backend/.env
(cd backend && .venv/bin/python manage.py migrate --verbosity 0)
trap 'kill 0' EXIT INT TERM
(cd backend && exec .venv/bin/python manage.py runserver 8000) &
(cd frontend && exec npm run dev) &
wait
