// Navigation bridge.
//
// The voice tools run outside the router (they are triggered by messages from
// the bot), so they can't call the router directly. The router registers its
// navigate function here once it starts, and tools go through goTo().
//
// CRITICAL: navigation must stay client-side. A full page load (window.location,
// reload) tears down the WebRTC connection and ends the call mid-sentence.
// window.location is used only as a last resort, before any router exists.

let navigator = null;

/** Called once by the router with its client-side navigate(href) function. */
export function registerNavigator(fn) {
  navigator = typeof fn === "function" ? fn : null;
}

/** Go to an in-app href such as "/raghad/products#skin" without reloading. */
export function goTo(href) {
  if (navigator) {
    navigator(href);
    return true;
  }
  console.warn("[nav] No router registered yet; falling back to a full page load (this ends a live call).");
  window.location.assign(href);
  return false;
}

/** Current path, without the hash or query, and without a trailing slash (except the root). */
export function currentPath() {
  const p = window.location.pathname.replace(/\/+$/, "");
  return p === "" ? "/" : p;
}
