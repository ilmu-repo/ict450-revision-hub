(() => {
  "use strict";

  const root = new URL(".",document.currentScript.src);
  const sessionKey = "ict450-temporary-session-v1";
  const resetKey = "ict450-study-reset-v1";
  const eventPrefix = "ict450-study-event-v1:";
  const boardPrefix = "ict450-erd-activity-v1:";
  const sessionId = () => { try { return sessionStorage.getItem(sessionKey); } catch { return null; } };
  const resetVersion = () => { try { return localStorage.getItem(resetKey); } catch { return null; } };
  const session = sessionId();
  const version = session ? null : resetVersion();
  const prefix = session ? `${sessionKey}:${session}:` : "";
  const id = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const backend = () => session ? sessionStorage : localStorage;
  const active = () => sessionId() === session && (Boolean(session) || resetVersion() === version);
  let lastEventAt = 0;
  if (session) {
    const style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = new URL("study-session.css",root).href;
    document.head.append(style);
  }

  function getItem(key) {
    return backend().getItem(prefix + key);
  }

  function setItem(key,value) {
    if (!active()) throw new Error("This study session has ended.");
    backend().setItem(prefix + key,value);
  }

  function removeItem(key) {
    if (!active()) throw new Error("This study session has ended.");
    backend().removeItem(prefix + key);
  }

  function keys() {
    const store = backend();
    const scoped = [];
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i);
      if (key?.startsWith(prefix)) scoped.push(key.slice(prefix.length));
    }
    return scoped;
  }

  function studyKey(key) {
    return ["ict450-revision-activities-v1","ict450-practice-studio-v1","ict450-practice-history-reset"].includes(key)
      || /^ict450-(?:sql-(?:draft|activity)-v1:|practice-history:|study-event-v1:|erd-activity-v1:)/.test(key)
      || /^ict450-july(?:25|26)-q3c-working-v1$/.test(key)
      || /^ict450-(?:chen|crow)-[a-z0-9-]+-v\d+$/.test(key);
  }

  function readObject(key) {
    try {
      const value = JSON.parse(getItem(key));
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch { return {}; }
  }

  function exportRecords() {
    return Object.fromEntries(keys().filter(studyKey).sort().map((key) => [key,getItem(key)]));
  }

  function clearProgress() {
    if (!active()) throw new Error("This study session has ended.");
    const owned = keys().filter(studyKey);
    const store = backend();
    for (const key of owned) store.removeItem(prefix + key);
    if (!session) store.setItem(resetKey,id());
  }

  function events() {
    try {
      return keys().filter((key) => key.startsWith(eventPrefix)).map(readObject)
        .filter((entry) => Number.isFinite(entry.at) && ["help","check","rating"].includes(entry.kind)
          && typeof entry.tool === "string" && typeof entry.id === "string" && typeof entry.label === "string"
          && typeof entry.detail === "string" && Array.isArray(entry.aids))
        .sort((left,right) => right.at - left.at);
    } catch { return []; }
  }

  function record(kind,tool,item,label,detail,aids = []) {
    const at = lastEventAt = Math.max(lastEventAt + 1,Date.now());
    try { setItem(eventPrefix + id(),JSON.stringify({kind,tool,id:item,label,detail,aids,at})); }
    catch { /* Study remains available when saving is blocked. */ }
  }

  function recordHelp(tool,item,label,detail) {
    record("help",tool,item,label,detail);
  }

  function recordAttempt(tool,item,label,detail,{rating = false, guideShown = false} = {}) {
    const aids = new Set();
    for (const entry of events()) {
      if (entry.tool !== tool || entry.id !== item) continue;
      if (entry.kind !== "help") break;
      aids.add(entry.detail);
    }
    if (guideShown) aids.add("Answer guide viewed");
    record(rating ? "rating" : "check",tool,item,label,detail,[...aids]);
  }

  function touchBoard(key) {
    try { setItem(boardPrefix + key,String(Date.now())); } catch { /* Timestamp is optional. */ }
  }

  function clearHistory(tools) {
    try {
      for (const key of keys().filter((entry) => entry.startsWith(eventPrefix))) {
        if (tools.includes(readObject(key).tool)) removeItem(key);
      }
    } catch { /* Saved work is still handled by its own reset. */ }
  }

  function goTo(view) {
    const target = new URL("index.html" + view,root);
    if (location.href.split("#")[0] === target.href.split("#")[0]) {
      history.replaceState(null,"",target.hash);
      location.reload();
    } else location.replace(target);
  }

  function startTemporary() {
    if (session) return;
    sessionStorage.setItem(sessionKey,id());
    goTo("#progress");
  }

  function endTemporary() {
    if (!session || !active() || !confirm("End this temporary session and discard the study work in it?")) return;
    for (const key of keys()) sessionStorage.removeItem(prefix + key);
    sessionStorage.removeItem(sessionKey);
    goTo("#session-ended");
  }

  function revealSessionBanner() {
    if (!session) return;
    const banner = document.createElement("aside");
    banner.className = "temporary-session-banner";
    banner.setAttribute("aria-label","Temporary session");
    const title = document.createElement("strong");
    title.textContent = "Temporary session";
    const progress = document.createElement("a");
    progress.href = new URL("index.html#progress",root).href;
    progress.textContent = "Session progress";
    const end = document.createElement("button");
    end.type = "button";
    end.textContent = "End temporary session";
    end.addEventListener("click",endTemporary);
    banner.append(title,progress,end);
    const header = document.querySelector(".hub-header");
    if (header) header.after(banner); else document.body.prepend(banner);
  }

  window.addEventListener("pagehide",(event) => {
    if (event.persisted) document.documentElement.style.visibility = "hidden";
  });
  window.addEventListener("pageshow",() => {
    if (!active()) { location.reload(); return; }
    document.documentElement.style.removeProperty("visibility");
  });
  window.addEventListener("storage",(event) => {
    if (!session && (event.key === resetKey || event.key === null) && !active()) location.reload();
  });
  document.addEventListener("DOMContentLoaded",revealSessionBanner,{once:true});

  window.ICT450_STUDY = {
    getItem,setItem,removeItem,keys,readObject,exportRecords,clearProgress,recordHelp,recordAttempt,events,
    touchBoard,startTemporary,endTemporary,clearHistory,isTemporary:Boolean(session),
  };
})();
