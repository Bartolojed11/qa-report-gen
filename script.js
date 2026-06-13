let provider = "ollama";
let sessionHistory = [];
let bugCounter = 1;

// Set today's date on load
window.addEventListener("DOMContentLoaded", () => {
  const today = new Date().toISOString().split("T")[0];
  document.getElementById("out_date").value = today;
});

function setProvider(p) {
  provider = p;
  document.querySelectorAll(".ai-btn").forEach((b, i) => {
    console.log(i, p);
    b.classList.toggle(
      "active",
      (i === 0 && p === "ollama") || (i === 1 && p === "anthropic"),
    );
  });
  document
    .getElementById("apiKeyRow")
    .classList.toggle("visible", p === "anthropic");

  if (p === "anthropic") {
    document.getElementById("apiKeyRow").style.display = "block";
    document.getElementById("ollamaNote").style.display = "none";
  } else {
    document.getElementById("apiKeyRow").style.display = "none";
    document.getElementById("ollamaNote").style.display = "block";
  }
}
function updateSeverityColor(sel) {
  sel.style.color =
    sel.value === "High"
      ? "var(--red)"
      : sel.value === "Medium"
        ? "var(--yellow)"
        : sel.value === "Low"
          ? "var(--green)"
          : "var(--text)";
}

function updatePriorityColor(sel) {
  sel.style.color =
    sel.value === "High"
      ? "var(--red)"
      : sel.value === "Medium"
        ? "var(--yellow)"
        : sel.value === "Low"
          ? "var(--green)"
          : "var(--text)";
}

function buildPrompt(notes, site, tester, bugId) {
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  return `You are a senior QA engineer. Convert the rough bug notes into a structured bug report.
Output ONLY a JSON object. No extra text, no markdown, no explanation. Just raw JSON.

Context:
- Site/App: ${site || "Not specified"}
- Tester: ${tester || "Not specified"}
- Bug ID: ${bugId}
- Date: ${today}

Rough notes: "${notes}"

Return this exact JSON structure:
{
"featureArea": "infer from notes e.g. Login, Cart, Pagination",
"bugId": "${bugId}",
"title": "short clear one-line title of the defect",
"expected": "what should have happened",
"actual": "what actually happened",
"device": "Desktop",
"steps": "1. Step one\\n2. Step two\\n3. Step three",
"severity": "High or Medium or Low",
"priority": "High or Medium or Low",
"status": "Todo"
}

Rules:
- severity and priority must be exactly: High, Medium, or Low
- status must be exactly: Todo
- device must be exactly: Mobile, Desktop, or Both Mobile and Desktop
- steps must be numbered and separated by newlines`;
}

async function generate() {
  const notes = document.getElementById("roughNotes").value.trim();
  if (!notes) {
    showError("Please paste your rough bug notes first.");
    return;
  }

  if (
    provider === "anthropic" &&
    !document.getElementById("apiKey").value.trim()
  ) {
    showError("Please enter your Anthropic API key.");
    return;
  }

  setLoading(true);
  hideError();

  const bugId = `BUG-${String(bugCounter).padStart(3, "0")}`;
  const site = document.getElementById("siteName").value.trim();
  const tester = document.getElementById("testerName").value.trim();

  try {
    let rawText = "";

    if (provider === "anthropic") {
      const key = document.getElementById("apiKey").value.trim();
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          messages: [
            {
              role: "user",
              content: buildPrompt(notes, site, tester, bugId),
            },
          ],
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || `API error ${res.status}`);
      }

      const data = await res.json();
      rawText = data.content?.[0]?.text || "";
    } else {
      const res = await fetch("http://localhost:11434/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "qa-bug-reporter",
          prompt: buildPrompt(notes, site, tester, bugId),
          stream: false,
        }),
      });

      if (!res.ok)
        throw new Error(
          "Ollama not reachable. Make sure it is running on port 11434.",
        );
      const data = await res.json();
      rawText = data.response || "";
    }

    // Parse JSON from response
    const clean = rawText.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);
    populateOutput(parsed, bugId);
    addToHistory(parsed, bugId);
    bugCounter++;
  } catch (err) {
    if (err instanceof SyntaxError) {
      showError(
        "AI returned unexpected format. Try again or check your API key.",
      );
    } else {
      showError(err.message);
    }
  } finally {
    setLoading(false);
  }
}

function populateOutput(data, bugId) {
  document.getElementById("outputBugId").textContent = bugId;
  document.getElementById("out_featureArea").value = data.featureArea || "";
  document.getElementById("out_bugId").value = data.bugId || bugId;
  document.getElementById("out_title").value = data.title || "";
  document.getElementById("out_expected").value = data.expected || "";
  document.getElementById("out_actual").value = data.actual || "";
  document.getElementById("out_steps").value = data.steps || "";

  // Device dropdown
  const deviceSel = document.getElementById("out_device");
  const deviceVal = data.device || "Desktop";
  for (let opt of deviceSel.options) {
    if (opt.value === deviceVal) {
      deviceSel.value = deviceVal;
      break;
    }
  }

  // Severity
  const sevSel = document.getElementById("out_severity");
  sevSel.value = data.severity || "Medium";
  updateSeverityColor(sevSel);

  // Priority
  const priSel = document.getElementById("out_priority");
  priSel.value = data.priority || "Medium";
  updatePriorityColor(priSel);

  // Status
  document.getElementById("out_status").value = data.status || "Todo";

  // Date
  const today = new Date().toISOString().split("T")[0];
  document.getElementById("out_date").value = today;

  // Show output
  const section = document.getElementById("outputSection");
  section.classList.add("visible");
  section.scrollIntoView({ behavior: "smooth", block: "start" });
}

function getOutputData() {
  return {
    featureArea: document.getElementById("out_featureArea").value,
    bugId: document.getElementById("out_bugId").value,
    title: document.getElementById("out_title").value,
    expected: document.getElementById("out_expected").value,
    actual: document.getElementById("out_actual").value,
    device: document.getElementById("out_device").value,
    steps: document.getElementById("out_steps").value,
    severity: document.getElementById("out_severity").value,
    priority: document.getElementById("out_priority").value,
    status: document.getElementById("out_status").value,
    dateTested: document.getElementById("out_date").value,
  };
}

function sendToSheet() {
  const d = getOutputData();
  if (!d.title) {
    alert("No bug report to send. Generate one first.");
    return;
  }

  // Future: replace alert with actual Google Sheets API call
  alert(
    `✅ Sent to Google Sheet!\n\n` +
      `Feature Area : ${d.featureArea || "—"}\n` +
      `Bug ID       : ${d.bugId}\n` +
      `Title        : ${d.title}\n` +
      `Device       : ${d.device || "—"}\n` +
      `Severity     : ${d.severity || "—"}\n` +
      `Priority     : ${d.priority || "—"}\n` +
      `Status       : ${d.status}\n` +
      `Date Tested  : ${d.dateTested}`,
  );
}

function copyReport() {
  const d = getOutputData();
  const text = `Feature Area     : ${d.featureArea}
Bug ID           : ${d.bugId}
Bug Title        : ${d.title}
Expected Behavior: ${d.expected}
Actual Behavior  : ${d.actual}
Device           : ${d.device}
How to Replicate :
${d.steps}
Severity         : ${d.severity}
Priority         : ${d.priority}
Status           : ${d.status}
Date Tested      : ${d.dateTested}`;

  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById("copyBtn");
    btn.textContent = "Copied!";
    btn.classList.add("copied");
    setTimeout(() => {
      btn.textContent = "Copy";
      btn.classList.remove("copied");
    }, 2000);
  });
}

function addToHistory(data, bugId) {
  sessionHistory.unshift({
    bugId,
    title: data.title || "Untitled",
    data,
  });
  const list = document.getElementById("historyList");
  list.innerHTML = sessionHistory
    .map(
      (h, i) => `
    <div class="history-item" onclick="loadHistory(${i})">
    <span class="history-item-title">${h.title}</span>
    <span class="history-item-meta">${h.bugId}</span>
    </div>
`,
    )
    .join("");
}

function loadHistory(index) {
  const h = sessionHistory[index];
  populateOutput(h.data, h.bugId);
}

function setLoading(loading) {
  const btn = document.getElementById("generateBtn");
  const status = document.getElementById("status");
  btn.disabled = loading;
  btn.textContent = loading ? "Generating..." : "Generate Bug Report";
  status.className = "status" + (loading ? " visible loading" : "");
  if (loading)
    document.getElementById("statusText").textContent =
      "Generating bug report...";
}

function showError(msg) {
  const status = document.getElementById("status");
  status.className = "status visible error";
  status.innerHTML = `<span>⚠ ${msg}</span>`;
}

function hideError() {
  const s = document.getElementById("status");
  if (s.classList.contains("error")) s.className = "status";
}
