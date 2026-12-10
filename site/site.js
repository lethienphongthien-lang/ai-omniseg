"use strict";

const themeToggle = document.getElementById("themeToggle");
if (themeToggle) {
  const root = document.documentElement;
  const syncTheme = () => {
    const dark = root.dataset.theme === "dark";
    themeToggle.setAttribute("aria-pressed", String(dark));
    document.querySelector('meta[name="theme-color"]').content = dark ? "#0b1b2b" : "#f7faff";
  };
  syncTheme();
  themeToggle.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
    syncTheme();
  });
}

const search = document.querySelector("#site-search");
const openSearch = document.querySelector(".nav-search");
if (search && openSearch && typeof search.showModal === "function") {
  const field = search.querySelector("input");
  const empty = search.querySelector(".search-empty");
  const normalize = (value) => value.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
  const entries = [...search.querySelectorAll("li")].map((item) => [item, normalize(item.textContent)]);
  const filterSearch = () => {
    const words = normalize(field.value.trim()).split(/\s+/);
    let hasResults = false;
    for (const [item, label] of entries) {
      item.hidden = !words.every((word) => label.includes(word));
      if (!item.hidden) hasResults = true;
    }
    empty.hidden = hasResults;
  };

  openSearch.hidden = false;
  openSearch.addEventListener("click", () => {
    field.value = "";
    filterSearch();
    search.showModal();
  });
  field.addEventListener("input", filterSearch);
  field.addEventListener("keydown", (event) => {
    if (event.key === "Enter") search.querySelector("li:not([hidden]) a")?.click();
  });
  search.addEventListener("click", (event) => {
    if (event.target.closest("a")) search.close();
  });
}

const viewer = document.querySelector("#image-viewer");
if (viewer && typeof viewer.showModal === "function") {
  const image = viewer.querySelector("img");
  const title = viewer.querySelector("strong");
  let opener;
  for (const link of document.querySelectorAll("[data-zoom]")) {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      image.src = link.href;
      image.alt = link.querySelector("img").alt;
      title.textContent = "OmniSeg · " + link.dataset.imageTitle;
      viewer.showModal();
    });
  }
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener("close", () => opener?.focus());
}

const navLinks = document.querySelectorAll(".nav nav a");
const updateLocation = () => {
  const hash = location.hash || "#top";
  for (const link of navLinks) {
    if (link.hash === hash) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  if (hash === "#gioi-han") document.getElementById("gioi-han").open = true;
};
window.addEventListener("hashchange", updateLocation);
updateLocation();

const audienceTabs = document.querySelector(".audience-tabs");
if (audienceTabs) {
  const tabs = [...audienceTabs.querySelectorAll(".audience-tab")];
  const panels = tabs.map((tab) => document.getElementById(tab.hash.slice(1)));
  audienceTabs.setAttribute("role", "tablist");

  const selectAudience = (selected) => {
    tabs.forEach((tab, index) => {
      const active = tab === selected;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[index].hidden = !active;
    });
  };

  const activateAudience = (tab) => {
    selectAudience(tab);
    history.replaceState(history.state, "", tab.hash);
    updateLocation();
  };

  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;

    tab.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      activateAudience(tab);
    });

    tab.addEventListener("keydown", (event) => {
      const positions = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      if (event.key === " ") {
        event.preventDefault();
        activateAudience(tab);
      } else if (Object.hasOwn(positions, event.key)) {
        event.preventDefault();
        const next = tabs[positions[event.key]];
        activateAudience(next);
        next.focus();
      }
    });
  });

  const linkedAudience = () => tabs.find((tab) => tab.hash === location.hash);
  selectAudience(linkedAudience() || tabs[0]);

  window.addEventListener("hashchange", () => {
    const tab = linkedAudience();
    if (!tab) return;
    const panel = document.getElementById(tab.hash.slice(1));
    const wasHidden = panel.hidden;
    selectAudience(tab);
    if (wasHidden) panel.scrollIntoView({ block: "nearest" });
  });
}
