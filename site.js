"use strict";

const root = document.documentElement;
const theme = document.getElementById("theme-switch");
function labelThemeSwitch() {
  const label = root.dataset.theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
  theme.setAttribute("aria-label", label);
  theme.title = label;
}
theme.addEventListener("click", () => {
  const dark = root.dataset.theme !== "dark";
  if (dark) root.dataset.theme = "dark";
  else delete root.dataset.theme;
  try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch {}
  labelThemeSwitch();
});
labelThemeSwitch();
theme.parentElement.hidden = false;

// Keep the navigation in sync when scrolling, including short sections at the end.
const navItems = [...document.querySelectorAll("nav a")];
const sections = navItems.map(item => document.querySelector(item.hash));
const header = document.querySelector(".site-header");
function updateNav() {
  const edge = header.offsetHeight + Math.min(150, innerHeight * 0.22);
  let active = 0;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= edge) active = index;
  });
  if (Math.ceil(scrollY + innerHeight) >= root.scrollHeight - 2) active = sections.length - 1;
  navItems.forEach((item, index) => {
    if (index === active) item.setAttribute("aria-current", "location");
    else item.removeAttribute("aria-current");
  });
}
window.addEventListener("scroll", updateNav, {passive: true});
window.addEventListener("resize", updateNav);
window.addEventListener("load", updateNav);
updateNav();

// Without JavaScript, all publications and primary-source links are still visible.
const papers = [...document.querySelectorAll(".paper")];
const dialog = document.getElementById("citation");
const entry = document.getElementById("bib-entry");
const result = document.getElementById("copy-result");
if (typeof dialog.showModal === "function") {
  papers.forEach(paper => {
    const trigger = paper.querySelector(".citation-trigger");
    trigger.hidden = false;
    trigger.addEventListener("click", () => {
      entry.textContent = paper.querySelector(".bibtex").content.textContent.trim();
      result.textContent = "";
      dialog.showModal();
      entry.parentElement.scrollTop = 0;
    });
  });
  document.getElementById("dismiss").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  document.getElementById("copy-bib").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(entry.textContent);
      result.textContent = "Copied";
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(entry);
      selection.removeAllRanges();
      selection.addRange(range);
      result.textContent = "Text selected. Use your device’s Copy command.";
    }
  });
}

// Links to the original images continue to work without JavaScript.
const viewer = document.getElementById("figure-viewer");
if (typeof viewer.showModal === "function") {
  const art = Array.from(document.querySelectorAll(".paper-figure"));
  const box = document.getElementById("full-figure");
  const large = document.getElementById("large-figure");
  const zoom = document.getElementById("zoom-figure");
  const source = document.getElementById("source-figure");
  let current = 0;

  function magnify(on, x = 0.5, y = 0.5) {
    box.classList.toggle("expanded", on);
    zoom.setAttribute("aria-pressed", String(on));
    zoom.querySelector("span").textContent = on ? "Fit to window" : "Zoom in";
    box.scrollLeft = on ? x * box.scrollWidth - box.clientWidth / 2 : 0;
    box.scrollTop = on ? y * box.scrollHeight - box.clientHeight / 2 : 0;
  }

  function displayFigure(index) {
    current = (index + art.length) % art.length;
    const thumb = art[current];
    const paper = thumb.closest("article");
    const info = thumb.dataset;
    const venue = paper.querySelector(".venue").textContent;
    document.getElementById("figure-label").textContent = venue + " · Fig. " + info.figure;
    document.getElementById("figure-position").textContent = (current + 1) + " / " + art.length;
    document.getElementById("figure-title").textContent = paper.querySelector("h3").textContent;
    document.getElementById("figure-caption").textContent = info.caption;
    large.alt = thumb.querySelector("img").alt;
    large.src = thumb.querySelector("img").src;
    source.href = paper.querySelector(".paper-links a").href + "#page=" + info.page;
    source.querySelector("span").textContent = "PDF · page " + info.page;
    magnify(false);
    viewer.scrollTop = 0;
  }
  art.forEach((thumb, index) => {
    thumb.setAttribute("aria-haspopup", "dialog");
    thumb.setAttribute("aria-controls", viewer.id);
    thumb.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      displayFigure(index);
      viewer.showModal();
    });
  });
  zoom.addEventListener("click", () => magnify(!box.classList.contains("expanded")));
  box.addEventListener("click", event => {
    const r = large.getBoundingClientRect();
    magnify(!box.classList.contains("expanded"), (event.clientX-r.left)/r.width, (event.clientY-r.top)/r.height);
  });
  document.getElementById("previous-figure").addEventListener("click", () => displayFigure(current - 1));
  document.getElementById("next-figure").addEventListener("click", () => displayFigure(current + 1));
  document.getElementById("dismiss-figure").addEventListener("click", () => viewer.close());
  viewer.addEventListener("keydown", event => {
    if (event.target === box && box.classList.contains("expanded")) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      displayFigure(current + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });
  viewer.addEventListener("click", event => {
    if (event.target !== viewer) return;
    const bounds = viewer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
  });
}
