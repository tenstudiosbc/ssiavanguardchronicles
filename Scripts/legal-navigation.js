/* TSBC legal document navigation */
(() => {
  "use strict";
  document.querySelectorAll(".legal-toc").forEach((sidebar) => {
    const toggle = sidebar.querySelector(".legal-toc-toggle");
    const nav = sidebar.querySelector(".legal-toc-nav");
    if (!toggle || !nav) return;
    const mobile = window.matchMedia("(max-width: 760px)");
    const syncMode = () => {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.hidden = !mobile.matches;
      const icon = toggle.querySelector(".legal-toggle-icon");
      if (icon) icon.textContent = "＋";
    };
    toggle.addEventListener("click", () => {
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!expanded));
      nav.classList.toggle("is-open", !expanded);
      const icon = toggle.querySelector(".legal-toggle-icon");
      if (icon) icon.textContent = expanded ? "＋" : "－";
    });
    nav.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", () => {
        if (!mobile.matches) return;
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        const icon = toggle.querySelector(".legal-toggle-icon");
        if (icon) icon.textContent = "＋";
      });
    });
    if (mobile.addEventListener) mobile.addEventListener("change", syncMode);
    else if (mobile.addListener) mobile.addListener(syncMode);
    syncMode();
  });
})();
