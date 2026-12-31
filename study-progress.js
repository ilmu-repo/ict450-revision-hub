(() => {
  "use strict";

  const study = window.ICT450_STUDY;
  const resume = window.ICT450_HUB_RESUME;
  const revision = window.ICT450_REVISION_DATA;
  const area = document.getElementById("progressPage");
  const history = window.ICT450_PRACTICE_HISTORY;
  const escapeHtml = (value) => String(value).replace(/[&<>'"]/g,(character) =>
    ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"})[character]);
  const toolNames = {quiz:"Quiz",sql:"SQL Workshop",practice:"Practice bank",normalization:"Normalization",erd:"ERD"};
  const dateFormat = new Intl.DateTimeFormat(undefined,{dateStyle:"medium",timeStyle:"short"});
  let limit = 12;

  function metricMarkup() {
    const state = study.readObject("ict450-revision-activities-v1");
    const mastery = new Set(Array.isArray(state.mastery) ? state.mastery : []);
    const review = new Set(Array.isArray(state.review) ? state.review : []);
    const objective = revision.activities.filter((item) => item.type !== "self");
    const written = revision.activities.filter((item) => item.type === "self");
    const ratings = revision.flashcards.map((card) => state.flashRatings?.[card.id]);
    const practice = history.snapshot();
    const data = window.ICT450_PRACTICE_DATA;
    const rows = [
      ["quiz",`${objective.filter((item) => mastery.has(item.id)).length} / ${objective.length}`,"Quiz questions mastered","Correct answers on checked quiz questions."],
      ["written",`${written.filter((item) => mastery.has(item.id)).length} / ${written.length}`,"Written answers self-rated correct","Ratings you gave your own answers after comparison."],
      ["review",revision.activities.filter((item) => review.has(item.id)).length,"Review list","Quiz questions and written answers to revisit."],
      ["remembered",`${ratings.filter((rating) => rating === "remembered").length} / ${revision.flashcards.length}`,"Cards remembered","Latest rating is Remembered."],
      ["learning",ratings.filter((rating) => rating === "again" || rating === "learning").length,"Cards learning","Latest rating is Again or Learning."],
      ["reviewed",`${practice.reviewed.length} / ${data.practice.length}`,"Practice parts reviewed","Opened a model answer."],
      ["sql",`${practice.sqlAttempted.length} / ${data.sql.length}`,"SQL checked","Used the browser’s structure check."],
    ];
    return rows.map(([key,value,label,description]) => `<article class="progress-metric">
      <strong data-study-count="${key}">${value}</strong><h2>${label}</h2><p>${description}</p>
    </article>`).join("");
  }

  function refresh() {
    const metrics = area.querySelector("#studyMetrics");
    if (!metrics) return;
    metrics.innerHTML = metricMarkup();
    const work = resume.savedWork({includeFinished:true});
    area.querySelector("#savedStudyWork").innerHTML = work.length ? work.map((item) => `
      <li><a href="${escapeHtml(item.href)}"><span><strong>${escapeHtml(item.title)}</strong>
      <small>${escapeHtml(item.detail)}${item.stage ? ` · ${escapeHtml(item.stage)}` : ""}</small></span>
      <span class="study-work-type">${escapeHtml(item.tool)}</span><span class="study-icon icon-arrow" aria-hidden="true"></span></a></li>`).join("")
      : "<li class='progress-empty'>Saved quiz sessions, drafts and diagrams will appear here.</li>";
    renderHistory();
  }

  function renderHistory() {
    const filter = area.querySelector("#studyHistoryFilter").value;
    const records = study.events().filter((event) => filter === "all" || event.kind === filter);
    area.querySelector("#studyHistoryList").innerHTML = records.length ? records.slice(0,limit).map((event) => {
      const date = new Date(event.at);
      const badge = event.kind === "help" ? "Help used" : event.kind === "rating" ? "Self-rating"
        : event.aids.length ? "Assisted" : "Independent";
      const aid = event.kind !== "help" && event.aids.length ? `<p>${event.aids.map(escapeHtml).join(" · ")}</p>` : "";
      return `<li><div class="study-event-details"><strong>${escapeHtml(event.label)}</strong>
        <p>${escapeHtml(toolNames[event.tool] || event.tool)} · ${escapeHtml(event.detail)}</p>${aid}</div>
        <div class="study-event-status"><span data-help-kind="${event.kind}">${badge}</span>
        <time datetime="${date.toISOString()}">${dateFormat.format(date)}</time></div></li>`;
    }).join("") : "<li class='progress-empty'>No matching help or attempt history yet.</li>";
    const more = area.querySelector("#moreStudyHistory");
    more.hidden = limit >= records.length;
  }

  function download() {
    if (study.isTemporary && !confirm("Download this temporary session’s work? The file stays on the device after the session ends.")) return;
    const payload = {
      subject:"ICT450", format:"ict450-study-progress-v2", exportedAt:new Date().toISOString(),
      session:study.isTemporary ? "temporary" : "saved", records:study.exportRecords(),
    };
    const json = JSON.stringify(payload,null,2);
    const url = URL.createObjectURL(new Blob([json],{type:"application/json"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = `ICT450-study-progress-${payload.exportedAt.slice(0,10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url),1000);
    const tools = area.querySelector("#studyExportTools");
    const copy = area.querySelector("#copyStudyExport");
    const text = area.querySelector("#studyExportJson");
    tools.hidden = false;
    text.hidden = true;
    text.value = json;
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(json);
        area.querySelector(".progress-action-status").textContent = "Progress JSON copied.";
      } catch {
        text.hidden = false;
        text.focus();
        text.select();
      }
    };
  }

  function render(ended) {
    limit = 12;
    if (ended && !study.isTemporary) {
      area.innerHTML = `<div class="study-progress-panel session-ended-panel"><h1>Temporary session ended</h1>
        <p>The work from that temporary session was cleared.</p><div class="action-row">
        <button class="primary-action" id="startTemporary" type="button">Start a new temporary session</button>
        <a class="secondary-action" href="#progress">Open saved progress</a></div>
        <p class="progress-action-status" role="status"></p></div>`;
    } else {
      area.innerHTML = `
        <header class="study-progress-head"><div><h1>Study progress</h1>
          <p>${study.isTemporary ? "Temporary work is stored in this tab until you end the session." : "Saved work in this browser."}</p></div>
          <button class="secondary-action" id="exportStudyProgress" type="button">Export progress</button>
        </header>
        <p class="progress-action-status" role="status"></p>
        <div id="studyExportTools" class="study-export-tools" hidden>
          <button class="secondary-action" id="copyStudyExport" type="button">Copy progress JSON</button>
          <textarea id="studyExportJson" readonly rows="6" aria-label="Progress JSON" hidden></textarea>
        </div>
        <div class="study-metrics" id="studyMetrics"></div>
        <section class="study-progress-panel" aria-labelledby="savedStudyWorkTitle">
          <h2 id="savedStudyWorkTitle">Saved work</h2><ul id="savedStudyWork" class="study-work-list"></ul>
        </section>
        <section class="study-progress-panel" aria-labelledby="studyHistoryTitle">
          <div class="study-history-heading"><div><h2 id="studyHistoryTitle">Help and attempt history</h2>
          <p>A check is assisted when you used help for that activity since its previous check. Self-ratings are listed separately.</p></div>
          <label>Show <select id="studyHistoryFilter"><option value="all">All activity</option><option value="help">Help used</option>
          <option value="check">Checks</option><option value="rating">Self-ratings</option></select></label></div>
          <ul class="study-event-list" id="studyHistoryList"></ul>
          <button type="button" class="secondary-action" id="moreStudyHistory" hidden>Show more history</button>
        </section>
        <section class="study-progress-panel progress-settings" aria-labelledby="studySettingsTitle">
          <h2 id="studySettingsTitle">${study.isTemporary ? "Temporary session" : "Shared device and reset"}</h2>
          <p>${study.isTemporary ? "End the session to clear its drafts, progress and help history."
            : "A temporary session starts empty and keeps its work separate from existing saved progress."}</p>
          <div class="action-row">
            ${study.isTemporary ? '<button class="secondary-action" type="button" id="endTemporary">End temporary session</button>'
              : '<button class="secondary-action" type="button" id="startTemporary">Start temporary session</button>'}
            <button class="secondary-action reset-study-action" type="button" id="resetStudyProgress">${study.isTemporary ? "Reset temporary work" : "Reset saved progress"}</button>
          </div>
        </section>`;
      refresh();
      area.querySelector("#studyHistoryFilter").addEventListener("change",() => { limit = 12; renderHistory(); });
      area.querySelector("#moreStudyHistory").addEventListener("click",() => { limit += 12; renderHistory(); });
    }

    const status = area.querySelector(".progress-action-status");
    area.querySelector("#startTemporary")?.addEventListener("click",() => {
      try { study.startTemporary(); }
      catch { status.textContent = "This browser could not start a temporary session."; }
    });
    area.querySelector("#endTemporary")?.addEventListener("click",study.endTemporary);
    area.querySelector("#exportStudyProgress")?.addEventListener("click",() => {
      try { download(); }
      catch { status.textContent = "Progress could not be exported from this browser."; }
    });
    area.querySelector("#resetStudyProgress")?.addEventListener("click",() => {
      if (!confirm(`Clear all ICT450 drafts, placements, ratings and study history ${study.isTemporary ? "in this temporary session" : "saved in this browser"}?`)) return;
      try { study.clearProgress(); location.reload(); }
      catch { status.textContent = "This browser could not clear all study records."; }
    });
  }

  window.ICT450_PROGRESS = {render,refresh};
})();
