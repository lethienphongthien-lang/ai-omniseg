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

const currentMobileLink = document.querySelector('.navbar-mobile a[aria-current="page"]');
if (currentMobileLink) {
  const menu = currentMobileLink.closest(".navbar-mobile");
  const link = currentMobileLink.getBoundingClientRect();
  const viewport = menu.getBoundingClientRect();
  menu.scrollLeft += link.left - viewport.left + (link.width - viewport.width) / 2;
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

const legacySections = {
  "gioi-thieu": ["van-de", "so-sanh", "khach-hang", "bac-si", "co-so-y-te", "sinh-vien", "nghien-cuu", "lo-trinh"],
  "tinh-nang": ["tinh-nang", "giai-phap", "phan-doan", "xem-3d", "dinh-luong", "xuat-du-lieu"],
  "mo-hinh": ["mo-hinh", "mo-hinh-nao", "mo-hinh-gan"],
  "du-lieu": ["tin-cay", "giay-phep"],
  "tai-ve": ["tai-ve"],
  "bang-gia": ["bang-gia"],
  "lien-he": ["lien-he", "faq", "gioi-han"],
};

const updateLocation = () => {
  const anchor = location.hash.slice(1);
  const target = document.getElementById(anchor);
  if (target && anchor === "gioi-han") target.open = true;

  if (!target && document.body.hasAttribute("data-site-home")) {
    const destination = Object.keys(legacySections).find((route) => legacySections[route].includes(anchor));
    if (destination) location.replace(destination + "/index.html" + location.hash);
  }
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

// Đếm lượt tải Windows: mốc cố định + download_count của GitHub Releases (công khai, tự +1 mỗi lượt tải).
const downloadCount = document.querySelector("[data-download-count=windows]");
if (downloadCount) {
  const base = Number(downloadCount.dataset.base) || 0;
  const show = (extra) => {
    downloadCount.querySelector("b").textContent = (base + extra).toLocaleString("vi-VN");
  };
  let cached = null;
  try { cached = JSON.parse(sessionStorage.getItem("dl-windows")); } catch (e) {}
  if (cached && Date.now() - cached.t < 600000) {
    show(cached.n);
  } else {
    fetch("https://api.github.com/repos/lethienphongthien-lang/ai-omniseg/releases?per_page=100", { headers: { Accept: "application/vnd.github+json" } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((releases) => {
        let n = 0;
        for (const rel of releases) for (const a of rel.assets) {
          if (/^OmniSeg-Setup\.exe$|^OmniSeg-windows\.zip$/.test(a.name)) n += a.download_count;
        }
        try { sessionStorage.setItem("dl-windows", JSON.stringify({ n, t: Date.now() })); } catch (e) {}
        show(n);
      })
      .catch(() => {});
  }
}
