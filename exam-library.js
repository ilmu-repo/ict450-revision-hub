(() => {
  "use strict";

  const catalog = window.ICT450_EXAM_PAPERS;
  const practice = window.ICT450_PRACTICE_DATA;
  const revision = window.ICT450_REVISION_DATA;
  const host = document.getElementById("examLibrary");
  const guideIndex = "03-erd-guide/past-examination-erd.html";
  const julyGuide = "03-erd-guide/A%20Beginner%27s%20Guide%20to%20Building%20an%20ERD%20from%20Business%20Rules.html";
  const sqlIds = new Set(practice.sql.map((item) => item.id));
  const overviewTitles = {
    JULY26: ["Database concepts and design", "Data models and integrity", "Sarah’s performance record", "Fitness Centre SQL"],
    JULY25: ["Database applications and keys", "Network models and Big Data", "Employee skills record", "Project assignment SQL"],
    FEB25: ["Data, integrity and design", "Hierarchical models and mobile data", "Restaurant order logbook", "Travel booking SQL"],
    JULY24: ["DBMS functions and database design", "Data models and business rules", "Sales invoice normalization", "Electronic voting SQL"],
    JAN24: ["Database concepts and maintenance", "Conceptual models and design", "Employee evaluation report", "Movie database SQL"],
    JULY23: ["File systems and relational tables", "Design activities and mobile databases", "Banquet reservation form", "Loan database SQL"],
    FEB23: ["File systems, relationships and keys", "Initial study and mobile databases", "Boarding pass normalization", "Package delivery SQL"],
  };
  const julyExtracts = [1, 2, 2, 1];
  const guideBySession = new Map(window.ICT450_ERD_CASES.map((item) => [item.session, {
    title: item.title,
    link: `${guideIndex}?case=${item.id}`,
    sources: item.pages.map((file) => `03-erd-guide/${file}`),
  }]));
  guideBySession.set("July 2026", {
    title: "Student Merit Activities",
    link: julyGuide,
    sources: ["03-erd-guide/assets/july-2026-question-5-source.png"],
  });

  const text = (value) => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;")
    .replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;");
  const normal = catalog.searchText;
  let historySnapshot;

  function progressFor(item) {
    let hasDraft = false;
    try {
      if (sqlIds.has(item.id)) {
        hasDraft = Boolean(window.ICT450_STUDY.getItem(`ict450-sql-draft-v1:${item.id}`)?.trim())
          && !window.ICT450_HUB_RESUME.sqlIsFinished(item.id);
      } else if (window.ICT450_NORMALIZATION.cases[item.id]) {
        hasDraft = window.ICT450_HUB_RESUME.hasNormalizationDraft(item.id);
      }
    } catch { /* Examination browsing is available without local storage. */ }
    const reviewed = historySnapshot.reviewed.includes(item.id);
    const checked = historySnapshot.sqlAttempted.includes(item.id);
    return [
      ...(hasDraft ? [["draft","In progress"]] : []),
      ...(checked ? [["checked","SQL checked"]] : []),
      ...(reviewed ? [["reviewed","Reviewed"]] : []),
    ];
  }

  function groupsFor(paper) {
    const guide = guideBySession.get(paper.session);
    const paperItems = practice.practice.filter((item) => item.session === paper.session);
    return [1,2,3,4,5].map((number) => {
      const groupId = `${paper.id}-Q${number}`;
      const questionGuide = number === 5 ? guide : undefined;
      const items = questionGuide ? catalog.erdParts(paper) : paperItems.filter((item) => item.parentId === groupId);
      const shortTitle = questionGuide?.title || overviewTitles[paper.id]?.[number - 1];
      const title = (paper.id === "JULY26" ? shortTitle : items[0]?.topic) || shortTitle || `Question ${number}`;
      const marks = items.length ? items.reduce((total,item) => total + item.marks, 0) : null;
      return {number, title, shortTitle:shortTitle || title, guide:questionGuide, marks, items};
    });
  }

  function selectGroups(paper, groups, filters) {
    const words = normal(filters.get("q") || "").split(" ").filter(Boolean);
    const chapter = Number(filters.get("topic"));
    const status = filters.get("progress");
    return groups.map((group) => {
      const groupText = normal(`${paper.session} question ${group.number} q${group.number} ${group.title} ${group.shortTitle}`);
      if (!group.items.length) {
        return !chapter && !status && words.every((word) => groupText.includes(word)) ? group : null;
      }
      const items = group.items.filter((item) => {
        if (chapter && !item.chapters.includes(chapter)) return false;
        if (status && !progressFor(item).some(([key]) => key === status)) return false;
        const content = normal(`${groupText} ${catalog.ref(item.id)} ${item.id} ${item.prompt} ${item.context || ""}`);
        return words.every((word) => content.includes(word));
      });
      return items.length ? {...group, items} : null;
    }).filter(Boolean);
  }

  const link = (label, href, primary = false, newTab = false) =>
    `<a class="${primary ? "primary-action" : "secondary-action"}" href="${text(href)}"${newTab ? ' target="_blank" rel="noopener"' : ""}>${text(label)}</a>`;

  function renderIndex() {
    host.innerHTML = `
      <div class="exam-index-heading"><h1>Past exams</h1><span>${catalog.papers.length} papers</span></div>
      <div class="chapter-grid exam-paper-grid">${catalog.papers.map((paper) => `
        <article class="exam-card">
          <div class="exam-sitting"><h2>${text(paper.session)}</h2>
            ${paper.paperAndGuide ? '<span>Q1–Q4 in PDF only</span>' : ""}</div>
          <a class="exam-paper-link" href="${catalog.route(paper)}" aria-label="Questions · ${text(paper.session)}">Questions <span class="study-icon icon-arrow" aria-hidden="true"></span></a>
          <a class="secondary-action exam-pdf-link" href="${catalog.pdf(paper)}" aria-label="Paper PDF · ${text(paper.session)}" target="_blank" rel="noopener"><span class="study-icon icon-paper" aria-hidden="true"></span>Paper PDF</a>
        </article>`).join("")}</div>
      <p class="exam-index-note">Each paper includes a worked ERD guide for Q5.</p>`;
  }

  const positionKey = (paper, params) => "ict450-exam-scroll:" + catalog.route(paper, "", params);
  function rememberPosition(paper, params) {
    try { sessionStorage.setItem(positionKey(paper,params), String(window.scrollY)); } catch { /* List position is optional. */ }
  }
  function savedPosition(paper, params) {
    try { return Number(sessionStorage.getItem(positionKey(paper,params))) || 0; } catch { return 0; }
  }

  const groupRoute = (paper, group, params) => catalog.route(paper,`${paper.id}-Q${group.number}`,params);

  function partRows(paper, group, params) {
    return `<ul class="exam-parts">${group.items.map((item) => `<li><a href="${text(catalog.route(paper,item.id,params))}" data-exam-part>
      <strong>${catalog.ref(item.id)}</strong><span>${text(item.prompt)}</span>
      <small>${item.marks} marks${progressFor(item).map(([,label]) => " · " + label).join("")}</small></a></li>`).join("")}</ul>`;
  }

  function overviewRow(paper, group, params) {
    const pdfOnly = !group.items.length;
    const hasDraft = group.items.some((item) => progressFor(item).some(([status]) => status === "draft"));
    const href = pdfOnly ? catalog.pdf(paper,group.number) : groupRoute(paper,group,params);
    return `<article class="exam-group exam-overview-row">
      <h2><a href="${text(href)}"${pdfOnly ? ` target="_blank" rel="noopener" aria-label="Read Question ${group.number} (PDF)"` : " data-exam-part"}>
        <span class="exam-row-id">Q${group.number}</span>
        <span class="exam-row-title">${text(pdfOnly ? "Read in the paper" : group.shortTitle)}</span>
        <span class="exam-row-marks">${pdfOnly ? "PDF" : `${group.marks} marks`}</span>
        ${hasDraft ? '<span class="exam-row-progress">In progress</span>' : ""}
        <span class="exam-row-arrow" aria-hidden="true">›</span>
      </a></h2>
    </article>`;
  }

  function renderPaper(paper, groups, params) {
    const pdfLink = link("Open full paper (PDF)",catalog.pdf(paper),false,true);
    const total = groups.every((group) => group.marks !== null) ? groups.reduce((marks,group) => marks + group.marks, 0) : null;
    host.innerHTML = `
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#exams">Past exams</a><span>${text(paper.session)}</span></nav>
      <div class="exam-paper">
      <div class="exam-heading">
        <div><h1>${text(paper.session)}</h1><p>${groups.length} questions${total === null ? "" : ` · ${total} marks`}</p>
          ${paper.paperAndGuide ? '<p class="exam-coverage">Questions 1–4 are in the PDF. Question 5 includes a worked ERD guide.</p>' : ""}</div>
      </div>
      <div class="exam-paper-pdf">${pdfLink}</div>
      <div class="exam-filter-panel">
      <button class="secondary-action exam-filter-toggle" type="button" aria-expanded="false" aria-controls="examFilters">Search and filter this paper</button>
      <form class="exam-filters" id="examFilters" role="search" aria-label="Filter this paper">
        <label>Find a question<input type="search" name="q" maxlength="140" placeholder="Question number, topic or case"></label>
        <label>Chapter<select name="topic"><option value="">All chapters</option>
          ${revision.chapters.map((entry) => `<option value="${entry.number}">${entry.number}. ${text(entry.title)}</option>`).join("")}
        </select></label>
        <label>Progress<select name="progress"><option value="">All progress</option><option value="draft">In progress</option><option value="checked">SQL checked</option><option value="reviewed">Reviewed</option></select></label>
        <button class="secondary-action" type="reset">Clear filters</button>
      </form></div>
      <p id="examCount" role="status"></p>
      <div id="examQuestions" class="exam-questions"></div></div>`;
    const form = host.querySelector("#examFilters");
    const filterToggle = host.querySelector(".exam-filter-toggle");
    filterToggle.addEventListener("click", () => {
      const open = filterToggle.getAttribute("aria-expanded") !== "true";
      filterToggle.setAttribute("aria-expanded", String(open));
      if (open) form.elements.q.focus();
    });
    for (const [name,value] of params) form.elements[name].value = value;
    let active = params;

    function renderRows() {
      historySnapshot = window.ICT450_PRACTICE_HISTORY.snapshot();
      const matching = selectGroups(paper, groups, active);
      const compact = !active.size;
      const count = host.querySelector("#examCount");
      count.classList.toggle("visually-hidden",compact);
      count.textContent = `${matching.length} of ${groups.length} questions`;
      filterToggle.textContent = "Search and filter this paper"
        + (active.size ? ` (${active.size} active)` : "");
      host.querySelector("#examQuestions").innerHTML = matching.map((group) => {
        if (compact || !group.items.length) return overviewRow(paper,group,active);
        const headingHref = groupRoute(paper,group,active);
        return `<article class="exam-group">
          <header><div><span>Question ${group.number}</span><h2><a href="${text(headingHref)}" data-exam-part>${text(group.shortTitle)}</a></h2></div>
          <span class="exam-marks">${group.marks} marks</span></header>${partRows(paper,group,active)}
        </article>`;
      }).join("") || '<p class="empty-state">No questions match these filters.</p>';
    }

    function updateFilters() {
      active = catalog.filters(new URLSearchParams(new FormData(form)));
      history.replaceState(null, "", catalog.route(paper, "", active));
      renderRows();
    }
    form.addEventListener("input",updateFilters);
    form.addEventListener("submit",(event) => { event.preventDefault(); updateFilters(); });
    form.addEventListener("reset",(event) => {
      event.preventDefault();
      for (const name of ["q","topic","progress"]) form.elements[name].value = "";
      updateFilters();
    });
    host.querySelector("#examQuestions").addEventListener("click",(event) => {
      if (event.target.closest("[data-exam-part]")) rememberPosition(paper,active);
    });
    renderRows();
    return savedPosition(paper,active);
  }

  function extracts(paper, group) {
    if (group.guide) return group.guide.sources;
    const count = julyExtracts[group.number-1];
    return paper.id === "JULY26" && count
      ? Array.from({length:count},(_,i) => `04-exams/extracts/july26-q${group.number}-${i+1}.jpg`) : [];
  }

  function extractMarkup(paper, group, label = `Show original Question ${group.number} extract`) {
    const pictures = extracts(paper,group);
    return pictures.length ? `<details class="exam-extract"><summary>${label}</summary>
      <div class="exam-extract-images">${pictures.map((uri,i) => `<a href="${text(uri)}" target="_blank" rel="noopener"><img src="${text(uri)}" loading="lazy" alt="Original Question ${group.number}${pictures.length > 1 ? `, sheet ${i+1} of ${pictures.length}` : ""}. Open full size."></a>`).join("")}</div></details>` : "";
  }

  function loadExtractOnOpen() {
    host.querySelector(".exam-extract")?.addEventListener("toggle",(event) => {
      if (event.target.open) event.target.querySelectorAll("img").forEach((image) => { image.loading = "eager"; });
    });
  }

  function guideRoute(group, part, filters, returnToQuestion = false) {
    const base = group.guide.link;
    const isJulyGuide = base === julyGuide;
    const section = part.endsWith("-B")
      ? (isJulyGuide ? "information-outputs" : "exam-answer")
      : (isJulyGuide ? "full-question" : "question");
    const params = new URLSearchParams(filters);
    params.set("exam",part);
    if (returnToQuestion) params.set("return","question");
    return `${base}${base.includes("?") ? "&" : "?"}${params}#${section}`;
  }

  function renderQuestion(paper, group, params) {
    const guideHref = group.guide
      ? guideRoute(group,group.items[0].id,params,true)
      : "";
    const questionSummary = "Use the business rules to draw the ERD and identify two useful information outputs.";
    const partTitles = ["Crow’s Foot ERD", "Information outputs"];
    const partHints = ["Draw the model from the business rules.", "Identify two relevant information outputs."];
    const parts = group.guide ? `<ul class="exam-parts">${group.items.map((item, i) => `<li>
      <a href="${text(catalog.route(paper,item.id,params))}">
        <strong>${catalog.ref(item.id)}</strong><span class="exam-part-label"><b>${partTitles[i]}</b><span>${text(paper.id === "JULY26" ? partHints[i] : item.prompt)}</span></span>
        <small>${item.marks} marks</small>
      </a></li>`).join("")}</ul>` : partRows(paper,group,params);
    host.innerHTML = `
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#exams">Past exams</a><a href="${text(catalog.route(paper,"",params))}" aria-label="Question list · ${text(paper.session)}">${text(paper.session)}</a></nav>
      <div class="exam-question">
        <header class="exam-heading"><div><h1>${text(group.title)}</h1><p>Question ${group.number} · ${group.marks} marks</p></div></header>
        ${group.guide && paper.id === "JULY26" ? `<p class="study-question-intro">${questionSummary}</p>` : ""}
        <section class="exam-detail study-question-source" aria-label="Original question">
          ${link(`Paper · page ${paper.starts[group.number - 1]}`,catalog.pdf(paper,group.number),false,true)}
          ${extractMarkup(paper,group,"Show original question")}
        </section>
        <section class="exam-group exam-part-list" aria-labelledby="paperQuestionParts">
          <h2 class="visually-hidden" id="paperQuestionParts">Question parts</h2>
          ${parts}
        </section>
        ${group.guide ? `<div class="action-row study-guide-action">
          ${paper.id === "JULY26" ? link("Open Crow’s Foot practice board",catalog.july26ErdPractice(params),true) : ""}
          ${link("Open worked ERD guide",guideHref,paper.id !== "JULY26")}
          <span>${paper.id === "JULY26" ? "7 steps · " : ""}Crow’s Foot notation</span>
        </div>` : ""}
      </div>`;
    loadExtractOnOpen();
  }

  function renderPart(paper, groups, group, item, params) {
    const sequence = selectGroups(paper,groups,params).flatMap((entry) => entry.items);
    const current = sequence.findIndex((candidate) => candidate.id === item.id);
    const stepLink = (label, accessibleName, index) => current >= 0 && sequence[index]
      ? `<a class="secondary-action" aria-label="${text(accessibleName)}" href="${text(catalog.route(paper,sequence[index].id,params))}">${label}</a>`
      : `<span class="exam-unavailable" aria-label="${text(accessibleName)}">${label}</span>`;
    const context = new URLSearchParams(params);
    context.set("exam",item.id);
    const view = sqlIds.has(item.id) ? "sql" : "question";
    const practiceHref = `06-interactive-practice/index.html?${context}#${view}/${item.id}`;
    const heading = catalog.ref(item.id);
    const workspace = window.ICT450_NORMALIZATION.cases[item.id];
    const guideHref = group.guide ? guideRoute(group,item.id,params) : "";
    const hasCrowBoard = item.id === "JULY26-Q5-A";
    host.innerHTML = `
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#exams">Past examinations</a><a href="${text(catalog.route(paper,"",params))}">${text(paper.session)}</a>
        <a href="${text(groupRoute(paper,group,params))}">Question ${group.number}</a><span>${heading}</span></nav>
      <div class="exam-heading"><div><h1>${heading} <span class="exam-part-title">${text(group.title)}</span></h1><p>${text(paper.session)} · ${item.marks} marks</p></div></div>
      <section class="exam-detail" aria-labelledby="examQuestionTitle">
        <h2 id="examQuestionTitle">Read the question</h2>
        <p class="exam-question-prompt">${text(item.prompt)}</p>
        <div class="action-row">${link(`Open Question ${group.number} in the paper (PDF)`,catalog.pdf(paper,group.number),false,true)}</div>
        ${extractMarkup(paper,group)}
      </section>
      <section class="exam-detail">
        <h2>${group.guide ? "Work through the ERD" : "Practise this part"}</h2>
        <div class="action-row">
          ${workspace ? link("Open normalization workspace",`${workspace.route}?${context}`,true) : ""}
          ${hasCrowBoard ? link("Open Crow’s Foot practice board",catalog.july26ErdPractice(params),true) : ""}
          ${guideHref ? link("Open worked ERD guide",guideHref,!hasCrowBoard)
            : link(sqlIds.has(item.id) ? "Open in SQL Workshop" : "Open in Practice bank",practiceHref,!workspace)}
        </div>
        ${progressFor(item).length ? `<p class="exam-progress">${progressFor(item).map(([,label]) => label).join(" · ")}</p>` : ""}
      </section>
      <nav class="exam-navigation" aria-label="Question navigation">
        ${stepLink("‹ Previous", "Previous question part", current-1)}
        ${link("Question list",catalog.route(paper,"",params))}
        ${stepLink("Next ›", "Next question part", current+1)}
      </nav>`;
    loadExtractOnOpen();
  }

  function render(hash) {
    historySnapshot = window.ICT450_PRACTICE_HISTORY.snapshot();
    const [path, query] = hash.split("?",2);
    const [, paperId, itemId] = path.split("/");
    const paper = catalog.byId(paperId);
    if (!paper) { renderIndex(); return 0; }
    const groups = groupsFor(paper);
    const params = catalog.filters(new URLSearchParams(query));
    const group = groups.find((entry) => entry.items.some((item) => item.id === itemId));
    if (group) {
      renderPart(paper,groups,group,group.items.find((item) => item.id === itemId),params);
      return 0;
    }
    const parent = groups.find((entry) => entry.items.length && itemId === `${paper.id}-Q${entry.number}`);
    if (parent) {
      renderQuestion(paper,parent,params);
      return 0;
    }
    return renderPaper(paper,groups,params);
  }

  window.ICT450_EXAM_LIBRARY = { render };
})();
