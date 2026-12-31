(() => {
  "use strict";
  const study = window.ICT450_STUDY;

  const DATA = window.ICT450_PRACTICE_DATA;
  const practiceHistory = window.ICT450_PRACTICE_HISTORY;
  const DRAFT_KEY_PREFIX = "ict450-sql-draft-v1:";
  const SQL_ROUTE_PREFIX = "#sql/";
  const exams = window.ICT450_EXAM_PAPERS;
  const $ = (id) => document.getElementById(id);
  const unique = (values) => [...new Set(values)];
  const escapeHtml = (value) => String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

  let state = practiceHistory.snapshot();
  let librarySelected = DATA.practice[0]?.id || "";
  let sqlIndex = 0;
  let currentView = "home";
  const unsavedDrafts = new Map();

  function addUnique(field, value) {
    practiceHistory.record(field, value);
    updateProgress();
  }

  function libraryStatus(id) {
    const reviewed = state.reviewed.includes(id);
    const checked = state.sqlAttempted.includes(id);
    if (reviewed && checked) return "Reviewed · SQL checked";
    if (reviewed) return "Reviewed";
    if (checked) return "SQL checked";
    return "";
  }

  function updateProgress() {
    state = practiceHistory.snapshot();
    const reviewed = state.reviewed.length;
    $("progressSummary").innerHTML = `
      <div><strong>${reviewed} / ${DATA.practice.length}</strong><span>Model responses reviewed</span></div>
      <div><strong>${state.sqlAttempted.length} / ${DATA.sql.length}</strong><span>SQL questions checked</span></div>`;
    $("libraryList").querySelectorAll("[data-question-status]").forEach((label) => {
      label.textContent = libraryStatus(label.closest("[data-library-id]").dataset.libraryId);
    });
  }

  function showView(name, updateAddress = true) {
    currentView = name;
    $("main-content").dataset.practiceView = name;
    document.querySelectorAll("[data-view-panel]").forEach((panel) => {
      panel.classList.toggle("is-visible", panel.dataset.viewPanel === name);
    });
    document.querySelectorAll(".nav-button").forEach((button) => {
      const active = button.dataset.view === name;
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    if (name === "library") renderLibrary();
    if (name === "sql") renderSql();
    if (updateAddress) {
      syncAddress("push");
      $("view-" + name).querySelector("h1")?.focus({preventScroll:true});
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function syncAddress(mode) {
    const url = new URL(location.href);
    if (currentView === "library") {
      url.hash = librarySelected ? `question/${librarySelected}` : "library";
      for (const [param, control] of bankFilters) {
        const value = $(control).value;
        if (value && value !== "all") url.searchParams.set(param, value);
        else url.searchParams.delete(param);
      }
    } else if (currentView === "sql") url.hash = SQL_ROUTE_PREFIX + DATA.sql[sqlIndex].id;
    else url.hash = currentView;
    if (url.href !== location.href) {
      // A fragment-only history update works on both GitHub Pages and file://.
      const href = url.search === location.search ? url.hash : url.href;
      try { history[mode + "State"](null, "", href); }
      catch {
        // Some browsers prohibit changing a file URL's query. The question stays shareable.
        if (url.hash !== location.hash) history[mode + "State"](null, "", url.hash);
      }
    }
  }

  function humanType(type) {
    const labels = {
      theory_and_applied_interpretation: "Theory and application",
      normalization_problem: "Normalization",
      sql_construction: "SQL construction",
    };
    return labels[type] || type.replaceAll("_", " ");
  }

  function populateFilters() {
    unique(DATA.practice.map((item) => item.type)).forEach((type) => {
      $("libraryType").insertAdjacentHTML("beforeend", `<option value="${escapeHtml(type)}">${escapeHtml(humanType(type))}</option>`);
    });
    unique(DATA.practice.map((item) => item.session)).forEach((session) => {
      $("librarySession").insertAdjacentHTML("beforeend", `<option value="${escapeHtml(session)}">${escapeHtml(session)}</option>`);
    });
    unique(DATA.practice.flatMap((item) => item.chapters)).sort((a, b) => a - b).forEach((chapter) => {
      $("libraryChapter").insertAdjacentHTML("beforeend", `<option value="${chapter}">Chapter ${chapter}</option>`);
    });
  }

  const bankFilters = [
    ["bank-q", "librarySearch"], ["bank-type", "libraryType"],
    ["bank-session", "librarySession"], ["chapter", "libraryChapter"],
  ];

  function filteredPractice() {
    const query = $("librarySearch").value.trim().toLowerCase();
    const type = $("libraryType").value;
    const session = $("librarySession").value;
    const chapter = $("libraryChapter").value;
    return DATA.practice.filter((item) => {
      const haystack = `${item.id} ${item.topic} ${item.prompt}`.toLowerCase();
      return (!query || haystack.includes(query))
        && (type === "all" || item.type === type)
        && (session === "all" || item.session === session)
        && (chapter === "all" || item.chapters.includes(Number(chapter)));
    });
  }

  function renderLibrary() {
    const items = filteredPractice();
    if (!items.some((item) => item.id === librarySelected)) librarySelected = items[0]?.id || "";
    $("libraryCount").textContent = `${items.length} item${items.length === 1 ? "" : "s"}`;
    $("libraryList").innerHTML = items.length ? items.map((item) => `
      <button type="button" class="question-row ${item.id === librarySelected ? "is-active" : ""}" data-library-id="${item.id}" aria-current="${item.id === librarySelected ? "true" : "false"}">
        <strong>${escapeHtml(item.id)}</strong><small>${item.marks} marks</small>
        <small>${escapeHtml(humanType(item.type))}</small><small class="question-status" data-question-status>${libraryStatus(item.id)}</small>
      </button>`).join("") : `<div class="empty-state">No questions match these filters.</div>`;
    renderLibraryDetail();
  }

  function renderLibraryDetail() {
    const item = DATA.practice.find((candidate) => candidate.id === librarySelected);
    if (!item) {
      $("libraryDetail").innerHTML = `<div class="empty-state"><h2>No item selected</h2><p>Adjust the filters to continue.</p></div>`;
      return;
    }
    $("libraryDetail").innerHTML = `
      <span class="detail-meta">${escapeHtml(item.id)}</span>
      <h2 id="bankQuestionTitle" tabindex="-1">${escapeHtml(item.topic)}</h2>
      <p class="topic-line">${escapeHtml(item.session)} · ${item.chapters.length === 1 ? "Chapter" : "Chapters"} ${item.chapters.join(", ")} · ${item.marks} marks</p>
      <div class="prompt-box">${escapeHtml(item.prompt)}</div>
      <div class="exam-source-links">${examQuestionLink(item.id)}</div>
      ${item.context ? `<details class="case-context"><summary>Case information</summary><pre>${escapeHtml(item.context)}</pre></details>` : ""}
      <button class="primary-button" id="revealLibraryAnswer" type="button" aria-expanded="false" aria-controls="libraryAnswer">Reveal model response</button>
      <div class="answer-panel is-hidden" id="libraryAnswer"><strong>Model response or marking checklist</strong><pre>${escapeHtml(item.answer)}</pre></div>`;
    $("revealLibraryAnswer").addEventListener("click", () => {
      const nowHidden = $("libraryAnswer").classList.toggle("is-hidden");
      $("revealLibraryAnswer").textContent = nowHidden ? "Reveal model response" : "Hide model response";
      $("revealLibraryAnswer").setAttribute("aria-expanded", String(!nowHidden));
      if (!nowHidden) {
        addUnique("reviewed", item.id);
        const tool = DATA.sql.some((entry) => entry.id === item.id) ? "sql"
          : /^(JULY25|JULY26)-Q3-C$/.test(item.id) ? "normalization" : "practice";
        study.recordHelp(tool,item.id,`${item.session} · ${exams.ref(item.id)}`,"Practice model viewed");
      }
    });
  }

  function examLink(id) {
    const paper = exams.byId(id.split("-")[0]);
    const incoming = new URLSearchParams(location.search);
    const original = incoming.get("exam");
    const returnHref = DATA.practice.some((item) => item.id === original) ? exams.backToExam(original,incoming) : "";
    const viewHref = paper ? "../index.html" + exams.route(paper,id) : "../index.html#exams";
    return {
      label: returnHref ? "Return to exam question" : "View exam question",
      href: returnHref || viewHref,
      currentHref: returnHref && original !== id ? viewHref : "",
    };
  }

  function examQuestionLink(id) {
    const {label,href,currentHref} = examLink(id);
    return `<a class="source-paper-link" href="${escapeHtml(href)}">${label}</a>`
      + (currentHref ? ` <a class="source-paper-link" href="${escapeHtml(currentHref)}">View this exam question</a>` : "");
  }

  function stripSqlComments(text) {
    let result = "";
    let inString = false;
    for (let i = 0; i < text.length; i += 1) {
      if (text[i] === "'") {
        if (inString && text[i + 1] === "'") {
          result += "''";
          i += 1;
          continue;
        }
        inString = !inString;
      } else if (!inString && text[i] === "-" && text[i + 1] === "-") {
        while (i < text.length && text[i] !== "\n") i += 1;
        result += "\n";
        continue;
      }
      result += text[i];
    }
    return result;
  }

  function analyseSql(text) {
    const raw = stripSqlComments(text);
    const normalized = raw.replace(/'(?:''|[^'])*'/g, "''").replace(/\s+/g, " ").trim().toUpperCase();
    const operation = normalized.match(/^(CREATE\s+TABLE|SELECT|UPDATE|INSERT\s+INTO|DELETE)\b/)?.[1] || "";
    const tables = unique([...normalized.matchAll(/\b(?:FROM|JOIN|UPDATE|INTO|REFERENCES|CREATE\s+TABLE)\s*(?:\(\s*)*\[?([A-Z][A-Z0-9_]*)\]?/g)]
      .map((match) => match[1]).filter((name) => name !== "SELECT")).sort();
    const clauses = [];
    [
      ["WHERE", /\bWHERE\b/], ["JOIN", /\b(?:INNER|LEFT|RIGHT)?\s*JOIN\b/], ["LEFT JOIN", /\bLEFT\s+JOIN\b/],
      ["GROUP BY", /\bGROUP\s+BY\b/], ["HAVING", /\bHAVING\b/], ["ORDER BY", /\bORDER\s+BY\b/],
      ["PRIMARY KEY", /\bPRIMARY\s+KEY\b/], ["FOREIGN KEY", /\bFOREIGN\s+KEY\b/], ["DISTINCT", /\bDISTINCT\b/],
    ].forEach(([name, pattern]) => { if (pattern.test(normalized)) clauses.push(name); });
    const functions = ["COUNT", "SUM", "AVG", "IIF"].filter((name) => new RegExp(`\\b${name}\\s*\\(`).test(normalized));
    const selectCount = (normalized.match(/\bSELECT\b/g) || []).length;
    const minimumSubqueries = Math.max(0, selectCount - (operation === "SELECT" ? 1 : 0));
    const dateBounds = [...raw.matchAll(/#(\d{4}-\d{2}-\d{2})#/g)].map((match) => match[1]);
    let depth = 0;
    let balanced = true;
    let inString = false;
    let statementEnd = -1;
    for (let i = 0; i < raw.length; i += 1) {
      if (raw[i] === "'") {
        if (inString && raw[i + 1] === "'") i += 1;
        else inString = !inString;
      } else if (!inString && raw[i] === "(") depth += 1;
      else if (!inString && raw[i] === ")") {
        depth -= 1;
        if (depth < 0) balanced = false;
      } else if (!inString && raw[i] === ";" && statementEnd < 0) statementEnd = i;
    }
    if (depth !== 0 || inString) balanced = false;
    const singleStatement = statementEnd < 0 || !raw.slice(statementEnd + 1).trim();
    return { operation, tables, clauses, functions, minimumSubqueries, dateBounds, balanced, singleStatement };
  }

  function sqlRequirements(expected, actual) {
    const requirements = [];
    requirements.push({ ok: actual.operation === expected.operation, label: `Starts with ${expected.operation || "the required operation"}` });
    requirements.push({ ok: actual.singleStatement, label: actual.singleStatement ? "One SQL statement only" : "Remove text or additional statements after the first semicolon" });
    if (expected.tables.length) {
      const missing = expected.tables.filter((table) => !actual.tables.includes(table));
      requirements.push({ ok: missing.length === 0, label: missing.length ? `Required table references missing: ${missing.join(", ")}` : `Required tables referenced: ${expected.tables.join(", ")}` });
    }
    expected.clauses.forEach((clause) => {
      let ok = actual.clauses.includes(clause);
      if (clause === "JOIN" && !expected.clauses.includes("LEFT JOIN")) {
        ok = ok || (actual.clauses.includes("WHERE") && expected.tables.every((table) => actual.tables.includes(table)));
      }
      requirements.push({ ok, label: `${clause} structure ${ok ? "present" : "needed"}` });
    });
    expected.functions.forEach((fn) => requirements.push({ ok: actual.functions.includes(fn), label: `${fn}(...) calculation ${actual.functions.includes(fn) ? "present" : "needed"}` }));
    if (expected.minimumSubqueries > 0) {
      requirements.push({ ok: actual.minimumSubqueries >= expected.minimumSubqueries, label: `At least ${expected.minimumSubqueries} subquer${expected.minimumSubqueries === 1 ? "y" : "ies"}` });
    }
    if (expected.dateBounds.length) {
      const ok = expected.dateBounds.every((date) => actual.dateBounds.includes(date));
      requirements.push({ ok, label: ok ? `Unambiguous Access date bounds: ${expected.dateBounds.join(" to ")}` : `Use the required ISO Access dates: ${expected.dateBounds.map((date) => `#${date}#`).join(" and ")}` });
    }
    requirements.push({ ok: actual.balanced, label: actual.balanced ? "Parentheses and quoted text are balanced" : "Check unmatched parentheses or quotes" });
    return requirements;
  }

  function skeletonFor(item) {
    const feature = item.features;
    const table = feature.tables[0] || "TABLE_NAME";
    if (feature.operation === "CREATE TABLE") {
      const createdTable = /^\s*CREATE\s+TABLE\s+(\[[^\]]+\]|[A-Za-z_][A-Za-z0-9_]*)/i.exec(item.modelSql)?.[1] || table;
      return `CREATE TABLE ${createdTable} (\n    ... fields and data types ...,\n    PRIMARY KEY (...)\n);`;
    }
    if (feature.operation === "UPDATE") return `UPDATE ${table}\nSET ...\nWHERE ...;`;
    const lines = ["SELECT ...", `FROM ${feature.tables.join(" AS ..., ") || "..."}`];
    if (feature.clauses.includes("WHERE")) lines.push("WHERE ...");
    if (feature.clauses.includes("GROUP BY")) lines.push("GROUP BY ...");
    if (feature.clauses.includes("HAVING")) lines.push("HAVING ...");
    if (feature.clauses.includes("ORDER BY")) lines.push("ORDER BY ...");
    return `${lines.join("\n")};`;
  }

  function renderSqlMenu() {
    const sessions = unique(DATA.sql.map((item) => item.session));
    if (!$("sqlSession").options.length) {
      sessions.forEach((session) => $("sqlSession").insertAdjacentHTML("beforeend", `<option value="${escapeHtml(session)}">${escapeHtml(session)}</option>`));
    }
    const item = DATA.sql[sqlIndex];
    $("sqlSession").value = item.session;
    const sessionItems = DATA.sql.filter((candidate) => candidate.session === item.session);
    $("sqlQuestionList").innerHTML = sessionItems.map((candidate) => `
      <button type="button" class="compact-item ${candidate.id === item.id ? "is-active" : ""}" data-sql-id="${candidate.id}" aria-current="${candidate.id === item.id ? "true" : "false"}">
        <strong>${exams.ref(candidate.id)}</strong><small>${candidate.marks} marks</small>
      </button>`).join("");
  }

  function setDraftStatus(message, isWarning = false) {
    const status = $("sqlDraftStatus");
    if (status.textContent !== message) status.textContent = message;
    status.classList.toggle("is-warning", isWarning);
    $("copyDraft").hidden = !isWarning || !$("sqlEditor").value.trim();
    $("finishSqlDraft").hidden = isWarning || !$("sqlEditor").value.trim()
      || window.ICT450_HUB_RESUME?.sqlIsFinished(DATA.sql[sqlIndex].id);
  }

  function restoreSqlDraft(id) {
    if (unsavedDrafts.has(id)) {
      $("sqlEditor").value = unsavedDrafts.get(id);
      setDraftStatus("This draft is available in this tab. Copy it before reloading or closing the page.", true);
      return;
    }
    try {
      const draft = window.ICT450_STUDY.getItem(DRAFT_KEY_PREFIX + id);
      $("sqlEditor").value = draft ?? "";
      const finished = draft && window.ICT450_HUB_RESUME?.sqlIsFinished(id);
      setDraftStatus(finished ? "Draft marked finished. Edit it to continue." : draft
        ? "Draft saved in this browser." : "Your SQL draft saves in this browser as you type.");
    } catch {
      $("sqlEditor").value = "";
      setDraftStatus("Browser storage is unavailable. Copy your SQL before reloading or closing the page.", true);
    }
  }

  function saveSqlDraft() {
    const id = DATA.sql[sqlIndex].id;
    const draft = $("sqlEditor").value;
    try {
      const key = DRAFT_KEY_PREFIX + id;
      if (draft) window.ICT450_STUDY.setItem(key, draft);
      else window.ICT450_STUDY.removeItem(key);
      unsavedDrafts.delete(id);
      window.ICT450_HUB_RESUME?.noteSqlActivity(id, false, location.search);
      setDraftStatus(draft ? "Draft saved in this browser." : "Draft cleared for this question.");
    } catch {
      unsavedDrafts.set(id, draft);
      setDraftStatus("This edit could not be saved. Copy your SQL before reloading or closing the page.", true);
    }
  }

  const sqlModelTokens = /(--[^\r\n]*|\/\*[\s\S]*?\*\/)|(\[[^\]]*\])|('(?:''|[^'])*'|"(?:""|[^"])*"|#[^#\r\n]*#)|(\b(?:SELECT|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|ALTER|DROP|TABLE|COLUMN|ADD|CONSTRAINT|PRIMARY|FOREIGN|KEY|REFERENCES|UNIQUE|AS|FROM|WHERE|HAVING|GROUP|ORDER|BY|ON|INNER|LEFT|RIGHT|JOIN|DISTINCT|NOT|NULL|IS|AND|OR|LIKE|BETWEEN|IN|COUNT|SUM|AVG|MIN|MAX|EXISTS|ASC|DESC|COUNTER|AUTOINCREMENT|TEXT|VARCHAR|CHAR|LONG|INTEGER|INT|NUMBER|DOUBLE|DATETIME|DATE|CURRENCY|BIT|YESNO|TRUE|FALSE)\b)/gi;

  function highlightModel(sql) {
    let end = 0;
    const result = document.createDocumentFragment();
    for (const match of sql.matchAll(sqlModelTokens)) {
      result.append(sql.slice(end, match.index));
      if (match[2]) result.append(match[0]);
      else {
        const token = document.createElement("span");
        token.className = match[1] ? "sql-comment" : match[3] ? "sql-literal" : "sql-keyword";
        token.textContent = match[0];
        result.append(token);
      }
      end = match.index + match[0].length;
    }
    result.append(sql.slice(end));
    $("sqlModelCode").replaceChildren(result);
  }

  function renderSql() {
    const item = DATA.sql[sqlIndex];
    if (!item) return;
    renderSqlMenu();
    $("sqlPosition").textContent = `${sqlIndex + 1} / ${DATA.sql.length}`;
    $("sqlId").textContent = `${item.session} · ${exams.ref(item.id)}`;
    $("sqlId").dataset.questionId = item.id;
    $("sqlPrompt").textContent = item.prompt;
    $("sqlMarks").textContent = `${item.marks} marks`;
    const paper = exams.byId(item.id.split("-")[0]);
    $("sqlPaperLink").href = paper ? exams.pdf(paper,4,"../") : "#";
    $("sqlPaperLink").classList.toggle("is-hidden", !paper);
    const examQuestion = examLink(item.id);
    $("sqlExamLink").href = examQuestion.href;
    $("sqlExamLink").textContent = examQuestion.label;
    $("sqlCurrentExamLink").hidden = !examQuestion.currentHref;
    $("sqlCurrentExamLink").href = examQuestion.currentHref || "#";
    $("sqlContextText").textContent = item.context || "";
    $("sqlContextText").hidden = !item.context;
    restoreSqlDraft(item.id);
    $("sqlFeedback").className = "feedback-panel";
    $("sqlFeedback").replaceChildren();
    $("sqlModel").classList.add("is-hidden");
    $("revealSql").textContent = "Reveal model";
    $("revealSql").setAttribute("aria-expanded", "false");
    $("copySql").textContent = "Copy";
    highlightModel(item.modelSql);
    $("sqlModelNote").textContent = item.modelNote || "";
    $("sqlModelNote").classList.toggle("is-hidden", !item.modelNote);
    $("sqlPrev").disabled = sqlIndex === 0;
    $("sqlNext").disabled = sqlIndex === DATA.sql.length - 1;
  }

  function checkCurrentSql() {
    const item = DATA.sql[sqlIndex];
    const text = $("sqlEditor").value.trim();
    if (!text) {
      $("sqlFeedback").className = "feedback-panel is-warning";
      $("sqlFeedback").innerHTML = `<strong>No SQL to check yet.</strong><p>Write an attempt or insert the skeleton first.</p>`;
      return;
    }
    addUnique("sqlAttempted", item.id);
    const requirements = sqlRequirements(item.features, analyseSql(text));
    const passed = requirements.filter((entry) => entry.ok).length;
    const complete = passed === requirements.length;
    study.recordAttempt("sql",item.id,`${item.session} · ${exams.ref(item.id)}`,
      complete ? "SQL checked · Structure cues found" : "SQL checked · Review structure");
    $("sqlFeedback").className = `feedback-panel ${complete ? "is-review" : "is-warning"}`;
    $("sqlFeedback").innerHTML = `
      <strong>${complete ? "Structural cues found — answer not verified." : `${passed} of ${requirements.length} structural cues found — review your SQL.`}</strong>
      <p>This checker does not run Access or verify field names, join conditions, filters, thresholds, calculations, or results. Compare your answer with the model and source paper.</p>
      <ul class="feedback-list">${requirements.map((entry) => `<li><span class="status-icon ${entry.ok ? "yes" : "no"}">${entry.ok ? "✓" : "×"}</span><span>${escapeHtml(entry.label)}</span></li>`).join("")}</ul>`;
  }

  function bindEvents() {
    document.querySelector(".skip-link").addEventListener("click", (event) => {
      event.preventDefault();
      $("main-content").focus();
    });
    window.addEventListener("popstate", openAddress);
    window.addEventListener("storage", (event) => {
      if (practiceHistory.isHistoryKey(event.key)) updateProgress();
    });
    window.addEventListener("pageshow", updateProgress);
    document.querySelectorAll(".nav-button").forEach((button) => button.addEventListener("click", () => showView(button.dataset.view)));
    document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => showView(button.dataset.go)));
    bankFilters.forEach(([,id]) => $(id).addEventListener(id === "librarySearch" ? "input" : "change", () => {
      renderLibrary();
      syncAddress("replace");
    }));
    $("libraryList").addEventListener("click", (event) => {
      const button = event.target.closest("[data-library-id]");
      if (!button) return;
      librarySelected = button.dataset.libraryId;
      renderLibrary();
      syncAddress("push");
      if (matchMedia("(max-width: 899px)").matches) {
        $("bankPicker").open = false;
        $("bankQuestionTitle")?.focus();
      } else {
        $("libraryList").querySelector(`[data-library-id="${librarySelected}"]`)?.focus({preventScroll:true});
      }
    });

    function selectSql(index) {
      if (index < 0 || index >= DATA.sql.length || index === sqlIndex) return;
      sqlIndex = index;
      renderSql();
      syncAddress("push");
    }

    $("sqlSession").addEventListener("change", () => {
      const index = DATA.sql.findIndex((item) => item.session === $("sqlSession").value);
      selectSql(index);
    });
    $("sqlQuestionList").addEventListener("click", (event) => {
      const button = event.target.closest("[data-sql-id]");
      if (!button) return;
      const index = DATA.sql.findIndex((item) => item.id === button.dataset.sqlId);
      selectSql(index);
      if (matchMedia("(max-width: 899px)").matches) {
        $("sqlPicker").open = false;
        $("sqlPrompt").focus();
      } else $("sqlQuestionList").querySelector('[aria-current="true"]')?.focus({preventScroll:true});
    });
    $("sqlPrev").addEventListener("click", () => selectSql(sqlIndex - 1));
    $("sqlNext").addEventListener("click", () => selectSql(sqlIndex + 1));
    $("checkSql").addEventListener("click", checkCurrentSql);
    $("sqlEditor").addEventListener("input", saveSqlDraft);
    $("copyDraft").addEventListener("click", async () => {
      const editor = $("sqlEditor");
      try {
        await navigator.clipboard.writeText(editor.value);
        setDraftStatus("Draft copied. Saving is still unavailable in this browser.", true);
      } catch {
        editor.focus();
        editor.select();
      }
    });
    $("finishSqlDraft").addEventListener("click", () => {
      const item = DATA.sql[sqlIndex];
      if (window.ICT450_HUB_RESUME?.noteSqlActivity(item.id, true, location.search)) {
        setDraftStatus("Draft marked finished. Edit it to continue.");
        $("sqlEditor").focus();
      } else {
        setDraftStatus("This draft could not be marked finished. Your SQL is still in the editor.", true);
      }
    });
    $("insertSkeleton").addEventListener("click", () => {
      const editor = $("sqlEditor");
      if (editor.value && !window.confirm("Replace this question’s SQL draft with the skeleton?")) return;
      const item = DATA.sql[sqlIndex];
      editor.value = skeletonFor(item);
      study.recordHelp("sql",item.id,`${item.session} · ${exams.ref(item.id)}`,"SQL skeleton used");
      saveSqlDraft();
      editor.focus();
    });
    $("clearSql").addEventListener("click", () => {
      const editor = $("sqlEditor");
      if (!editor.value || !window.confirm("Clear the saved SQL draft for this question?")) return;
      editor.value = "";
      saveSqlDraft();
      editor.focus();
    });
    $("revealSql").addEventListener("click", () => {
      const item = DATA.sql[sqlIndex];
      const nowHidden = $("sqlModel").classList.toggle("is-hidden");
      $("revealSql").textContent = nowHidden ? "Reveal model" : "Hide model";
      $("revealSql").setAttribute("aria-expanded", String(!nowHidden));
      if (!nowHidden) {
        addUnique("reviewed", item.id);
        study.recordHelp("sql",item.id,`${item.session} · ${exams.ref(item.id)}`,"SQL model viewed");
      }
    });
    $("copySql").addEventListener("click", async () => {
      const item = DATA.sql[sqlIndex];
      try {
        await navigator.clipboard.writeText(item.modelSql);
        study.recordHelp("sql",item.id,`${item.session} · ${exams.ref(item.id)}`,"SQL model copied");
        $("copySql").textContent = "Copied";
      } catch {
        $("copySql").textContent = "Select and copy";
      }
    });

    $("progressButton").addEventListener("click", () => $("progressDialog").showModal());
    $("resetProgress").addEventListener("click", () => {
      if (!window.confirm("Reset Practice Studio review and SQL check history in this browser? Your SQL drafts will be kept.")) return;
      practiceHistory.reset();
      study.clearHistory(["practice","sql"]);
      updateProgress();
      $("progressDialog").close();
      renderLibrary();
    });
  }

  function openAddress() {
    const params = new URLSearchParams(location.search);
    for (const [param, control] of bankFilters) {
      const field = $(control);
      const value = params.get(param);
      if (field.tagName === "SELECT") {
        field.value = [...field.options].some((option) => option.value === value) ? value : "all";
      } else field.value = value || "";
    }
    const requestedQuestion = location.hash.startsWith(SQL_ROUTE_PREFIX)
      ? DATA.sql.findIndex((item) => SQL_ROUTE_PREFIX + item.id === location.hash)
      : -1;
    if (requestedQuestion >= 0) {
      sqlIndex = requestedQuestion;
      showView("sql", false);
    } else if (location.hash === "#sql" && DATA.sql.length) {
      showView("sql", false);
      syncAddress("replace");
    } else if (location.hash === "#erd") {
      showView("erd", false);
    } else {
      const question = DATA.practice.find((item) => location.hash === `#question/${item.id}`);
      const chapter = new URLSearchParams(location.search).get("chapter");
      if (question) {
        librarySelected = question.id;
        showView("library", false);
      } else if (location.hash === "#library" || (!location.hash && chapter && $("libraryChapter").value !== "all")) {
        showView("library", false);
      } else showView("home", false);
    }
  }

  function init() {
    $("metricPractice").textContent = DATA.meta.practiceCount;
    $("metricSql").textContent = DATA.meta.sqlCount;
    const wide = matchMedia("(min-width: 900px)");
    const updatePickers = ({matches}) => {
      $("bankFilters").open = matches;
      $("bankPicker").open = matches;
      $("sqlPicker").open = matches;
    };
    updatePickers(wide);
    wide.addEventListener("change",updatePickers);
    populateFilters();
    bindEvents();
    updateProgress();
    renderLibrary();
    openAddress();
  }

  init();
})();
