(() => {
  "use strict";

  const DATA = window.ICT450_REVISION_DATA;
  const study = window.ICT450_STUDY;
  const STORAGE_KEY = "ict450-revision-activities-v1";
  const $ = (id) => document.getElementById(id);
  const unique = (values) => [...new Set(values)];
  const escapeHtml = (value) => String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

  const emptyState = () => ({
    mastery: [],
    review: [],
    activitySessions: {},
    flashRatings: {},
    flashSession: null,
  });

  function loadState() {
    try {
      const saved = JSON.parse(window.ICT450_STUDY.getItem(STORAGE_KEY) || "{}");
      return {
        mastery: Array.isArray(saved.mastery) ? saved.mastery : [],
        review: Array.isArray(saved.review) ? saved.review : [],
        activitySessions: saved.activitySessions && typeof saved.activitySessions === "object" ? saved.activitySessions : {},
        flashRatings: saved.flashRatings && typeof saved.flashRatings === "object" ? saved.flashRatings : {},
        flashSession: saved.flashSession && typeof saved.flashSession === "object" ? saved.flashSession : null,
      };
    } catch {
      return emptyState();
    }
  }

  let state = loadState();
  let activitySessionKey = "";
  let currentOrder = [];
  let toastTimer;

  function saveState() {
    try {
      window.ICT450_STUDY.setItem(STORAGE_KEY, JSON.stringify(state));
      $("activitySaveWarning").hidden = true;
    } catch {
      const warning = $("activitySaveWarning");
      warning.textContent = "Your answer is available in this tab. Copy any written work before reloading or closing the page.";
      warning.hidden = false;
    }
    renderMetrics();
  }

  function showToast(message) {
    clearTimeout(toastTimer);
    $("toast").textContent = message;
    $("toast").classList.add("is-visible");
    toastTimer = setTimeout(() => $("toast").classList.remove("is-visible"), 2400);
  }

  function chapter(number) {
    return DATA.chapters.find((item) => item.number === number);
  }

  function setActivityAddress(params) {
    const query = new URLSearchParams(params).toString();
    try { history.replaceState(null, "", location.pathname + (query ? "?" + query : "")); }
    catch { /* Continue still restores the saved activity if the file URL cannot be changed. */ }
  }

  function showView(name) {
    $("mainContent").dataset.revisionView = name;
    document.querySelectorAll("[data-view-panel]").forEach((panel) => panel.classList.toggle("is-visible", panel.dataset.viewPanel === name));
    document.querySelectorAll("[data-view]").forEach((button) => {
      const active = button.dataset.view === name;
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "page"); else button.removeAttribute("aria-current");
    });
    if (name === "activities") renderActivityChapters();
    if (name === "flashcards") renderFlashSetup();
    if (name === "progress") renderProgress();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function addMastery(id) {
    state.mastery = unique([...state.mastery, id]);
    state.review = state.review.filter((item) => item !== id);
  }

  function addReview(id) {
    state.review = unique([...state.review, id]);
  }

  function renderMetrics() {
    $("metricActivities").textContent = DATA.meta.activityCount;
    $("metricCards").textContent = DATA.meta.flashcardCount;
    if ($("reviewWeak")) {
      $("reviewWeak").disabled = state.review.length === 0;
      $("reviewWeak").textContent = state.review.length ? `Review weak items (${state.review.length})` : "Review weak items";
    }
  }

  function renderActivityChapters() {
    $("activityChapterGrid").innerHTML = DATA.chapters.map((entry) => {
      const items = DATA.activities.filter((item) => item.chapter === entry.number);
      const mastered = items.filter((item) => state.mastery.includes(item.id)).length;
      const session = state.activitySessions[`chapter-${entry.number}`];
      const currentIds = items.map((item) => item.id);
      const sessionMatches = session && Array.isArray(session.ids) && session.ids.join("|") === currentIds.join("|");
      const status = sessionMatches && session.position < session.ids.length ? `Resume at question ${session.position + 1} of ${session.ids.length}` : `${mastered} / ${items.length} mastered`;
      return `<button class="chapter-card" type="button" data-activity-chapter="${entry.number}">
        <span class="route-icon"><span class="study-icon icon-${entry.number}" aria-hidden="true"></span></span>
        <span class="chapter-number">Chapter ${String(entry.number).padStart(2,"0")}</span>
        <span class="study-icon icon-arrow chapter-arrow" aria-hidden="true"></span>
        <strong>${escapeHtml(entry.title)}</strong><span class="chapter-meta">${escapeHtml(status)}</span>
      </button>`;
    }).join("");
    $("quizPicker").classList.remove("is-hidden");
    $("activitySession").classList.add("is-hidden");
    $("reviewWeak").disabled = state.review.length === 0;
    $("reviewWeak").textContent = state.review.length ? `Review weak items (${state.review.length})` : "Review weak items";
  }

  function beginActivitySession(key, ids, title, restart = false) {
    const saved = state.activitySessions[key];
    if (restart || !Array.isArray(saved?.ids) || saved.ids.join("|") !== ids.join("|")
      || !Number.isInteger(saved.position) || saved.position < 0 || saved.position > ids.length) {
      state.activitySessions[key] = { ids: [...ids], position: 0, title, optionOrders: {} };
    }
    if (!state.activitySessions[key].optionOrders || typeof state.activitySessions[key].optionOrders !== "object") {
      state.activitySessions[key].optionOrders = {};
    }
    state.activitySessions[key].updatedAt = Date.now();
    saveState();
    activitySessionKey = key;
    $("quizPicker").classList.add("is-hidden");
    $("activitySession").classList.remove("is-hidden");
    renderActivityItem();
    $("activitySessionTitle").focus({preventScroll:true});
    window.scrollTo({top:0,behavior:"instant"});
  }

  function activitySession() {
    return state.activitySessions[activitySessionKey];
  }

  function activityItem() {
    const session = activitySession();
    return session ? DATA.activities.find((item) => item.id === session.ids[session.position]) : null;
  }

  function responseFor(item) {
    const response = activitySession()?.response;
    return response?.itemId === item.id ? response : null;
  }

  function saveResponse(item, patch = {}) {
    const session = activitySession();
    let answer;
    if (item.type === "self") answer = $("selfAnswer").value;
    else if (item.type === "order") answer = currentOrder.slice();
    else answer = selectedChoices();
    session.response = {itemId:item.id, answer, ...patch};
    session.updatedAt = Date.now();
    saveState();
  }

  function choiceOrder(item) {
    const session = activitySession();
    if (session.optionOrders[item.id]) return session.optionOrders[item.id];
    const original = item.options.map((_, index) => index);
    let order = shuffle(original);
    if (order.join("|") === original.join("|") && order.length > 1) order = [...order.slice(1), order[0]];
    if (item.type === "multiple") {
      const correct = new Set(item.answer);
      const leadingCorrect = order.slice(0, item.answer.length).every((index) => correct.has(index));
      if (leadingCorrect) {
        const firstIncorrect = order.findIndex((index) => !correct.has(index));
        if (firstIncorrect > -1) [order[0], order[firstIncorrect]] = [order[firstIncorrect], order[0]];
      }
    }
    session.optionOrders[item.id] = order;
    saveState();
    return order;
  }

  function choiceMarkup(item, multiple) {
    const type = multiple ? "checkbox" : "radio";
    return `<div class="choice-list">${choiceOrder(item).map((index) => `<label class="choice" data-choice="${index}"><input type="${type}" name="activityChoice" value="${index}"><span>${escapeHtml(item.options[index])}</span></label>`).join("")}</div>`;
  }

  function orderMarkup() {
    return `<div class="order-list">${currentOrder.map((option, index) => `<div class="order-row"><span class="order-index">${index + 1}</span><span>${escapeHtml(option)}</span><span class="order-actions"><button type="button" data-order-up="${index}" aria-label="Move ${escapeHtml(option)} up" ${index === 0 ? "disabled" : ""}>↑</button><button type="button" data-order-down="${index}" aria-label="Move ${escapeHtml(option)} down" ${index === currentOrder.length - 1 ? "disabled" : ""}>↓</button></span></div>`).join("")}</div>`;
  }

  function renderActivityItem() {
    const session = activitySession();
    if (!session) return;
    $("activitySessionTitle").textContent = session.title;
    if (session.position >= session.ids.length) {
      const mastered = session.ids.filter((id) => state.mastery.includes(id)).length;
      $("activityPosition").textContent = "Complete";
      $("activityProgressBar").style.width = "100%";
      $("activityCard").innerHTML = `<div class="feedback ${mastered === session.ids.length ? "good" : "review"}"><h2 tabindex="-1">Session complete</h2><p><strong>${mastered} of ${session.ids.length}</strong> activities are mastered. ${state.review.length ? `${state.review.length} item${state.review.length === 1 ? " is" : "s are"} currently on your review list.` : "Your review list is clear."}</p></div><div class="next-row"><button class="secondary-button" type="button" id="completeChapters">Choose another chapter</button><button class="primary-button" type="button" id="completeReview" ${state.review.length ? "" : "disabled"}>Review weak items</button></div>`;
      $("completeChapters").addEventListener("click", showChapterPicker);
      $("completeReview").addEventListener("click", startReviewSession);
      return;
    }
    const item = activityItem();
    const response = responseFor(item);
    currentOrder = [];
    if (item.type === "order") {
      const order = response?.answer;
      const valid = Array.isArray(order) && order.length === item.options.length
        && new Set(order).size === order.length && order.every((value) => item.options.includes(value));
      currentOrder = valid ? order.slice() : item.options.slice();
    }
    $("activityPosition").textContent = `Question ${session.position + 1} of ${session.ids.length}`;
    $("activityProgressBar").style.width = `${Math.round((session.position / session.ids.length) * 100)}%`;
    let control = "";
    if (item.type === "single") control = choiceMarkup(item, false);
    if (item.type === "multiple") control = choiceMarkup(item, true);
    if (item.type === "order") control = orderMarkup();
    if (item.type === "self") control = `<label for="selfAnswer"><strong>Your answer</strong></label><textarea id="selfAnswer" placeholder="Write an answer before revealing the guide."></textarea>`;
    const label = { single:"Select one answer", multiple:"Select all that apply", order:"Put these in order", self:"Write your answer" }[item.type];
    $("activityCard").innerHTML = `<div class="activity-head"><span class="activity-type">${escapeHtml(label)}</span><span class="difficulty">${escapeHtml(item.difficulty)}</span></div><h2 tabindex="-1" id="quizPrompt">${escapeHtml(item.prompt)}</h2><div id="activityControl" role="group" aria-labelledby="quizPrompt">${control}</div><div class="button-row"><button class="primary-button" id="submitActivity" type="button">${item.type === "self" ? "Reveal answer guide" : "Check answer"}</button></div><div id="activityFeedback" aria-live="polite"></div>`;
    $("submitActivity").addEventListener("click", () => item.type === "self" ? revealSelfGuide(item) : checkObjective(item));
    if (item.type === "order") bindOrderButtons(item);
    if (item.type === "self") {
      if (typeof response?.answer === "string") $("selfAnswer").value = response.answer;
      $("selfAnswer").addEventListener("input", () => saveResponse(item));
      if (response?.guideShown) showSelfGuide(item, response.rating);
    } else {
      const choices = $("activityControl").querySelectorAll('input[name="activityChoice"]');
      choices.forEach((input) => {
        input.checked = Array.isArray(response?.answer) && response.answer.includes(Number(input.value));
        input.addEventListener("change", () => saveResponse(item));
      });
      if (typeof response?.correct === "boolean") showObjectiveFeedback(item, response.correct);
    }
  }

  function bindOrderButtons(item) {
    document.querySelectorAll("[data-order-up]").forEach((button) => button.addEventListener("click", () => moveOrder(Number(button.dataset.orderUp), -1, item)));
    document.querySelectorAll("[data-order-down]").forEach((button) => button.addEventListener("click", () => moveOrder(Number(button.dataset.orderDown), 1, item)));
  }

  function moveOrder(index, direction, item) {
    const target = index + direction;
    if (target < 0 || target >= currentOrder.length) return;
    [currentOrder[index], currentOrder[target]] = [currentOrder[target], currentOrder[index]];
    $("activityControl").innerHTML = orderMarkup();
    bindOrderButtons(item);
    saveResponse(item);
    $("activityControl").querySelector(`[data-order-${direction < 0 ? "up" : "down"}="${target}"]:enabled`)?.focus();
  }

  function selectedChoices() {
    return [...document.querySelectorAll('input[name="activityChoice"]:checked')].map((input) => Number(input.value)).sort((a, b) => a - b);
  }

  function sameArray(left, right) {
    return left.length === right.length && left.every((value, index) => value === right[index]);
  }

  function lockChoices(item) {
    document.querySelectorAll('input[name="activityChoice"]').forEach((input) => { input.disabled = true; });
    const correct = Array.isArray(item.answer) ? item.answer : [item.answer];
    document.querySelectorAll("[data-choice]").forEach((label) => {
      const index = Number(label.dataset.choice);
      const selected = label.querySelector("input").checked;
      if (correct.includes(index)) label.classList.add("is-correct");
      else if (selected) label.classList.add("is-wrong");
    });
  }

  function checkObjective(item) {
    let correct = false;
    if (item.type === "order") correct = sameArray(currentOrder, item.answer);
    else {
      const selected = selectedChoices();
      if (!selected.length) { showToast("Choose an answer before checking."); return; }
      const expected = (Array.isArray(item.answer) ? item.answer : [item.answer]).slice().sort((a, b) => a - b);
      correct = sameArray(selected, expected);
    }
    if (correct) addMastery(item.id); else addReview(item.id);
    saveResponse(item, {correct});
    study.recordAttempt("quiz",item.id,item.prompt,correct ? "Correct" : "Review");
    showObjectiveFeedback(item, correct);
  }

  function showObjectiveFeedback(item, correct) {
    if (item.type === "order") document.querySelectorAll(".order-actions button").forEach((button) => { button.disabled = true; });
    else lockChoices(item);
    $("submitActivity").disabled = true;
    $("activityFeedback").innerHTML = `<div class="feedback ${correct ? "good" : "bad"}"><strong>${correct ? "Correct." : "Not yet."}</strong><p>${escapeHtml(item.explanation)}</p>${!correct && item.type === "order" ? `<p><strong>Correct order:</strong> ${item.answer.map(escapeHtml).join(" → ")}</p>` : ""}</div>${nextButtonMarkup()}`;
    bindNextActivity();
  }

  function revealSelfGuide(item) {
    const answer = $("selfAnswer").value.trim();
    if (!answer) { showToast("Write an attempt before revealing the guide."); return; }
    saveResponse(item, {guideShown:true});
    study.recordHelp("quiz",item.id,item.prompt,"Answer guide viewed");
    showSelfGuide(item);
  }

  function showSelfGuide(item, rating) {
    $("selfAnswer").disabled = true;
    $("submitActivity").disabled = true;
    const model = item.modelAnswer.includes("\n")
      ? `<p class="model-label"><strong>Concise model:</strong></p><pre class="model-answer">${escapeHtml(item.modelAnswer)}</pre>`
      : `<p><strong>Concise model:</strong> ${escapeHtml(item.modelAnswer)}</p>`;
    $("activityFeedback").innerHTML = `<div class="feedback review"><strong>Compare your answer with the guide.</strong><ul>${item.checklist.map((point) => `<li>${escapeHtml(point)}</li>`).join("")}</ul>${model}<div class="self-rating" aria-label="Rate your answer"><button type="button" data-self-rating="correct">Correct</button><button type="button" data-self-rating="almost">Almost</button><button type="button" data-self-rating="review">Review</button></div></div>`;
    document.querySelectorAll("[data-self-rating]").forEach((button) => button.addEventListener("click", () => rateSelf(item, button.dataset.selfRating)));
    if (rating) showSelfRating(rating);
  }

  function rateSelf(item, rating) {
    if (rating === "correct") addMastery(item.id); else addReview(item.id);
    saveResponse(item, {guideShown:true, rating});
    study.recordAttempt("quiz",item.id,item.prompt,`Self-rated ${rating}`,{rating:true,guideShown:true});
    showSelfRating(rating);
  }

  function showSelfRating(rating) {
    document.querySelectorAll("[data-self-rating]").forEach((button) => {
      button.disabled = true;
      button.setAttribute("aria-pressed", String(button.dataset.selfRating === rating));
    });
    $("activityFeedback").insertAdjacentHTML("beforeend", nextButtonMarkup());
    bindNextActivity();
  }

  function nextButtonMarkup() {
    const session = activitySession();
    const final = session.position === session.ids.length - 1;
    return `<div class="next-row"><button class="primary-button" id="nextActivity" type="button">${final ? "Finish session" : "Next activity"}</button></div>`;
  }

  function bindNextActivity() {
    $("nextActivity").addEventListener("click", () => {
      activitySession().position += 1;
      delete activitySession().response;
      activitySession().updatedAt = Date.now();
      saveState();
      renderActivityItem();
      $("activityCard").querySelector("h2").focus({preventScroll:true});
      $("activityCard").scrollIntoView({ block:"start" });
    });
  }

  function startChapterSession(number, restart = false) {
    const entry = chapter(number);
    const ids = DATA.activities.filter((item) => item.chapter === number).map((item) => item.id);
    setActivityAddress({quiz:number});
    beginActivitySession(`chapter-${number}`, ids, `Chapter ${number}: ${entry.title}`, restart);
  }

  function startReviewSession() {
    const saved = state.activitySessions.review;
    if (Array.isArray(saved?.ids) && Number.isInteger(saved.position) && saved.position >= 0
      && saved.position < saved.ids.length && saved.ids.every((id) => DATA.activities.some((item) => item.id === id))) {
      setActivityAddress({review:1});
      beginActivitySession("review", saved.ids, "Review weak items");
      return;
    }
    const ids = state.review.filter((id) => DATA.activities.some((item) => item.id === id));
    if (!ids.length) { showToast("Your review list is clear."); return; }
    setActivityAddress({review:1});
    beginActivitySession("review", ids, "Review weak items", true);
  }

  function showChapterPicker() {
    setActivityAddress({view:"activities"});
    renderActivityChapters();
    $("activitiesTitle").focus({preventScroll:true});
    window.scrollTo({top:0,behavior:"instant"});
  }

  function renderFlashSetup() {
    if (!$("flashChapter").options.length) {
      DATA.chapters.forEach((entry) => $("flashChapter").insertAdjacentHTML("beforeend", `<option value="${entry.number}">Chapter ${entry.number}: ${escapeHtml(entry.title)}</option>`));
      $("laneFilters").innerHTML = Object.entries(DATA.lanes).map(([key, lane]) => `<label><input type="checkbox" value="${key}" checked><span>${escapeHtml(lane.symbol)} ${escapeHtml(lane.label)}</span></label>`).join("");
      $("laneLegend").innerHTML = Object.entries(DATA.lanes).map(([key, lane]) => `<div class="legend-item lane-${key}"><strong>${escapeHtml(lane.symbol)} ${escapeHtml(lane.label)}</strong><small>${escapeHtml(lane.description)}</small></div>`).join("");
      $("laneHelp").open = matchMedia("(min-width: 900px)").matches;
    }
    $("flashcardSetup").classList.remove("is-hidden");
    $("flashStudy").classList.add("is-hidden");
    updateDeckAction();
  }

  function setFlashSettings(settings) {
    $("flashChapter").value = String(settings?.chapter ?? 1);
    $("flashOrder").value = settings?.order === "shuffle" ? "shuffle" : "chapter";
    $("flashScope").value = ["not-remembered","learning"].includes(settings?.scope) ? settings.scope : "all";
    const selected = Array.isArray(settings?.lanes) ? settings.lanes : Object.keys(DATA.lanes);
    $("laneFilters").querySelectorAll("input").forEach((input) => { input.checked = selected.includes(input.value); });
    updateDeckAction();
  }

  function updateDeckAction() {
    const deck = state.flashSession;
    const matches = sameSettings(deck?.settings, flashSettings()) && Array.isArray(deck.ids) && deck.ids.length > 0;
    $("startFlashcards").textContent = matches
      ? (deck.position < deck.ids.length ? `Resume at card ${deck.position + 1}` : "View completed deck")
      : "Start deck";
    $("restartFlashcards").hidden = !matches;
  }

  function flashSettings() {
    return {
      chapter: Number($("flashChapter").value),
      lanes: [...$("laneFilters").querySelectorAll("input:checked")].map((input) => input.value).sort(),
      order: $("flashOrder").value,
      scope: $("flashScope").value,
    };
  }

  function shuffle(values) {
    const copy = [...values];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function matchingCards(settings) {
    let items = DATA.flashcards.filter((item) => item.chapter === settings.chapter && settings.lanes.includes(item.lane));
    if (settings.scope === "not-remembered") items = items.filter((item) => state.flashRatings[item.id] !== "remembered");
    if (settings.scope === "learning") items = items.filter((item) => ["again", "learning"].includes(state.flashRatings[item.id]));
    return items;
  }

  function sameSettings(left, right) {
    return left && right && Array.isArray(left.lanes) && left.chapter === right.chapter
      && left.order === right.order && left.scope === right.scope && left.lanes.join("|") === right.lanes.join("|");
  }

  function beginFlashcards(restart = false) {
    const settings = flashSettings();
    if (!settings.lanes.length) { showToast("Choose at least one memory lane."); return; }
    if (restart || !sameSettings(state.flashSession?.settings, settings)) {
      const matches = matchingCards(settings);
      if (!matches.length) { showToast("No cards match this setup yet."); return; }
      const ids = matches.map((item) => item.id);
      state.flashSession = { settings, ids: settings.order === "shuffle" ? shuffle(ids) : ids, position: 0 };
    }
    state.flashSession.updatedAt = Date.now();
    setActivityAddress({resume:"flashcards"});
    saveState();
    $("flashcardSetup").classList.add("is-hidden");
    $("flashStudy").classList.remove("is-hidden");
    renderFlashcard();
    $("flashDeckTitle").focus({preventScroll:true});
    window.scrollTo({top:0,behavior:"instant"});
  }

  function renderFlashcard(focusCard = false) {
    const session = state.flashSession;
    if (!session) return;
    const entry = chapter(session.settings.chapter);
    $("flashDeckTitle").textContent = `Chapter ${entry.number}: ${entry.title}`;
    if (session.position >= session.ids.length) {
      $("flashPosition").textContent = "Complete";
      $("flashProgressBar").style.width = "100%";
      $("flashcard").innerHTML = `<div class="flashcard-complete"><h2 tabindex="-1">Deck complete</h2><p>Every selected card has been shown. Your latest confidence ratings are saved locally.</p><div class="button-row"><button class="secondary-button" type="button" id="deckSetup">Change setup</button><button class="primary-button" type="button" id="deckAgain">Study this deck again</button></div></div>`;
      $("deckSetup").addEventListener("click", showDeckPicker);
      $("deckAgain").addEventListener("click", () => beginFlashcards(true));
      if (focusCard) $("flashcard").querySelector("h2").focus();
      return;
    }
    const item = DATA.flashcards.find((candidate) => candidate.id === session.ids[session.position]);
    const lane = DATA.lanes[item.lane];
    const previous = state.flashRatings[item.id];
    $("flashPosition").textContent = `Card ${session.position + 1} of ${session.ids.length}`;
    $("flashProgressBar").style.width = `${Math.round((session.position / session.ids.length) * 100)}%`;
    $("flashcard").dataset.cardId = item.id;
    const laneBadge = `<span class="lane-badge lane-${item.lane}">${escapeHtml(lane.symbol)} ${escapeHtml(lane.label)}</span>`;
    $("flashcard").innerHTML = `
      <div class="flashcard-scene"><div class="flashcard-inner" id="flashcardInner">
        <section class="flashcard-face flashcard-front" id="flashcardFront">
          ${laneBadge}
          ${previous ? `<p class="chapter-label">Last rating · ${escapeHtml(previous)}</p>` : ""}
          <h2 tabindex="-1">${escapeHtml(item.prompt)}</h2>
          <button class="primary-button" id="revealFlashcard" type="button" aria-controls="flashcardBack" aria-expanded="false">Flip to answer</button>
        </section>
        <section class="flashcard-face flashcard-back" id="flashcardBack" aria-hidden="true" inert>
          ${laneBadge}
          <div class="flash-answer"><p>${escapeHtml(item.answer)}</p></div>
          <div class="rating-row" role="group" aria-label="Rate your recall">
            <button class="rating-button again" type="button" data-card-rating="again" disabled>Again</button>
            <button class="rating-button learning" type="button" data-card-rating="learning" disabled>Learning</button>
            <button class="rating-button remembered" type="button" data-card-rating="remembered" disabled>Remembered</button>
          </div>
        </section>
      </div></div>`;
    const front = $("flashcardFront");
    const back = $("flashcardBack");
    if (focusCard) front.querySelector("h2").focus();
    $("revealFlashcard").addEventListener("click", () => {
      $("flashcardInner").classList.add("is-flipped");
      front.setAttribute("aria-hidden", "true");
      front.inert = true;
      back.setAttribute("aria-hidden", "false");
      back.inert = false;
      $("revealFlashcard").setAttribute("aria-expanded", "true");
      $("revealFlashcard").disabled = true;
      back.querySelectorAll("[data-card-rating]").forEach((button) => {
        button.disabled = false;
        button.addEventListener("click", () => rateFlashcard(item.id, button.dataset.cardRating));
      });
      window.setTimeout(() => {
        if (back.isConnected && back.getClientRects().length) back.querySelector("[data-card-rating]").focus();
      }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 560);
    });
  }

  function rateFlashcard(id, rating) {
    state.flashRatings[id] = rating;
    state.flashSession.position += 1;
    state.flashSession.updatedAt = Date.now();
    saveState();
    renderFlashcard(true);
  }

  function skipFlashcard() {
    if (!state.flashSession || state.flashSession.position >= state.flashSession.ids.length) return;
    state.flashSession.position += 1;
    state.flashSession.updatedAt = Date.now();
    saveState();
    renderFlashcard(true);
  }

  function renderProgress() {
    const remembered = Object.values(state.flashRatings).filter((rating) => rating === "remembered").length;
    const learning = Object.values(state.flashRatings).filter((rating) => ["again", "learning"].includes(rating)).length;
    $("progressMetrics").innerHTML = `<article class="progress-card"><span>${state.mastery.length} / ${DATA.activities.length}</span><strong>Activities mastered</strong><p>Unique quiz activities completed successfully.</p></article><article class="progress-card"><span>${state.review.length}</span><strong>Review list</strong><p>Incorrect, Almost or Review items still to retry.</p></article><article class="progress-card"><span>${remembered} / ${DATA.flashcards.length}</span><strong>Cards remembered</strong><p>Latest rating is Remembered.</p></article><article class="progress-card"><span>${learning}</span><strong>Cards learning</strong><p>Latest rating is Again or Learning.</p></article>`;
    $("chapterProgress").innerHTML = `<h2>Chapter progress</h2><div class="chapter-bars">${DATA.chapters.map((entry) => {
      const activityIds = DATA.activities.filter((item) => item.chapter === entry.number).map((item) => item.id);
      const cardIds = DATA.flashcards.filter((item) => item.chapter === entry.number).map((item) => item.id);
      const activityDone = activityIds.filter((id) => state.mastery.includes(id)).length;
      const cardDone = cardIds.filter((id) => state.flashRatings[id] === "remembered").length;
      const percent = Math.round(((activityDone + cardDone) / (activityIds.length + cardIds.length)) * 100);
      return `<div class="chapter-bar"><strong>Chapter ${entry.number}: ${escapeHtml(entry.title)}</strong><div class="mini-track" aria-label="${percent}% combined chapter revision"><span style="width:${percent}%"></span></div><small>${activityDone}/${activityIds.length} quiz · ${cardDone}/${cardIds.length} cards</small></div>`;
    }).join("")}</div>`;
  }

  function showDeckPicker() {
    setActivityAddress({view:"flashcards"});
    renderFlashSetup();
    $("flashcardsTitle").focus({preventScroll:true});
    window.scrollTo({top:0,behavior:"instant"});
  }

  function exportProgress() {
    if (study.isTemporary && !confirm("Download this temporary session’s revision progress? The file stays on the device after the session ends.")) return;
    const payload = { subject:"ICT450", appRelease:DATA.meta.release, exportedAt:new Date().toISOString(), progress:state };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type:"application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ICT450-revision-progress-${new Date().toISOString().slice(0,10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("Progress backup exported.");
  }

  function resetPart(part) {
    const label = part === "all" ? "all quiz and flashcard progress" : part === "activities" ? "all quiz progress" : "all flashcard progress";
    if (!window.confirm(`Reset ${label} on this browser? This cannot be undone unless you exported a backup.`)) return;
    if (part === "activities" || part === "all") {
      state.mastery = [];
      state.review = [];
      state.activitySessions = {};
      study.clearHistory(["quiz"]);
    }
    if (part === "cards" || part === "all") {
      state.flashRatings = {};
      state.flashSession = null;
    }
    saveState();
    renderProgress();
    showToast("Local progress reset.");
  }

  function bindEvents() {
    document.querySelector(".skip-link").addEventListener("click", (event) => {
      event.preventDefault();
      $("mainContent").focus();
    });
    document.querySelectorAll("[data-view], [data-go]").forEach((button) => button.addEventListener("click", () => {
      const view = button.dataset.view || button.dataset.go;
      setActivityAddress(view === "home" ? {} : {view});
      showView(view);
      document.querySelector(`[data-view-panel="${view}"] h1`)?.focus({preventScroll:true});
    }));
    $("activityChapterGrid").addEventListener("click", (event) => {
      const button = event.target.closest("[data-activity-chapter]");
      if (button) startChapterSession(Number(button.dataset.activityChapter));
    });
    $("reviewWeak").addEventListener("click", startReviewSession);
    $("closeActivity").addEventListener("click", showChapterPicker);
    $("restartActivity").addEventListener("click", () => {
      const session = activitySession();
      if (!session || !window.confirm("Restart this quiz from its first activity? Existing mastery is retained.")) return;
      session.position = 0;
      session.optionOrders = {};
      delete session.response;
      session.updatedAt = Date.now();
      saveState();
      renderActivityItem();
    });
    $("startFlashcards").addEventListener("click", () => beginFlashcards(false));
    $("flashcardSetup").addEventListener("change", updateDeckAction);
    $("restartFlashcards").addEventListener("click", () => beginFlashcards(true));
    $("closeFlashcards").addEventListener("click", showDeckPicker);
    $("skipFlashcard").addEventListener("click", skipFlashcard);
    $("exportProgress").addEventListener("click", exportProgress);
    $("resetActivities").addEventListener("click", () => resetPart("activities"));
    $("resetCards").addEventListener("click", () => resetPart("cards"));
    $("resetAll").addEventListener("click", () => resetPart("all"));
  }

  renderMetrics();
  renderActivityChapters();
  renderFlashSetup();
  if (chapter(state.flashSession?.settings?.chapter)) setFlashSettings(state.flashSession.settings);
  bindEvents();
  const params = new URLSearchParams(location.search);
  const quizChapter = Number(params.get("quiz"));
  const flashChapter = Number(params.get("flashcards"));
  if (chapter(quizChapter)) {
    showView("activities");
    startChapterSession(quizChapter);
  } else if (params.get("review") === "1") {
    showView("activities");
    startReviewSession();
  } else if (chapter(flashChapter)) {
    showView("flashcards");
    if (state.flashSession?.settings?.chapter !== flashChapter) setFlashSettings({chapter:flashChapter});
  } else if (params.get("resume") === "flashcards") {
    showView("flashcards");
    const settings = state.flashSession?.settings;
    if (chapter(settings?.chapter) && Array.isArray(settings.lanes) && Array.isArray(state.flashSession.ids)
      && Number.isInteger(state.flashSession.position) && state.flashSession.position >= 0
      && state.flashSession.position < state.flashSession.ids.length
      && state.flashSession.ids.every((id) => DATA.flashcards.some((card) => card.id === id && card.chapter === settings.chapter))) {
      setFlashSettings(settings);
      beginFlashcards();
    }
  } else if (["activities","flashcards","progress"].includes(params.get("view"))) {
    showView(params.get("view"));
  }
})();
