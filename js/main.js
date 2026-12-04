(() => {
  const root = document.documentElement;
  const prefersDarkScheme = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  let userThemeOverride = false;
  const getSystemTheme = () => prefersDarkScheme?.matches ? 'dark' : 'light';
  root.dataset.theme = getSystemTheme();
  root.dataset.configPosition = window.StripeMaker.settings.get('configBarPosition');

  document.addEventListener("DOMContentLoaded", () => {
    const toolbar = document.getElementById("configBar");
    const buttons = [...toolbar.querySelectorAll("[data-editor]")];
    const select = document.getElementById("select");
    const settings = document.getElementById("settings");
    const download = document.getElementById("download");
    const darkMode = document.getElementById("darkMode");
    const help = document.getElementById("helpButton");
    const history = toolbar.querySelector(".historyBar");

    const popovers = ['sheetsMenu', 'downloadMenu', 'settingsMenu', 'intersectionsEditor'].map(id => ({
      menu: document.getElementById(id), button: buttons.find(button => button.dataset.editor === id),
    }));
    function positionPopovers() {
      const bar = toolbar.getBoundingClientRect();
      if (!bar.height) return;
      root.style.setProperty("--config-bar-space", `${bar.height}px`);
      const navBottom = document.querySelector(".site-navigation").getBoundingClientRect().bottom;
      const position = toolbar.dataset.position;
      const gap = 10;
      for (const { menu, button } of popovers) {
        if (menu.hidden) continue;
        const anchor = button.getBoundingClientRect();
        const side = position === "right";
        const low = position === "top" ? bar.bottom : navBottom;
        const high = position === "bottom" ? bar.top : window.innerHeight;
        menu.style.maxWidth = side ? `${Math.max(0, bar.left - 2 * gap)}px` : "";
        menu.style.maxHeight = `${Math.max(0, high - low - 2 * gap)}px`;
        const left = side ? bar.left - menu.offsetWidth - gap : anchor.left;
        menu.style.left = `${Math.max(gap, Math.min(left, window.innerWidth - menu.offsetWidth - gap))}px`;
        menu.style.top = position === "bottom" ? "" : `${Math.max(low + gap, Math.min(side ? bar.top : low + gap, high - menu.offsetHeight - gap))}px`;
        menu.style.bottom = position === "bottom" ? `${window.innerHeight - high + gap}px` : "";
      }
    }

    function positionToolbar() {
      const position = window.StripeMaker.settings.get('configBarPosition');
      root.dataset.configPosition = position;
      if (position !== toolbar.dataset.position) {
        toolbar.dataset.position = position;
        if (position === "right") {
          history.prepend(select);
          toolbar.append(settings, download, darkMode, help, history);
        } else {
          toolbar.append(select, download, settings, darkMode, history, help);
        }
      }
      positionPopovers();
    }

    // Editor panels opened from the sheet rather than the toolbar, and the
    // toolbar button each one belongs to.
    const panels = { matchLineEditor: "elementsEditor", intersectionEditor: "intersectionsEditor", signAssemblyEditor: "signsEditor" };
    function showEditor(id) {
      buttons.forEach(button => {
        const selected = button.dataset.editor === (panels[id] ?? id);
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-expanded", String(selected));
        document.getElementById(button.dataset.editor).hidden = button.dataset.editor !== id;
      });
      for (const panel of Object.keys(panels)) document.getElementById(panel).hidden = panel !== id;
      positionPopovers();
    }

    buttons.forEach(button => {
      button.addEventListener("click", () => {
        // From a sheet-opened panel, the button returns to its own menu.
        showEditor(document.getElementById(button.dataset.editor).hidden ? button.dataset.editor : null);
      });
    });

    document.addEventListener("click", event => {
      if (event.target.closest("dialog")) return;
      if (popovers.some(({ menu, button }) => !menu.hidden && !event.composedPath().includes(menu) && !event.composedPath().includes(button))) {
        showEditor(null);
      }
    });
    document.addEventListener("keydown", event => {
      if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
      const activeButton = buttons.find(button => button.getAttribute("aria-expanded") === "true");
      showEditor(null);
      activeButton?.focus();
    });
    window.addEventListener("resize", positionPopovers);
    toolbar.addEventListener("scroll", positionPopovers);
    document.addEventListener("settingschange", event => {
      if (event.detail?.key === "configBarPosition") positionToolbar();
    });
    const resizeObserver = new ResizeObserver(positionPopovers);
    resizeObserver.observe(toolbar);
    for (const { menu } of popovers) resizeObserver.observe(menu);
    positionToolbar();

    function updateDarkMode() {
      const dark = root.dataset.theme === "dark";
      darkMode.setAttribute("aria-pressed", String(dark));
      darkMode.title = dark ? "Light mode" : "Dark mode";
      darkMode.setAttribute("aria-label", darkMode.title);
      darkMode.querySelector(".material-symbols-outlined").textContent = dark ? "light_mode" : "dark_mode";
      darkMode.querySelector(".configLabel").textContent = darkMode.title;
    }
    function applyTheme(theme) {
      root.dataset.theme = theme;
      updateDarkMode();
    }
    function syncThemeWithSystem() {
      const systemTheme = getSystemTheme();
      if (!userThemeOverride) applyTheme(systemTheme);
      else if (root.dataset.theme === systemTheme) userThemeOverride = false;
    }
    darkMode.addEventListener("click", () => {
      const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme);
      userThemeOverride = nextTheme !== getSystemTheme();
    });
    syncThemeWithSystem();
    if (typeof prefersDarkScheme?.addEventListener === 'function') {
      prefersDarkScheme.addEventListener('change', syncThemeWithSystem);
    } else if (typeof prefersDarkScheme?.addListener === 'function') {
      prefersDarkScheme.addListener(syncThemeWithSystem);
    }

    Object.assign(window.StripeMaker ??= {}, { showEditor });

    // Select (selection mode, copy and paste) lives in selection.js; Clear all in sheets.js.
  });
})();
