(() => {
  "use strict";

  const revisionKey = "ict450-revision-activities-v1";
  const sqlDraftPrefix = "ict450-sql-draft-v1:";
  const sqlActivityPrefix = "ict450-sql-activity-v1:";
  const boards = [
    ["Fini & Co Desserts","fini-co-chen","Chen notation","fini co may 2025","ict450-chen-fini-co-v3"],
    ["Tarpack Gallery","tarpack-gallery-chen","Chen notation","recursive staff","ict450-chen-tarpack-gallery-v3"],
    ["Official and Registration","official-registration-chen","Chen notation","splash swim club part b","ict450-chen-official-registration-v3"],
    ["Medical Clinic","medical-clinic-chen","Chen notation","appointment treatment","ict450-chen-medical-clinic-v3"],
    ["Fini & Co Desserts","fini-co-crows-foot","Crow’s Foot","fini co may 2025","ict450-crow-fini-co-v3"],
    ["Tarpack Gallery","tarpack-gallery-crows-foot","Crow’s Foot","recursive staff","ict450-crow-tarpack-gallery-v3"],
    ["Splash & Swim Club","splash-swim-crows-foot","Crow’s Foot","round performance","ict450-crow-splash-swim-v4"],
    ["Medical Clinic","medical-clinic-crows-foot","Crow’s Foot","appointment treatment","ict450-crow-medical-clinic-v3"],
    ["Student Merit Activities","july-2026-q5a-crows-foot","Crow’s Foot","july 2026 participation student event equipment exam board","ict450-crow-july-2026-q5a-v1"],
  ];
  // Keep the original July 2026 key readable for existing working notes.
  const normalizationKey = (id) => `ict450-${id.toLowerCase().replace(/-q3-c$/, "-q3c")}-working-v1`;

  function read(key) {
    try { return window.ICT450_STUDY.getItem(key); } catch { return null; }
  }

  function readObject(key) {
    try { return JSON.parse(read(key)) ?? {}; } catch { return {}; }
  }

  function readNormalization(id = "JULY26-Q3-C") {
    return readObject(normalizationKey(id));
  }

  function saveNormalization(id, changes, search, fallback) {
    const previous = fallback || readNormalization(id);
    const entry = {
      ...previous, ...changes,
      schemas:{...previous.schemas, ...changes.schemas},
      checks:{...previous.checks, ...changes.checks},
      origin:sourceSearch(id, search) || previous.origin || "",
      updatedAt:Date.now(),
    };
    try {
      window.ICT450_STUDY.setItem(normalizationKey(id), JSON.stringify(entry));
      return {entry, persisted:true};
    } catch {
      return {entry, persisted:false};
    }
  }

  function hasNormalizationDraft(id = "JULY26-Q3-C", entry = readNormalization(id)) {
    const hasNotes = !entry.finished && typeof entry.working === "string" && Boolean(entry.working.trim());
    const stages = window.ICT450_NORMALIZATION.cases[id].stages;
    const hasSchema = stages.some((stage) => typeof entry.schemas?.[stage] === "string" && entry.schemas[stage].trim());
    const complete = stages.every((stage) => entry.checks?.[stage] === "pass");
    return hasNotes || hasSchema && !complete;
  }

  function sourceSearch(id, search) {
    const params = window.ICT450_EXAM_PAPERS.sourceParams(id, new URLSearchParams(search));
    return params.toString();
  }

  function noteSqlActivity(id, finished, search = "") {
    try {
      const key = sqlActivityPrefix + id;
      const origin = sourceSearch(id, search) || readObject(key).origin || "";
      window.ICT450_STUDY.setItem(key, JSON.stringify({ updatedAt: Date.now(), finished, origin }));
      return true;
    } catch {
      return false;
    }
  }

  const sqlIsFinished = (id) => readObject(sqlActivityPrefix + id).finished === true;

  function savedWork({includeFinished = false} = {}) {
    const revision = window.ICT450_REVISION_DATA;
    const saved = readObject(revisionKey);
    const choices = [];
    for (const chapter of revision.chapters) {
      const quiz = saved.activitySessions?.[`chapter-${chapter.number}`];
      const ids = revision.activities.filter((item) => item.chapter === chapter.number).map((item) => item.id);
      if (Array.isArray(quiz?.ids) && quiz.ids.join("|") === ids.join("|") && Number.isInteger(quiz.position)
        && quiz.position >= 0 && quiz.position < ids.length && (quiz.updatedAt || quiz.position > 0)) {
        choices.push({
          title: `Chapter ${chapter.number} quiz · ${chapter.title}`,
          tool: "Quiz",
          detail: `Question ${quiz.position + 1} of ${ids.length}`,
          href: `08-revision/index.html?quiz=${chapter.number}`,
          updatedAt: quiz.updatedAt || 0,
        });
      }
    }
    const flash = saved.flashSession;
    const review = saved.activitySessions?.review;
    if (Array.isArray(review?.ids) && Number.isInteger(review.position) && review.position >= 0
      && review.position < review.ids.length && review.updatedAt && review.response?.itemId === review.ids[review.position]
      && review.ids.every((id) => revision.activities.some((item) => item.id === id))) {
      choices.push({
        title: "Quiz review",
        tool: "Quiz",
        detail: `Question ${review.position + 1} of ${review.ids.length}`,
        href: "08-revision/index.html?review=1",
        updatedAt: review.updatedAt,
      });
    }
    const flashChapter = revision.chapters.find((chapter) => chapter.number === flash?.settings?.chapter);
    if (flashChapter && Array.isArray(flash.ids) && Array.isArray(flash.settings.lanes)
      && Number.isInteger(flash.position) && flash.position >= 0 && flash.position < flash.ids.length
      && flash.ids.every((id) => revision.flashcards.some((card) => card.id === id && card.chapter === flashChapter.number))
      && (flash.updatedAt || flash.position > 0)) {
      choices.push({
        title: `Chapter ${flashChapter.number} flashcards · ${flashChapter.title}`,
        tool: "Flashcards",
        detail: `Card ${flash.position + 1} of ${flash.ids.length}`,
        href: "08-revision/index.html?resume=flashcards",
        updatedAt: flash.updatedAt || 0,
      });
    }

    for (const item of window.ICT450_PRACTICE_DATA.sql) {
      if (!read(sqlDraftPrefix + item.id)?.trim()) continue;
      const activity = readObject(sqlActivityPrefix + item.id);
      if (activity.finished && !includeFinished) continue;
      const source = sourceSearch(item.id, activity.origin);
      choices.push({
        title: `${item.session} · ${window.ICT450_EXAM_PAPERS.ref(item.id)}`,
        tool: "SQL",
        detail: activity.finished ? "Finished SQL draft" : "Microsoft Access SQL draft",
        href: `06-interactive-practice/index.html${source ? "?" + source : ""}#sql/${item.id}`,
        updatedAt: activity.updatedAt || 0,
      });
    }

    for (const [id, exercise] of Object.entries(window.ICT450_NORMALIZATION.cases)) {
      const working = readNormalization(id);
      const inProgress = hasNormalizationDraft(id,working);
      const hasSaved = Boolean(working.working?.trim()) || exercise.stages.some((stage) => working.schemas?.[stage]?.trim());
      if (!inProgress && (!includeFinished || !hasSaved)) continue;
      const source = sourceSearch(id, working.origin);
      const paper = window.ICT450_EXAM_PAPERS.byId(id.split("-")[0]);
      choices.push({
        title: `${paper.session} Q3(c) · ${exercise.title}`,
        tool: "Normalization",
        detail: inProgress ? "Normalization workspace" : "Finished normalization work",
        stage: exercise.stages.includes(working.stage) ? working.stage : exercise.stages[0],
        href: exercise.route + (source ? "?" + source : ""),
        updatedAt: working.updatedAt || 0,
      });
    }
    const checks = window.ICT450_STUDY.events().filter((event) => event.tool === "erd" && event.kind === "check");
    for (const [title,slug,notation,,key] of boards) {
      const placements = Object.values(readObject(key)).filter((value) => value && typeof value.value === "string");
      if (!placements.length) continue;
      const updatedAt = Number(read(`ict450-erd-activity-v1:${key}`)) || 0;
      const check = checks.find((event) => event.id === key);
      const complete = check?.at >= updatedAt && ["Model complete","Diagram complete"].includes(check.detail);
      if (complete && !includeFinished) continue;
      choices.push({
        tool:"ERD", title:`${title} · ${notation}`,
        detail:`${placements.length} positions placed${complete ? " · Checked complete" : ""}`,
        href:`06-interactive-practice/erd-exercises/${slug}.html`,
        updatedAt,
      });
    }
    return choices.sort((first, second) => second.updatedAt - first.updatedAt);
  }

  const latest = () => savedWork()[0];

  const reviewCount = () => {
    const { review } = readObject(revisionKey);
    return Array.isArray(review)
      ? new Set(review.filter((id) => window.ICT450_REVISION_DATA.activities.some((activity) => activity.id === id))).size : 0;
  };

  window.ICT450_HUB_RESUME = { boards, latest, savedWork, noteSqlActivity, sqlIsFinished, readNormalization, saveNormalization, hasNormalizationDraft, reviewCount };
})();
