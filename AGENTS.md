# Working on Tripbook

- Preserve existing itinerary content unless the user explicitly requests a change. Keep day IDs stable for shared links.
- Preserve the established design unless a redesign is requested. Maintain mobile compatibility, accessible controls and repository-relative paths.
- Prefer edits to data/*.json for itinerary changes. Avoid unrelated refactoring.
- Never invent missing travel information. Leave unknown values absent or null. Distinguish confirmed plans from tentative suggestions. Use pending only for items awaiting confirmation.
- Keep dates and times local to each destination. Keep days and activities in chronological order.
- Treat every file and commit as public. Omit confirmation codes, personal contact details, identity documents, private tickets and secret links.
- Do not add map or calendar embeds unless explicitly requested.
- Before committing, validate data with `node tests/validate.mjs`, run `node --check js/app.js` and test the site on mobile and desktop per README.md. Review the diff for unintended edits and sensitive information.
