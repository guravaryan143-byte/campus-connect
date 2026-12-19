# CampusConnect AI — Smart College Assistant

**Assignment 1: Chatbot Development.** A modern, rule-based college assistant chatbot that answers questions about
admissions, examinations, departments, events, campus facilities and student FAQs.
It runs completely in the browser: **no server, no paid API, no API keys.**

![Welcome screen](screenshots/01_welcome.png)

## Features

- Welcome message with clickable suggested questions (cards, sidebar, chips and a mobile topic strip)
- Six topic areas, 41 intents and 23 ready-made sample questions
- Rule-based intent recognition: keyword and phrase scoring, light stemming, typo tolerance
- Context-aware follow-ups: "yes / no" after *"Is there anything else I can help you with?"*, and "tell me more"
- Fallback for unknown, empty or odd input. It never crashes and never replies with a blank message
- Typing indicator, timestamps, online indicator, Clear chat button, session history that survives a refresh
- Responsive layout, keyboard support, ARIA live region, reduced-motion support, strict Content-Security-Policy
- Honest content: **no invented college facts, dates, fees or names.** Sample data is labelled and every answer says to verify with the college

| Admission | Examination | Fallback |
|---|---|---|
| ![](screenshots/02_admission_chat.png) | ![](screenshots/03_examination_chat.png) | ![](screenshots/07_fallback_chat.png) |

## Project structure

```
CampusConnect-AI/
├── frontend/                 the chatbot (this folder is what gets deployed)
│   ├── index.html
│   ├── css/styles.css
│   ├── js/knowledge.js       content + keywords for every intent
│   ├── js/engine.js          intent detection and conversation logic
│   ├── js/app.js             user-interface controller
│   └── fonts/  assets/       self-hosted fonts, favicon
├── tests/                    unit tests, browser tests, screenshot capture, saved results
├── screenshots/              real screenshots of the running app
├── documentation/            PDF report, report generator, flowchart and architecture diagrams
├── .github/workflows/        GitHub Pages deployment + unit-test workflow
├── package.json  requirements.txt  .gitignore  README.md
```

There is no `backend/` folder on purpose: the assignment allows a completely client-side implementation, which keeps deployment free and simple.

## Run locally

You only need a web browser. Pick one option:

1. **Easiest:** double-click `frontend/index.html`.
2. **Local web server** (recommended), from the project folder:
   ```bash
   python3 -m http.server 8000 --directory frontend
   ```
   then open <http://localhost:8000>.
3. With Node.js installed: `npm start` (same as option 2).

## Testing

| What | Command | Needs |
|---|---|---|
| 39 unit tests (engine + knowledge base) | `node --test tests/engine.test.js` or `npm test` | Node.js 18+ |
| The 15 assignment queries (writes `tests/results/query_results.*`) | `node tests/run_queries.js` | Node.js 18+ |
| 40 browser checks (Send button, Enter key, chips, clear chat, mobile layout, accessibility, ...) | `python3 tests/test_ui.py` | Python 3, Playwright |
| Capture real screenshots into `screenshots/` | `python3 tests/capture_screenshots.py` | Python 3, Playwright |

One-time setup for the browser tests:

```bash
pip install -r requirements.txt
playwright install chromium
```

The output of the last full run is saved in `tests/results/`.

## Rebuild the PDF report

```bash
node tests/run_queries.js
python3 tests/test_ui.py > tests/results/ui_test_output.txt
node --test --test-reporter=spec tests/engine.test.js > tests/results/unit_test_output.txt
python3 documentation/build_report.py
```

Before submitting, fill in the highlighted placeholders (name, roll number, college, department, academic year, GitHub URL, live URL).
They are near the top of the `# ===== 1. Cover page` section and at sections 22 and 23 of `documentation/build_report.py`.

## Deploy (free) with GitHub Pages

1. Create a new **empty** repository on GitHub (no README).
2. In this folder run:
   ```bash
   git init
   git add .
   git commit -m "CampusConnect AI chatbot - Assignment 1"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. On GitHub open **Settings → Pages** and set **Source** to **GitHub Actions**.
4. Open the **Actions** tab. When *Deploy to GitHub Pages* turns green, your live link is shown under Settings → Pages
   (normally `https://<your-username>.github.io/<your-repo>/`).
5. Paste both links into the report placeholders and into this README.

Alternative hosts that need no code changes: **Netlify Drop** (drag the `frontend` folder onto the page) or a **Render Static Site**
(publish directory `frontend`, no build command).

| Link | URL |
|---|---|
| GitHub repository | _add after you push_ |
| Live chatbot | _add after deployment_ |

## Customise the content

All answers live in `frontend/js/knowledge.js`. To add a topic, add an intent with `keywords` (written as `"phrase:weight"`) and a `response`.
Run `node --test tests/engine.test.js` afterwards: it checks that every sample question and suggestion chip still resolves to a real answer.
If your college gives you verified information, replace the sample text and keep the "verify with the college" notes.

## Limitations

Rule-based matching cannot understand every wording, supports English only, and only gives general guidance or labelled sample data.
See section 19 and 20 of the report for limitations and future enhancements.

## Licence

MIT for the code. The Sora and Figtree fonts are bundled under the SIL Open Font Licence (see `frontend/fonts/`).
