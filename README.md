# Bug Scribe

An AI-powered bug report generator for QA engineers. Paste your rough notes and get a clean, structured, editable bug report instantly.

---

## Choose Your AI Provider

### Option A — Ollama (Free, Runs Locally) — Recommended for Practice

**Step 1 — Install Ollama**

Download and install from https://ollama.com

**Step 2 — Pull the base model**

```bash
ollama pull phi3.5
```

**Step 3 — Create the custom QA model**

```bash
ollama create qa-bug-reporter -f Modelfile
```

**Step 4 — Start the tool**

```bash
git clone https://github.com/yourusername/bug-scribe.git
cd bug-scribe
npm start
```

Open your browser at `http://localhost:3000`

Switch the toggle in the tool to **Ollama** and start generating.

---

### Option B — Anthropic Claude (Requires API Key)

**Step 1 — Get an API key**

Create a free account at https://console.anthropic.com and generate an API key.

**Step 2 — Start the tool**

```bash
git clone https://github.com/yourusername/bug-scribe.git
cd bug-scribe
npm start
```

Open your browser at `http://localhost:3000`

**Step 3 — Paste your API key**

Switch the toggle to **Anthropic**, paste your API key and start generating.

---

## How to Use

1. Fill in optional context — site name and tester name
2. Paste your rough bug notes in shorthand, for example:
```
   go to login → add item to cart → cart count shows 0 instead of 1
```
3. Click **Generate Bug Report**
4. Review and edit any field directly in the output
5. Click **Send to Google Sheet** when ready

---

## Output Fields

| Field | Description |
|---|---|
| Feature Area | The section of the app where the bug was found |
| Bug ID | Auto-generated, editable |
| Bug Title | One-line summary of the defect |
| Expected Behavior | What should have happened |
| Actual Behavior | What actually happened |
| Device | Mobile / Desktop / Both |
| How to Replicate | Numbered reproduction steps |
| Severity | High / Medium / Low |
| Priority | High / Medium / Low |
| Status | Todo / In-progress / Resolved |
| Date Tested | Auto-filled with today's date |

---

## Updating the Ollama Model

If you change the `Modelfile`, recreate the model with the same command:

```bash
ollama create qa-bug-reporter -f Modelfile
```

No need to delete first — it overwrites automatically.

---

## Future Plans

- [ ] Real Google Sheets integration via Apps Script
- [ ] Jira REST API integration
- [ ] Codebase-aware bug reports via Continue.dev

---

## Project Structure

```
bug-scribe/
    ├── index.html      ← markup
    ├── style.css       ← all styles
    ├── script.js       ← all logic
    ├── Modelfile       ← custom Ollama model definition
    ├── package.json    ← npm start script
    └── README.md       ← this file
```

---

## License

MIT