// Constants
const THEME = "theme";
const LIGHT = "light";
const DARK = "dark";
const PALETTE = "palette";

// Paleta: "warm" es el default; "cool" solo si el visitante la guardó
function getPalette(): string {
  return localStorage.getItem(PALETTE) === "cool" ? "cool" : "warm";
}

// Initial color scheme
// Can be "light", "dark", or empty string for system's prefers-color-scheme
const initialColorScheme = "";

function getPreferTheme(): string {
  // get theme data from local storage (user's explicit choice)
  const currentTheme = localStorage.getItem(THEME);
  if (currentTheme) return currentTheme;

  // return initial color scheme if it is set (site default)
  if (initialColorScheme) return initialColorScheme;

  // return user device's prefer color scheme (system fallback)
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? DARK
    : LIGHT;
}

// Use existing theme value from inline script if available, otherwise detect
let themeValue = window.theme?.themeValue ?? getPreferTheme();

function setPreference(): void {
  localStorage.setItem(THEME, themeValue);
  reflectPreference();
}

function reflectPreference(): void {
  document.firstElementChild?.setAttribute("data-theme", themeValue);

  const palette = getPalette();
  document.firstElementChild?.setAttribute("data-palette", palette);
  document
    .querySelectorAll<HTMLElement>("#palette-menu [data-palette]")
    .forEach(el =>
      el.setAttribute(
        "aria-checked",
        String(el.dataset.palette === palette)
      )
    );

  document.querySelector("#theme-btn")?.setAttribute("aria-label", themeValue);

  // Get a reference to the body element
  const body = document.body;

  // Check if the body element exists before using getComputedStyle
  if (body) {
    // Get the computed styles for the body element
    const computedStyles = window.getComputedStyle(body);

    // Get the background color property
    const bgColor = computedStyles.backgroundColor;

    // Set the background color in <meta theme-color ... />
    document
      .querySelector("meta[name='theme-color']")
      ?.setAttribute("content", bgColor);
  }
}

// Update the global theme API
if (window.theme) {
  window.theme.setPreference = setPreference;
  window.theme.reflectPreference = reflectPreference;
} else {
  window.theme = {
    themeValue,
    setPreference,
    reflectPreference,
    getTheme: () => themeValue,
    setTheme: (val: string) => {
      themeValue = val;
    },
  };
}

// Ensure theme is reflected (in case body wasn't ready when inline script ran)
reflectPreference();

function setThemeFeature(): void {
  // set on load so screen readers can get the latest value on the button
  reflectPreference();

  // now this script can find and listen for clicks on the control
  document.querySelector("#theme-btn")?.addEventListener("click", () => {
    themeValue = themeValue === LIGHT ? DARK : LIGHT;
    window.theme?.setTheme(themeValue);
    setPreference();
  });

  const paletteBtn = document.querySelector("#palette-btn");
  const paletteMenu = document.querySelector("#palette-menu");
  if (!paletteBtn || !paletteMenu) return;

  paletteBtn.addEventListener("click", e => {
    e.stopPropagation();
    const isOpen = paletteBtn.getAttribute("aria-expanded") === "true";
    paletteBtn.setAttribute("aria-expanded", String(!isOpen));
    paletteMenu.classList.toggle("hidden", isOpen);
  });

  paletteMenu.addEventListener("click", e => {
    const item = (e.target as Element).closest<HTMLElement>("[data-palette]");
    if (!item?.dataset.palette) return;
    localStorage.setItem(PALETTE, item.dataset.palette);
    reflectPreference();
    closePaletteMenu();
  });
}

function closePaletteMenu(): void {
  document.querySelector("#palette-btn")?.setAttribute("aria-expanded", "false");
  document.querySelector("#palette-menu")?.classList.add("hidden");
}

// Registrados una sola vez: consultan el DOM vigente tras cada navegación
document.addEventListener("click", closePaletteMenu);
document.addEventListener("keydown", e => {
  if (e.key === "Escape") closePaletteMenu();
});

// Set up theme features after page load
setThemeFeature();

// Runs on view transitions navigation
document.addEventListener("astro:after-swap", setThemeFeature);

// Set theme-color value before page transition
// to avoid navigation bar color flickering in Android dark mode
document.addEventListener("astro:before-swap", event => {
  const astroEvent = event;
  const bgColor = document
    .querySelector("meta[name='theme-color']")
    ?.getAttribute("content");

  if (bgColor) {
    astroEvent.newDocument
      .querySelector("meta[name='theme-color']")
      ?.setAttribute("content", bgColor);
  }
});

// sync with system changes
window
  .matchMedia("(prefers-color-scheme: dark)")
  .addEventListener("change", ({ matches: isDark }) => {
    themeValue = isDark ? DARK : LIGHT;
    window.theme?.setTheme(themeValue);
    setPreference();
  });
