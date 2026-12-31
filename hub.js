(() => {
  "use strict";
  const RELEASE = "v2";
  const $ = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
  const revision = window.ICT450_REVISION_DATA;
  const practice = window.ICT450_PRACTICE_DATA;
  const resume = window.ICT450_HUB_RESUME;
  const study = window.ICT450_STUDY;
  const normalization = window.ICT450_NORMALIZATION;
  const normalizationRoutes = new Map(Object.entries(normalization.cases).map(([id,exercise]) => [exercise.route.slice(1),id]));
  const uFuture = "https://ufuture.uitm.edu.my/home/";
  const practiceStudio = "06-interactive-practice/index.html";
  const revisionPage = "08-revision/index.html";

  const mainReferences = [
    {id:"CHAPTER-SLIDES",title:"Lecture Notes",description:"Find the official chapter slides in your ICT450 course on UFuture.",href:"#lecture-notes",format:"Main reference",action:"Browse lecture notes"},
  ];

  const additionalNotes = [
    {id:"TEXTBOOK",title:"Database Systems: Design, Implementation, & Management",meta:"Cengage Learning · 13th edition",description:"Use the prescribed textbook for deeper explanations, extended examples and supporting reading.",format:"Textbook",availability:"Use the prescribed textbook copy"},
    {id:"GUIDE-NORM",title:"Normalization: UNF to 3NF",meta:"Beginner study guide",description:"Colour-guided worked example with relations, dependencies, decomposition and reconstruction checks.",href:"03-study-guides/Normalization%20Guide%20-%20From%20UNF%20to%203NF.html",format:"Interactive HTML",secondary:{label:"PDF",href:"03-study-guides/Normalization%20Guide%20-%20From%20UNF%20to%203NF.pdf"}},
    {id:"GUIDE-SQL",title:"Writing SQL in Microsoft Access",meta:"Main SQL reference",description:"Access-specific DDL, DML, dates, wildcards, joins, grouping, subqueries and safe action queries.",href:"03-sql-guide/A%20Beginner's%20Guide%20to%20Writing%20SQL%20in%20Microsoft%20Access.html",format:"Interactive HTML",secondary:{label:"PDF",href:"03-sql-guide/A%20Beginner's%20Guide%20to%20Writing%20SQL%20in%20Microsoft%20Access.pdf"}},
    {id:"GUIDE-ERD",title:"Past Examination ERD Worked Examples",meta:"Nine Question 5 cases",description:"Study each question, highlight its business rules and build the Crow's Foot model step by step.",href:"03-erd-guide/past-examination-erd.html",format:"Interactive HTML"},
  ];

  const interactiveTools = [
    {id:"GUIDE-PRACTICE",title:"ICT450 Practice Studio",meta:"108 question parts",description:"Search the question bank, write SQL, and use nine interactive ERD builders with their own question extracts.",href:"06-interactive-practice/index.html",format:"Interactive tool"},
    {id:"GUIDE-RECALL",title:"Chapter Quizzes and Flashcards",meta:"96 activities · 160 cards",description:"Complete formal chapter quizzes, study focused memory cards and keep separate local progress signals.",href:"08-revision/index.html",format:"Interactive tool"},
  ];
  const studyMaterials = [...mainReferences, ...additionalNotes, ...interactiveTools];

  const exam = window.ICT450_EXAM_PAPERS;
  const julyPaper = exam.pdf(exam.byId("JULY26"));
  const sqlIds = new Set(practice.sql.map((item) => item.id));
  const skills = {
    1: {outcome:"Explain why organisations use a DBMS and distinguish data from information.", terms:"dbms metadata file processing database management system"},
    2: {outcome:"Compare data models and use business rules to describe a system.", terms:"business rules conceptual logical physical external schema data model OODM"},
    3: {outcome:"Identify primary and foreign keys and explain how they enforce integrity.", terms:"pk fk primary key foreign key referential integrity entity integrity relational schema data dictionary"},
    4: {outcome:"Extract entities and relationships from business rules and read the minimum and maximum at each end.", terms:"erd chen crow's foot participation bridge entity cardinality connectivity recursive relationship pk fk foreign key", guide:"GUIDE-ERD", actions:[["Open ERD exercise library", practiceStudio+"#erd"]]},
    5: {outcome:"Identify dependencies and decompose a relation into 3NF. Check that the original records can be reconstructed.", terms:"normalisation normalization unf 1nf 2nf 3nf functional partial transitive dependency repeating groups Lab 6 Sarah", guide:"GUIDE-NORM",
      actions:[["Practise with Sarah’s record", "#normalization"], ["Open Figure 1 in the July 2026 paper", julyPaper+"#page=3"]]},
    6: {outcome:"Describe the stages of the database life cycle and compare approaches to database design.", terms:"sdlc dblc systems development database life cycle top-down bottom-up"},
    7: {outcome:"Write Microsoft Access SQL for table definitions, data changes and retrieval queries.", terms:"ddl dml create alter drop insert update delete select join query queries subquery group by having access fk foreign key", guide:"GUIDE-SQL",
      actions:[["Open SQL Workshop", practiceStudio+"#sql"], ["Handwritten SQL practice", "#assessment-prep"]]},
    8: {outcome:"Explain current database uses and the data-management issues they introduce.", terms:"current trends issues big data nosql mobile multimedia databases"},
  };
  const erdCases = [...window.ICT450_ERD_CASES, {title:"Student Merit Activities",session:"July 2026"}];
  const erdExercises = resume.boards;

  function resourceCard(item) {
    const actions = item.href
      ? `<div class="card-actions"><a class="primary-action" href="${escapeHtml(item.href)}">${item.action || "Open"}</a>${item.secondary ? `<a class="secondary-action" href="${item.secondary.href}" target="_blank" rel="noopener">${escapeHtml(item.secondary.label)}</a>` : ""}</div>`
      : `<p class="availability-note">${escapeHtml(item.availability)}</p>`;
    return `<article class="resource-card"><h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.description)}</p>${actions}</article>`;
  }

  function renderResources() {
    $("mainReferenceGrid").innerHTML = mainReferences.map(resourceCard).join("");
    $("additionalNotesGrid").innerHTML = additionalNotes.map(resourceCard).join("");
    $("interactiveToolsGrid").innerHTML = interactiveTools.map(resourceCard).join("");
  }

  function questionLink(id) {
    return `${practiceStudio}#${sqlIds.has(id) ? "sql" : "question"}/${id}`;
  }

  function renderHome() {
    const latest = resume.latest();
    const reviewCount = resume.reviewCount();
    $("homeStart").hidden = !latest;
    if (latest) {
      const stage = latest.stage;
      $("startTitle").textContent = stage ? `Continue at ${stage}` : "Continue studying";
      $("startCopy").textContent = stage ? latest.title : `${latest.title} · ${latest.detail}`;
      $("startAction").href = latest.href;
    }
    $("reviewShortcut").href = revisionPage + (reviewCount ? "?review=1" : "?view=activities");
    $("reviewShortcut").hidden = reviewCount === 0;
    $("reviewShortcut").textContent = `Review mistakes (${reviewCount})`;
  }

  function renderChapterList() {
    const cues = [
      "Data, information and the DBMS", "Business rules and abstraction", "Keys, tables and integrity",
      "Entities, relationships and ERDs", "Dependencies and 1NF to 3NF", "Design stages and the DBLC",
      "Access queries, DDL and DML", "Big Data, NoSQL and mobile data",
    ];
    $("chapterGrid").innerHTML = revision.chapters.map((entry) =>
      `<a class="chapter-tile" href="#chapter-${entry.number}">
        <span class="chapter-symbol"><span class="study-icon icon-${entry.number}" aria-hidden="true"></span></span>
        <span class="chapter-number">Chapter ${String(entry.number).padStart(2,"0")}</span>
        <span class="study-icon icon-arrow chapter-arrow" aria-hidden="true"></span>
        <div class="chapter-card-copy"><h3>${escapeHtml(entry.title)}</h3><p>${cues[entry.number - 1]}</p></div>
      </a>`).join("");
  }

  const action = (label, href, primary = false) =>
    `<a class="${primary ? "primary-action" : "secondary-action"}" href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;

  function normalizationExample() {
    return `<section class="study-panel" aria-labelledby="chapterExample">
      <p class="chapter-number">July 2026 · Q3(c) · Figure 1</p>
      <h2 id="chapterExample">Why does Q1 appear twice?</h2>
      <details class="chapter-example" ${matchMedia("(min-width: 680px)").matches ? "open" : ""}>
        <summary><span class="example-open">See both results</span><span class="example-close">Hide results</span></summary>
        <p>Sarah took Quiz 1 (Q1) in two courses.</p>
        <table class="chapter-example-table">
          <caption class="visually-hidden">Two Quiz 1 results from Figure 1</caption>
          <thead><tr><th scope="col">Course code</th><th scope="col">Assessment code</th><th scope="col">Marks</th></tr></thead>
          <tbody>${normalization.cases["JULY26-Q3-C"].figureRows.slice(0, 2).map(([assessment, , marks, course]) =>
            `<tr><th scope="row">${escapeHtml(course.split(" - ")[0])}</th><td>${escapeHtml(assessment.split(" - ")[0])}</td><td>${escapeHtml(marks)}</td></tr>`).join("")}</tbody>
        </table>
        <p class="chapter-example-key">The course code and assessment code together identify one result in this record.</p>
      </details>
    </section>`;
  }

  function renderChapter(number) {
    const entry = revision.chapters.find((chapter) => chapter.number === number);
    const skill = skills[number];
    const guide = additionalNotes.find((item) => item.id === skill.guide);
    const isNormalization = number === 5;
    const related = guide ? [[isNormalization ? "Normalization guide" : guide.title, guide.href]] : [];
    const quizAndCards = [
      ["Open chapter quiz", `${revisionPage}?quiz=${number}`],
      ["Set up chapter flashcards", `${revisionPage}?flashcards=${number}`],
    ];
    const bank = `${practiceStudio}?chapter=${number}`;
    if (isNormalization) {
      related.push(["Practise with Sarah’s performance record", "#normalization"],
        ["Practise independently with the July 2025 employee skills record", normalization.cases["JULY25-Q3-C"].route],
        ...quizAndCards, ["Browse past questions", bank]);
    } else {
      related.push(...(skill.actions || []));
      if (practice.practice.some((item) => item.chapters.includes(number))) related.push(["Browse chapter questions", bank]);
      related.push(...quizAndCards);
    }
    const officialCopy = isNormalization
      ? "In ICT450 on UFuture, open the Chapter 5 slides under Lecture Notes and <strong>Lab 6 – Normalize to Third Normal Form</strong> under Lab Notes."
      : `Open ICT450 on UFuture and choose the Chapter ${number} slides.`;
    const notes = guide?.description || "Use the prescribed Database Systems textbook for more examples and explanations.";

    $("chapterPage").innerHTML = `
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#lecture-notes"><span aria-hidden="true">←</span> Lecture Notes</a></nav>
      <header class="chapter-official">
        <div class="chapter-heading"><span class="chapter-symbol"><span class="study-icon icon-${number}" aria-hidden="true"></span></span>
          <div><p class="chapter-number">Chapter ${String(number).padStart(2, "0")}</p><h1>${escapeHtml(entry.title)}</h1></div></div>
        <p>${officialCopy}</p>
        ${action(isNormalization ? "Open UFuture" : "Open UFuture · sign in", uFuture, true)}
      </header>
      <div class="chapter-study">
        ${isNormalization ? normalizationExample() : `
          <section class="study-panel chapter-study-focus" aria-labelledby="chapterFocus">
            <h2 id="chapterFocus">Study focus</h2>
            <p>${escapeHtml(skill.outcome)}</p>
            <div class="chapter-support">
              <h3>Additional notes</h3>
              <p>${escapeHtml(notes)}</p>
            </div>
          </section>`}
        <section class="study-panel" aria-labelledby="relatedChapter">
          <h2 id="relatedChapter">Study and practise</h2>
          <ul class="study-link-list">
            ${related.map(([label, href]) => `<li><a href="${escapeHtml(href)}"><span>${escapeHtml(label)}</span><span class="study-icon icon-arrow" aria-hidden="true"></span></a></li>`).join("")}
          </ul>
          ${guide?.secondary ? `<a class="study-text-link" href="${escapeHtml(guide.secondary.href)}">Download guide PDF</a>` : ""}
        </section>
      </div>`;
  }

  const workingByCase = new Map();
  function renderNormalization(caseId) {
    const exercise = normalization.cases[caseId];
    const {stages,figureFields,figureRows,figureLabel} = exercise;
    const isGuided = caseId === "JULY26-Q3-C";
    const paper = exam.byId(caseId.split("-")[0]);
    let workingInTab = workingByCase.get(caseId);
    let saved = workingInTab || resume.readNormalization(caseId);
    let stage = stages.includes(saved.stage) ? saved.stage : stages[0];
    const returnParams = new URLSearchParams(location.hash.split("?")[1]);
    const returnHref = exam.backToExam(caseId,returnParams,"");
    const figureTable = (columns, rows, caption) => `
      <div class="figure-table-wrap" tabindex="0" role="region" aria-label="${caption}, scroll for all columns">
        <table><caption>${caption}</caption>
          <thead><tr>${columns.map((field) => `<th scope="col">${escapeHtml(field)}</th>`).join("")}</tr></thead>
          <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>`;
    $("chapterPage").innerHTML = `
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#lecture-notes">Lecture Notes</a><a href="#chapter-5">Normalization</a>
        ${returnHref ? `<a href="${escapeHtml(returnHref.slice("index.html".length))}">Return to exam question</a>` : ""}</nav>
      <h1>${escapeHtml(exercise.title)}</h1>
      <p class="chapter-outcome">${paper.session} · Question 3(c) · 11 marks</p>
      <div class="normalization-layout normalization-workspace">
        <details class="normalization-source">
          <summary>Show ${figureLabel}</summary>
          <div class="normalization-figure">
          <a class="figure-link" href="${exercise.image}" target="_blank" rel="noopener">
            <img src="${exercise.image}" width="${exercise.width}" height="${exercise.height}" loading="lazy" alt="${figureLabel}, ${escapeHtml(exercise.title)}. Open the full-size image.">
          </a>
          <details class="figure-text">
            <summary>Read ${figureLabel} as a table</summary>
            <p>${escapeHtml(exercise.figureNote)}</p>
            ${figureTable(figureFields,figureRows,escapeHtml(exercise.figureCaption))}
          </details>
          <p>${escapeHtml(exercise.businessRule)}</p>
          <div class="action-row">
            ${action("Read the exam question", exam.pdf(paper,3))}
            ${action("Question 3(a)",exam.route(paper,`${paper.id}-Q3-A`,returnParams))}
            ${action("Question 3(b)",exam.route(paper,`${paper.id}-Q3-B`,returnParams))}
          </div>
          </div>
        </details>
        <section class="normalization-work" aria-labelledby="normalizationEditor">
          <h2 id="normalizationEditor">Build and check your relations</h2>
          <label for="workStage">Current stage</label>
          <select id="workStage">${stages.map((name) => `<option ${name === stage ? "selected" : ""}>${name}</option>`).join("")}</select>
          <ul class="normalization-stages" style="--stage-count:${stages.length}" aria-label="Stage checks"></ul>
          <p id="stagePrompt"></p>
          <label for="relationDraft">Relations</label>
          <p class="relation-help" id="relationHelp">Write one relation per line, with a comma between fields. Use <code>PK</code>, <code>FK1</code> or <code>PK/FK1</code> before a key field. For a composite key, mark both fields.</p>
          <p class="relation-example"><code>MEMBER(PK MemberID, MemberName, FK1 TeamID)</code></p>
          <textarea id="relationDraft" rows="6" maxlength="4000" spellcheck="false" aria-describedby="stagePrompt relationHelp"></textarea>
          <label id="uniqueNamesOption" class="normalization-option" hidden><input id="uniqueLecturerNames" type="checkbox"> Assume lecturer names uniquely identify lecturers.</label>
          <div class="action-row"><button class="primary-action" type="button" id="checkStage">Check stage</button></div>
          <p id="schemaStatus" class="normalization-status" role="status"></p>
          <div id="stageFeedback"></div>
          <details class="normalization-notes" id="workingNotes">
            <summary>Your working notes</summary>
            <label for="workDraft">Dependencies, keys and relations</label>
            <textarea id="workDraft" rows="6" aria-describedby="workStatus" placeholder="Write your working here…"></textarea>
            <p id="workStatus" role="status"></p>
            <div class="action-row"><button class="secondary-action" id="finishWorking" type="button">Finish working notes</button></div>
          </details>
          <div class="action-row normalization-model">${action("Compare with the model", returnHref
              ? `${practiceStudio}?${exam.sourceParams(caseId, returnParams)}#question/${caseId}`
              : questionLink(caseId))}
            ${isGuided ? action("Try July 2025 independently",normalization.cases["JULY25-Q3-C"].route)
              : action("Study the July 2026 case",normalization.cases["JULY26-Q3-C"].route)}
          </div>
        </section>
      </div>`;

    const notes = $("workDraft");
    const draft = $("relationDraft");
    const uniqueNames = $("uniqueLecturerNames");
    const feedback = $("stageFeedback");
    const stageStatus = {pass:"Passed", review:"Review", draft:"Draft"};
    notes.value = typeof saved.working === "string" ? saved.working : "";
    notes.closest("details").open = Boolean(notes.value.trim());

    function save(changes) {
      const {entry, persisted} = resume.saveNormalization(caseId,changes,returnParams,workingInTab);
      saved = entry;
      workingInTab = persisted ? undefined : entry;
      if (persisted) workingByCase.delete(caseId);
      else workingByCase.set(caseId,entry);
    }

    function updateStatus() {
      const storageMessage = "Browser storage is unavailable. Copy your work before closing or reloading.";
      $("workStatus").textContent = workingInTab ? storageMessage : saved.finished
        ? "Working notes marked finished. Edit them to continue." : "Working notes save in this browser.";
      $("schemaStatus").textContent = workingInTab ? storageMessage : "Relation drafts save separately for each stage in this browser.";
      $("finishWorking").disabled = Boolean(saved.finished) || !notes.value.trim();
      $("chapterPage").querySelector(".normalization-stages").innerHTML = stages.map((name) => {
        const state = saved.checks?.[name] || (saved.schemas?.[name]?.trim() ? "draft" : "");
        return `<li class="normalization-stage" data-state="${stageStatus[state] ? state : ""}"${name === stage ? ' aria-current="step"' : ""}>
          <strong>${name}</strong><span>${stageStatus[state] || "Empty"}</span></li>`;
      }).join("");
    }

    function showResult(result) {
      const passed = result.problems.length === 0;
      const skillIndex = result.fields.indexOf("SkillID");
      const rows = result.rows.map((row) => row.map((value,i) =>
        value ?? (result.fields[i] === "CompletionDate" && row[skillIndex] ? "NULL" : "—")));
      feedback.innerHTML = passed
        ? `<div class="normalization-feedback is-pass">
            <h3>${stage} check passed</h3><p>${escapeHtml(result.summary)}</p>
            ${result.note ? `<p>${escapeHtml(result.note)}</p>` : ""}
            <details><summary>View reconstructed records</summary>${figureTable(result.fields,rows,"Reconstructed records")}</details>
          </div>`
        : `<div class="normalization-feedback"><h3>Review ${stage}</h3><ul>${result.problems.map((problem) => `<li>${escapeHtml(problem)}</li>`).join("")}</ul></div>`;
      if (!workingInTab) $("schemaStatus").textContent = passed ? `${stage} check passed. Draft saved.` : `${stage} checked. See what to revise below.`;
    }

    function loadStage() {
      draft.value = typeof saved.schemas?.[stage] === "string" ? saved.schemas[stage] : "";
      uniqueNames.checked = Boolean(saved.uniqueNames);
      $("uniqueNamesOption").hidden = !exercise.supportsUniqueNames || stage !== "3NF";
      $("stagePrompt").textContent = exercise.prompts[stage];
      $("checkStage").textContent = `Check ${stage}`;
      feedback.textContent = "";
      updateStatus();
      if (saved.checks?.[stage]) showResult(normalization.check(stage,draft.value,uniqueNames.checked,caseId));
    }

    loadStage();
    $("workStage").addEventListener("change", () => {
      stage = $("workStage").value;
      save({stage});
      loadStage();
    });
    draft.addEventListener("input", () => {
      save({stage, schemas:{[stage]:draft.value}, checks:{[stage]:null}});
      feedback.textContent = "";
      updateStatus();
    });
    uniqueNames.addEventListener("change", () => {
      save({stage, uniqueNames:uniqueNames.checked, checks:{"3NF":null}});
      feedback.textContent = "";
      updateStatus();
    });
    $("checkStage").addEventListener("click", () => {
      const result = normalization.check(stage,draft.value,uniqueNames.checked,caseId);
      if (draft.value.trim()) study.recordAttempt("normalization",caseId,exercise.title,
        `${stage} · ${result.problems.length ? "Review relations" : "Passed"}`);
      save({stage, schemas:{[stage]:draft.value}, checks:{[stage]:result.problems.length ? "review" : "pass"}});
      updateStatus();
      showResult(result);
    });
    notes.addEventListener("input", () => {
      save({stage, working:notes.value, finished:false});
      updateStatus();
    });
    $("finishWorking").addEventListener("click", () => {
      save({stage, working:notes.value, finished:true});
      updateStatus();
    });
    $("chapterPage").querySelector(".normalization-model a").addEventListener("click", () =>
      study.recordHelp("normalization",caseId,exercise.title,"Model comparison opened"));
  }

  const searchCatalog = [
    ...revision.chapters.map((entry) => ({title:`Chapter ${entry.number} · ${entry.title}`, label:"Chapter", detail:entry.summary,
      href:`#chapter-${entry.number}`, terms:skills[entry.number].terms})),
    ...studyMaterials.map((item) => ({title:item.title, label:item.format, detail:item.description, href:item.href || "#materials", terms:item.id})),
    {title:"Assessment preparation", label:"Assessment practice", detail:"Handwritten SQL papers, student answer booklet and group project checklist.", href:"#assessment-prep", terms:"equipment loans bakery orders trail maintenance lab test UFuture"},
    {title:"Lab 6 · Normalize to Third Normal Form", label:"Lab notes · UFuture sign-in", detail:"Open Chapter 5 for the UFuture route and normalization practice.", href:"#chapter-5", terms:"lab six normalization 3nf"},
    {title:"Sarah’s performance record · Normalization workspace", label:"Normalization practice", detail:"July 2026 · Question 3(c)", href:"#normalization", terms:"july26 q3 a b c q3c figure 1 normalization 2nf 3nf sarah working notes"},
    {title:"Employee skills record · Normalization workspace", label:"Independent practice", detail:"July 2025 · Question 3(c)", href:normalization.cases["JULY25-Q3-C"].route, terms:"july25 employee skills staff certification table 3 1nf 2nf 3nf"},
    ...exam.papers.map((paper) => ({title:paper.session, label:"Examination sitting", href:exam.route(paper), terms:paper.id})),
    ...erdCases.map((item) => {
      const paper = exam.papers.find((entry) => entry.session === item.session);
      return exam.erdParts(paper).map((part) => ({
        title:`${paper.session} · ${exam.ref(part.id)}`,
        label:"Worked ERD guide", detail:item.title,
        href:exam.route(paper,part.id), exactId:part.id,
        terms:`${part.id} q5 erd crow's foot ${part.prompt}`,
      }));
    }).flat(),
    ...erdExercises.map(([title, file, notation, terms]) => ({title, label:`ERD exercise · ${notation}`, href:`06-interactive-practice/erd-exercises/${file}.html`, terms})),
    ...practice.practice.map((item) => ({title:`${item.session} · ${exam.ref(item.id)}`, label:sqlIds.has(item.id) ? "SQL exercise" : "Practice question",
      detail:item.topic, href:exam.route(exam.byId(item.id.split("-")[0]),item.id), exactId:item.id, terms:`${item.id} ${item.prompt}`})),
  ];

  const searchable = exam.searchText;
  function renderSearch(query) {
    const value = searchable(query);
    const words = value.split(" ").filter(Boolean);
    const synonyms = {fk:"foreign key", pk:"primary key", erd:"entity relationship diagram", normalisation:"normalization"};
    const results = value ? searchCatalog.map((item) => {
      const title = searchable(item.title);
      const haystack = searchable(`${item.title} ${item.label} ${item.detail || ""} ${item.terms || ""}`);
      if (!words.every((word) => haystack.includes(word) || (synonyms[word] && haystack.includes(synonyms[word])))) return null;
      const exact = title === value || (item.exactId && searchable(item.exactId) === value);
      return {item, rank:(exact ? 8 : title.includes(value) ? 2 : 0) + (words.every((word) => title.includes(word)) ? 1 : 0)};
    }).filter(Boolean).sort((a,b) => b.rank-a.rank).map(({item}) => item) : [];
    $("searchHeading").textContent = results.length ? `${results.length} result${results.length === 1 ? "" : "s"} for “${query}”` : `No results for “${query}”. Try a case name, “Lab 6” or an exam question.`;
    $("searchResults").innerHTML = results.map((item) => `<li><a href="${escapeHtml(item.href)}"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.label)}</span>
      ${item.detail ? `<p>${escapeHtml(item.detail)}</p>` : ""}</a></li>`).join("");
  }

  function show(view, activeMenu = view) {
    document.querySelectorAll("[data-view]").forEach((panel) => panel.classList.toggle("is-visible", panel.dataset.view === view));
    document.querySelectorAll("[data-route]").forEach((link) => {
      const active = link.dataset.route === activeMenu;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    document.body.dataset.studyView = view;
  }

  function placeSearch(slot, open = true) {
    const form = $("hubSearch");
    const input = $("globalSearch");
    const destination = $(slot);
    const active = document.activeElement === input;
    if (form.parentElement !== destination) destination.append(form);
    form.hidden = !open;
    $("searchButton").setAttribute("aria-expanded", String(slot === "headerSearchSlot" && open));
    if (active && open && document.activeElement !== input) input.focus({preventScroll:true});
  }

  function route(keepHeaderSearch = false) {
    const hash = location.hash.slice(1);
    if (hash === "hub-main") return;
    if (hash.startsWith("search/")) {
      let query;
      try { query = decodeURIComponent(hash.slice(7)); } catch { query = ""; }
      $("globalSearch").value = query;
      renderSearch(query);
      show("search");
      placeSearch("resultSearchSlot");
      return;
    }
    placeSearch("headerSearchSlot", keepHeaderSearch === true);
    $("globalSearch").value = "";
    if (/^chapter-[1-8]$/.test(hash)) {
      renderChapter(Number(hash.slice(-1)));
      show("chapter", "chapters");
    } else if (normalizationRoutes.has(hash.split("?",1)[0])) {
      renderNormalization(normalizationRoutes.get(hash.split("?",1)[0]));
      show("chapter", "chapters");
    } else if (["materials","guides"].includes(hash)) {
      show("materials");
    } else if (hash === "assessment-prep") {
      show("assessment-prep", "materials");
    } else if (hash === "progress" || hash === "session-ended") {
      window.ICT450_PROGRESS.render(hash === "session-ended");
      show("progress");
    } else if (hash === "exams" || hash.startsWith("exam/")) {
      const top = window.ICT450_EXAM_LIBRARY.render(hash);
      show("exams");
      window.scrollTo({top,behavior:"instant"});
      return;
    } else {
      renderHome();
      show("chapters");
      placeSearch("librarySearchSlot");
      if (hash === "search") $("globalSearch").focus({preventScroll:true});
    }
    window.scrollTo({top:0,behavior:"instant"});
  }

  function bind() {
    let beforeSearch = "#home";
    $("searchButton").addEventListener("click", () => {
      const open = $("hubSearch").hidden;
      placeSearch("headerSearchSlot", open);
      if (open) $("globalSearch").focus();
    });
    function closeSearch() {
      if (location.hash.startsWith("#search/")) {
        history.replaceState(null, "", beforeSearch);
        route();
      } else placeSearch("headerSearchSlot", false);
      const control = $("searchButton").getClientRects().length ? $("searchButton") : $("globalSearch");
      control.focus({preventScroll:true});
    }
    $("closeSearch").addEventListener("click", closeSearch);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && $("hubSearch").parentElement !== $("librarySearchSlot")
          && !$("hubSearch").hidden && $("hubSearch").contains(document.activeElement)) {
        closeSearch();
        event.preventDefault();
      }
    });
    document.addEventListener("click", (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (link?.classList.contains("skip-link")) {
        event.preventDefault();
        if ($("hubSearch").parentElement === $("headerSearchSlot")) placeSearch("headerSearchSlot", false);
        $("hub-main").focus();
        return;
      }
      if (link && link.hash !== "#hub-main" && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) {
        event.preventDefault();
        if (link.hash !== location.hash) history.pushState(null, "", link.hash);
        route();
        $("hub-main").focus({preventScroll:true});
      }
    });
    window.addEventListener("hashchange", route);
    window.addEventListener("pageshow", (event) => {
      renderHome();
      if (event.persisted && location.hash.startsWith("#exam/")) route();
    });
    window.addEventListener("storage", () => {
      renderHome();
      if (location.hash === "#progress") window.ICT450_PROGRESS.refresh();
    });
    $("hubSearch").addEventListener("submit", (event) => event.preventDefault());
    $("globalSearch").addEventListener("input", () => {
      const query = $("globalSearch").value.trim();
      const searching = location.hash.startsWith("#search/");
      if (!query) {
        if (searching) history.replaceState(null, "", beforeSearch);
        route(true);
        $("globalSearch").focus({preventScroll:true});
        return;
      }
      if (!searching) {
        beforeSearch = location.hash || "#home";
        history.pushState(null, "", `#search/${encodeURIComponent(query)}`);
      } else history.replaceState(null, "", `#search/${encodeURIComponent(query)}`);
      renderSearch(query);
      show("search");
      placeSearch("resultSearchSlot");
      $("globalSearch").focus({preventScroll:true});
      window.scrollTo({top:0,behavior:"instant"});
    });
  }

  renderResources(); bind();
  renderHome(); renderChapterList(); route();
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.getRegistration("./").then((registration) => registration?.unregister()).catch(() => {});
  }
  if ("caches" in window) {
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("ict450-revision-hub-")).map((key) => caches.delete(key)))).catch(() => {});
  }
})();
