# Constitution Mastery — সংবিধান

A standalone, Bengali-first browser learning application for Bangladesh Constitution and BCS preparation. No account, API key, backend, database server, dependency install, or build step is required. Deploy this directory as-is under the portfolio's GitHub Pages site.

## Learning features
- Search the 172 indexed article entries (153 base numbers and lettered provisions), including provisions flagged for repeal, judgments, or verification.
- 80 selected clause-level questions plus 17 enacted amendments, 7 schedules, 9 cases, historical timeline, 15 article connection maps and 22 numerical recall facts.
- Forward/backward flashcards with separately saved reviews, typed recall, due queues, and a four-rating spaced-repetition schedule.
- Article-number/topic reconstruction, part-boundary drill, contextual memory palace, hidden-node recall, and amendment ordering.
- Timed generated and authored model MCQs with negative marking (+1 / −0.5 / 0), wrong-answer journal, directional article-confusion tracking and delayed-recall analytics.
- Browser IndexedDB (localStorage fallback), optional JSON backup/import, reset, dark mode and offline asset caching after a successful first load.

Mastery is a deliberately conservative practice indicator: three distinct successful review days, at least one successful recall after a seven-day gap, and a latest successful rating. It is not a validated measure of examination readiness. Ratings are self-assessed; the short-text checker only compares normalized exact answers.

## Content and limitations
The data snapshot is dated 2027-01-02. It contains exam-oriented summaries and selected clause-level facts, **not the complete verbatim Constitution**. The official Ministry of Law text and linked decisions/reports are the authoritative references; the printed text can differ from the operative effect of judgments. Re-check the legal-state flags and source links before using current-law questions. The original model questions are not authenticated past BCS questions. Update the data and increment the service-worker cache version as law or content changes.

No personal progress leaves the browser. Export a backup before clearing browser data. Progress does not automatically synchronize devices. Offline access depends on the browser allowing service workers and caching; requests outside this subproject are not cached. Direct file opening is unsupported because modules and JSON are loaded over HTTP.

## Local development

From the portfolio root:

```sh
python3 -m http.server 8000
# Open http://localhost:8000/constitution-mastery/
node --test constitution-mastery/tests/engine.test.mjs
python3 -m unittest discover -s tests -v
```

The project integration is a single entry in `data/projects.json`. The separate directory does not replace portfolio pages or styles.
