(() => {
  "use strict";
  const dialog = document.getElementById("diagram-preview");
  if (!dialog || typeof dialog.showModal !== "function") return;
  const title = document.getElementById("diagram-title");
  const zoom = document.getElementById("diagram-zoom");
  const stage = dialog.querySelector(".diagram-stage");
  const image = stage.querySelector("img");
  let opener;

  function setZoom(active) {
    dialog.toggleAttribute("data-zoomed", active);
    zoom.setAttribute("aria-pressed", String(active));
    zoom.textContent = active ? "适应屏幕" : "放大细节";
    if (!active) stage.scrollTo(0, 0);
  }
  for (const link of document.querySelectorAll(".diagram-link")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      image.src = link.href;
      image.alt = link.querySelector("img").alt;
      title.textContent = link.getAttribute("aria-label").replace(/^放大/, "");
      setZoom(false);
      dialog.showModal();
    });
  }
  zoom.addEventListener("click", () => setZoom(!dialog.hasAttribute("data-zoomed")));
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => opener?.focus({ preventScroll: true }));
})();
