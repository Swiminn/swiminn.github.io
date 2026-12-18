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

const filters = document.getElementById("filters");
const publications = document.getElementById("publications");
const papers = [...document.querySelectorAll(".paper")];
const contribution = document.getElementById("contribution");
function selectYear(year) {
  for (const button of filters.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.year === year));
  }
  papers.forEach(paper => {
    paper.hidden = year !== "all" && year !== paper.dataset.year;
  });
  const visible = papers.filter(paper => !paper.hidden);
  contribution.hidden = !visible.some(paper => paper.querySelector(".authors sup"));
  document.getElementById("results").textContent = visible.length + (visible.length === 1 ? " publication" : " publications") +
    (year === "all" ? " in all years" : " in " + year);
  updateNav();
}
filters.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  selectYear(button.dataset.year);
  if (publications.getBoundingClientRect().top < header.offsetHeight) publications.scrollIntoView();
});
filters.hidden = false;
window.addEventListener("hashchange", () => {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches(".paper[hidden]")) {
    selectYear("all");
    target.scrollIntoView();
  }
});

// Without JavaScript, all publications and primary-source links are still visible.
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
