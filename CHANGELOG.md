# Changelog

## 2.0.0 (unreleased)

A rewrite. The previous version moved to [`legacy/`](legacy).

### Added
- Fact-checking pipeline that runs locally with public models and live sources
- Supporting and contradicting passages side by side, with links
- Roman Urdu, converted to Urdu script with the result shown to the user
- Guest use without an account, with private history
- Labelled claims in six languages and a command that measures accuracy
- Measured accuracy: 72% on 54 test claims, with every answer published
- Automated tests and continuous integration

### Changed
- The verdict comes from the evidence shown, not from a private AI server
- Settings and keys come from environment variables
- SQLite is the default database
- Sentiment analysis is optional and off by default
- PDF text is read by a bundled library, and images can contain Urdu
- New website

### Removed
- Dependency on the private model server
- Unused TinyBERT classifier and Supabase client
- Accuracy figures that had no evaluation behind them
- Sample trending news, contact form and contact details

### Security
- History can only be read and deleted by its owner
- Text from outside sources is never rendered as HTML
- Rate limit on checks

## 1.0.0 (December 2025)

The final year project: Django API, React website with Firebase sign-in, entity recognition, sentiment, text similarity, and verdicts from an external AI server.
