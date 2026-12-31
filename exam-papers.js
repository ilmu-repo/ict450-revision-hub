(() => {
  "use strict";
  const papers = [
    {id:"JULY26", session:"July 2026", file:"ocr/JULY26 - searchable OCR.pdf", starts:[2,2,3,4,5]},
    {id:"JULY25", session:"July 2025", file:"official/JULY25.pdf", starts:[2,2,4,5,5]},
    {id:"FEB25", session:"February 2025", file:"repaired/FEB25 - repaired derivative.pdf", starts:[2,2,3,4,5]},
    {id:"JULY24", session:"July 2024", file:"official/JULY24.pdf", starts:[2,3,4,5,6]},
    {id:"JAN24", session:"January 2024", file:"ocr/JAN24 - searchable OCR.pdf", starts:[2,2,4,5,6]},
    {id:"JULY23", session:"July 2023", file:"ocr/JULY23 - searchable OCR.pdf", starts:[2,2,3,4,5]},
    {id:"FEB23", session:"February 2023", file:"repaired/FEB23 - repaired derivative.pdf", starts:[2,3,4,5,6]},
    {id:"FEB22", session:"February 2022", file:"official/FEB22.pdf", starts:[2,3,4,5,6], paperAndGuide:true},
    {id:"DEC19", session:"December 2019", file:"repaired/DEC19 - repaired derivative.pdf", starts:[2,2,3,4,5], paperAndGuide:true},
  ];

  function byId(id) {
    return papers.find((paper) => paper.id === id);
  }

  function ref(id) {
    const [, question, ...parts] = id.split("-");
    return question + parts.map((part) => `(${part.toLowerCase()})`).join("");
  }

  function searchText(value) {
    return value.toLowerCase()
      .replace(/\bquestion\s+(\d+)/g, "q$1")
      .replace(/\bq\s*(\d+)((?:\s*\([a-z]+\))*)/g,
        (_, number, parts) => "q" + number + parts.replace(/[^a-z]/g, ""))
      .replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }

  function erdParts(paper) {
    const base = `${paper.id}-Q5`;
    return [
      {id:base+"-A", marks:16, chapters:[4], prompt:"Construct the Crow’s Foot ERD."},
      {id:base+"-B", marks:4, chapters:[4], prompt:paper.id === "JULY24"
        ? "Identify four information outputs." : "Identify two relevant information outputs."},
    ];
  }

  function pdf(paper, question, prefix = "") {
    const file = `${prefix}04-exams/${encodeURI(paper.file)}`;
    return question ? `${file}#page=${paper.starts[question - 1]}` : file;
  }

  function filters(params) {
    const result = new URLSearchParams();
    const query = params.get("q")?.trim().slice(0, 140);
    const topic = params.get("topic");
    const progress = params.get("progress");
    if (query) result.set("q", query);
    if (/^[1-8]$/.test(topic)) result.set("topic", topic);
    if (["reviewed","checked","draft"].includes(progress)) result.set("progress", progress);
    return result;
  }

  function route(paper, id, params = new URLSearchParams()) {
    const query = filters(params).toString();
    return `#exam/${paper.id}${id ? "/" + id : ""}${query ? "?" + query : ""}`;
  }

  function backToExam(id, params, prefix = "../") {
    const paper = params.get("exam") === id ? byId(id.split("-")[0]) : undefined;
    return paper ? `${prefix}index.html${route(paper, id, params)}` : "";
  }

  function sourceParams(id, params) {
    if (!backToExam(id, params, "")) return new URLSearchParams();
    const result = filters(params);
    result.set("exam", id);
    return result;
  }

  function july26ErdPractice(params, prefix = "") {
    const query = filters(params).toString();
    return `${prefix}06-interactive-practice/erd-exercises/july-2026-q5a-crows-foot.html${query ? "?" + query : ""}`;
  }

  window.ICT450_EXAM_PAPERS = { papers, byId, ref, searchText, erdParts, pdf, filters, route, backToExam, sourceParams, july26ErdPractice };

  const practiceLink = document.querySelector("[data-july26-erd-practice]");
  if (practiceLink) practiceLink.href = july26ErdPractice(new URLSearchParams(location.search), "../");

  const guideReturn = document.querySelector("[data-exam-guide-return]");
  if (guideReturn) {
    const params = new URLSearchParams(location.search);
    const item = params.get("exam") || "";
    const paper = byId(item.split("-")[0]);
    const currentCase = window.ICT450_ERD_CASES?.find((entry) => entry.id === params.get("case"));
    if (/^[A-Z0-9]+-Q5-[AB]$/.test(item) && paper
      && (guideReturn.dataset.examGuideReturn === paper.id || currentCase?.session === paper.session)) {
      const href = item === `${paper.id}-Q5-A` && params.get("return") === "question"
        ? "../index.html" + route(paper,`${paper.id}-Q5`,params)
        : backToExam(item,params);
      const contextualReturn = document.createElement("a");
      contextualReturn.className = "source-link";
      contextualReturn.href = href;
      contextualReturn.textContent = "← Return to exam question";
      const contextualPractice = practiceLink && item === "JULY26-Q5-A" ? practiceLink.cloneNode(true) : null;
      let contextualActions = contextualReturn;
      if (contextualPractice) {
        contextualPractice.removeAttribute("data-july26-erd-practice");
        contextualActions = document.createElement("div");
        contextualActions.className = "guide-context-actions";
        contextualActions.append(contextualReturn, contextualPractice);
      }
      function placeReturn() {
        const target = document.getElementById(location.hash.slice(1));
        const section = target?.closest("section") || document.getElementById(item.endsWith("-B") ? "exam-answer" : "question");
        if (section) {
          section.prepend(contextualActions);
        }
        else {
          guideReturn.href = href;
          guideReturn.textContent = contextualReturn.textContent;
          guideReturn.hidden = false;
        }
      }
      placeReturn();
      window.addEventListener("hashchange",placeReturn);
    }
  }
})();
