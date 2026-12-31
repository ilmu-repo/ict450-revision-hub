(() => {
  "use strict";
  const legacyKey = "ict450-practice-studio-v1";
  const resetKey = "ict450-practice-history-reset";
  const prefix = "ict450-practice-history:";
  const fields = ["reviewed", "sqlAttempted"];
  const data = window.ICT450_PRACTICE_DATA;
  const ids = {
    reviewed: data.practice.map((item) => item.id),
    sqlAttempted: data.sql.map((item) => item.id),
  };
  const temporary = new Map();
  let temporaryReset;

  function generation() {
    try { return window.ICT450_STUDY.getItem(resetKey) || "original"; }
    catch { return "original"; }
  }

  const itemKey = (epoch, field, id) => `${prefix}${epoch}:${field}:${id}`;

  function snapshot() {
    const epoch = temporaryReset || generation();
    let legacy = {};
    try {
      if (epoch === "original") legacy = JSON.parse(window.ICT450_STUDY.getItem(legacyKey) || "{}") || {};
    } catch { /* An unreadable legacy record is ignored. */ }
    return Object.fromEntries(fields.map((field) => {
      const oldIds = new Set(Array.isArray(legacy[field]) ? legacy[field] : []);
      const saved = ids[field].filter((id) => {
        const key = itemKey(epoch, field, id);
        if (oldIds.has(id) || temporary.has(key)) return true;
        try { return window.ICT450_STUDY.getItem(key) === "1"; }
        catch { return false; }
      });
      return [field, saved];
    }));
  }

  function record(field, id) {
    if (!ids[field]?.includes(id)) return;
    const key = itemKey(temporaryReset || generation(), field, id);
    try { window.ICT450_STUDY.setItem(key, "1"); }
    catch { temporary.set(key, true); }
  }

  function reset() {
    const epoch = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
    temporary.clear();
    try {
      window.ICT450_STUDY.setItem(resetKey, epoch);
      temporaryReset = undefined;
    } catch {
      temporaryReset = epoch;
      return;
    }
    try {
      window.ICT450_STUDY.removeItem(legacyKey);
      const obsolete = window.ICT450_STUDY.keys().filter((key) =>
        key.startsWith(prefix) && !key.startsWith(`${prefix}${epoch}:`));
      // Another tab may have reset again while this tab collected keys.
      if (generation() === epoch) obsolete.forEach((key) => window.ICT450_STUDY.removeItem(key));
    } catch { /* The generation already makes older events invisible. */ }
  }

  const isHistoryKey = (key) => key === null || key === legacyKey || key === resetKey || key.startsWith(prefix);
  window.ICT450_PRACTICE_HISTORY = { snapshot, record, reset, isHistoryKey };
})();
