/* SSIA Vanguard Chronicles platform requirements selector */
(() => {
  "use strict";
  const selector = document.getElementById("requirements-platform");
  if (!selector) return;
  const panels = document.querySelectorAll("[data-platform-panel]");
  const update = () => {
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.platformPanel !== selector.value;
    });
  };
  selector.addEventListener("change", update);
  update();
})();
