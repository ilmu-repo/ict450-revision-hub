(() => {
  "use strict";

  const nav = document.querySelector(".quick-nav");
  const toggle = document.querySelector(".quick-nav-toggle");
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const entries = links.map((link) => ({
    link,
    target: document.getElementById(link.hash.slice(1)),
  })).filter(({target}) => target);
  if (!entries.length) {
    toggle.hidden = true;
    return;
  }

  const compact = window.matchMedia("(max-width:1240px)");
  function setOpen(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    setOpen(open);
    if (open) (nav.querySelector('[aria-current="location"]') || entries[0].link).focus();
  });
  entries.forEach(({link, target}) => link.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (compact.matches) setOpen(false);
    target.setAttribute("tabindex", "-1");
    target.focus({preventScroll:true});
  }));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });
  compact.addEventListener("change", () => setOpen(false));

  let frame = 0;
  function update() {
    frame = 0;
    const marker = window.innerHeight * .28;
    let active = entries[0];
    for (const entry of entries) {
      if (entry.target.getBoundingClientRect().top <= marker) active = entry;
    }
    for (const entry of entries) {
      const current = entry === active;
      entry.link.classList.toggle("is-active", current);
      if (current) entry.link.setAttribute("aria-current", "location");
      else entry.link.removeAttribute("aria-current");
    }
  }
  function scheduleUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  window.addEventListener("scroll", scheduleUpdate, {passive:true});
  window.addEventListener("resize", scheduleUpdate);
  window.addEventListener("load", scheduleUpdate);
  update();

  for (const [index, viewport] of [...document.querySelectorAll(".mini-diagram-wrap,.diagram-wrap")].entries()) {
    const diagram = viewport.querySelector("svg");
    if (!diagram) continue;
    if (!viewport.id) viewport.id = `worked-diagram-${index + 1}`;
    viewport.style.setProperty("--diagram-width", `${diagram.viewBox.baseVal.width}px`);
    const actions = document.createElement("div");
    actions.className = "diagram-actions";
    const fullSize = document.createElement("button");
    fullSize.type = "button";
    fullSize.textContent = "Full-size view";
    fullSize.setAttribute("aria-controls", viewport.id);
    fullSize.setAttribute("aria-pressed", "false");
    const hint = document.createElement("span");
    hint.textContent = "Scroll sideways to read the diagram.";
    hint.hidden = true;
    actions.append(fullSize, hint);
    viewport.before(actions);

    fullSize.addEventListener("click", () => {
      const wide = viewport.classList.toggle("is-full-size");
      fullSize.setAttribute("aria-pressed", String(wide));
      hint.hidden = !wide;
      if (wide) {
        viewport.tabIndex = 0;
        viewport.setAttribute("role", "region");
        viewport.setAttribute("aria-label", "Scrollable ERD diagram");
      } else {
        viewport.scrollLeft = 0;
        viewport.removeAttribute("tabindex");
        viewport.removeAttribute("role");
        viewport.removeAttribute("aria-label");
      }
    });
  }
})();
