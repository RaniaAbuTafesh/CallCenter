// Client-side router (History API). Never reloads the page, so a live call
// keeps going while the screen changes. Registers itself with nav.js.

import { registerNavigator, currentPath } from "./nav.js";
import { PAGES, bindCues } from "./pages.js";
import { clearCues, setState } from "./store.js";
import { onLangChange } from "./i18n.js";

export const BASE = "/raghad";

// Screen name -> path. Only the router and the tool executor know these;
// the model never sees them.
export const SCREENS = {
  home: BASE,
  products: `${BASE}/products`,
  aminotherapy: `${BASE}/aminotherapy`,
  orders: `${BASE}/orders`,
  branches: `${BASE}/branches`,
  about: `${BASE}/about`,
};
const PATH_TO_SCREEN = Object.fromEntries(Object.entries(SCREENS).map(([k, v]) => [v, k]));

export function currentScreen() {
  return PATH_TO_SCREEN[currentPath()] ?? "home";
}

let view, onRoute;
let mounted = { cleanup: () => {} };

function render() {
  const screen = currentScreen();
  const page = PAGES[screen];

  mounted.cleanup();
  clearCues();
  view.classList.remove("is-entering");
  view.innerHTML = page.html();
  void view.offsetWidth;
  view.classList.add("is-entering");
  document.title = page.title();

  document.querySelectorAll("[data-nav]").forEach((a) => {
    const active = a.dataset.nav === screen;
    a.classList.toggle("is-active", active);
    if (active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });

  const cues = bindCues(view);
  const unmountPage = page.mount ? page.mount(view) : () => {};
  mounted = { cleanup: () => { cues.cleanup(); unmountPage(); } };

  onRoute?.(screen, view);

  const hash = decodeURIComponent(location.hash.slice(1));
  if (hash) {
    // Let the new page lay out, then focus the section through the store.
    requestAnimationFrame(() => setState({ focusSectionId: hash }));
  } else {
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}

/** Client-side navigation. Same page + hash = just focus the section. */
export function navigate(href) {
  const url = new URL(href, location.href);
  if (url.origin !== location.origin) {
    window.open(url.href, "_blank", "noopener");
    return;
  }
  const samePath = url.pathname.replace(/\/+$/, "") === location.pathname.replace(/\/+$/, "");
  if (samePath && url.search === location.search) {
    if (url.hash !== location.hash) history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    const id = decodeURIComponent(url.hash.slice(1));
    if (id) setState({ focusSectionId: id });
    else window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  history.pushState({}, "", url.pathname + url.search + url.hash);
  render();
}

export function startRouter({ viewEl, onRouteChange }) {
  view = viewEl;
  onRoute = onRouteChange;

  // In-app links: <a data-link href="/raghad/...">.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-link]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(a.getAttribute("href"));
  });
  window.addEventListener("popstate", render);
  // Switching language re-renders the page in place (same URL, no reload).
  onLangChange(() => render());

  // The bridge: from now on, goTo() uses client-side navigation.
  registerNavigator(navigate);
  render();
}
