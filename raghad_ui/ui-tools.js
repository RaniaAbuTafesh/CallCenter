// Voice tools, browser side.
//
// The bot (server) decides WHICH tool to call; this file decides HOW the screen
// changes, because only the browser knows where the user is right now:
//   - not on the target screen  -> goTo(screen + "#section")   (client-side, no reload)
//   - already on it             -> only move UI state (focus / spotlight / highlight)
// The result goes back to the bot, which turns it into a short hint for the model.

import { goTo, currentPath } from "./nav.js";
import { SCREENS } from "./router.js";
import { getState, setState, updateBooking } from "./store.js";
import {
  CATEGORIES, PRODUCTS, CENTERS, PHARMACY_AREAS,
  BOOKING_FIELDS, BOOKING_REQUIRED, bestMatch,
} from "./site-data.js";
import { getLang, setLang, pick } from "./i18n.js";

/**
 * Make sure the user is looking at `screen`. Every tool calls this first,
 * including tools that change state, so the user always sees the effect even
 * if they were on another page when they spoke.
 * Returns { navigated } so the tool can skip its own scroll after a route change.
 */
export function ensureScreen(screen, anchor = "") {
  const path = SCREENS[screen];
  if (!path) throw new Error(`unknown screen ${screen}`);
  if (currentPath() !== path) {
    goTo(anchor ? `${path}#${anchor}` : path);
    return { navigated: true };
  }
  return { navigated: false };
}

/** Show a section: navigate with its anchor, or just focus it if already there. */
function showSection(screen, sectionId, extra = {}) {
  const { navigated } = ensureScreen(screen, sectionId);
  if (!navigated) setState({ focusSectionId: sectionId, spotlightId: null, ...extra });
  else if (Object.keys(extra).length) setState(extra);
  return navigated;
}

const CATEGORY_SECTION = { aminotherapy_care: "amino-care", bath_packages: "bath" };
const AMINO_SECTION = { about: "amino-about", steps: "amino-steps", prices: "amino-prices", branches: "amino-branches", booking: "booking" };

const missingRequired = (fields) =>
  BOOKING_REQUIRED.filter((k) => !String(fields[k] || "").trim()).map((k) => pick(BOOKING_FIELDS.find((f) => f.key === k), "label"));

/** Match free text (Arabic or English) against items that have an Arabic and an English name. */
function matchBoth(text, items, arKey, enKey) {
  const a = bestMatch(text, items, arKey);
  const e = bestMatch(text, items, enKey);
  return e.score > a.score ? e : a;
}

export const TOOLS = {
  show_product_category({ category }) {
    const id = CATEGORY_SECTION[category] ?? category;
    const cat = CATEGORIES.find((c) => c.id === id);
    if (!cat) return { shown: false, reason: "unknown_category" };
    const navigated = showSection("products", id);
    return {
      shown: true, navigated, category: pick(cat, "title"),
      in_stock: cat.items.filter((i) => !i.out).length,
    };
  },

  show_product({ product }) {
    const { item, score } = matchBoth(product, PRODUCTS, "name", "en");
    if (!item || score < 30) {
      const near = PRODUCTS.map((p) => ({ p, s: matchBoth(product, [p], "name", "en").score }))
        .sort((a, b) => b.s - a.s).slice(0, 3).filter((x) => x.s > 0).map((x) => (getLang() === "en" ? x.p.en : x.p.name));
      return { shown: false, found: false, closest: near };
    }
    const { navigated } = ensureScreen("products");
    // Single the card out; the page scrolls it to the middle of the screen.
    setState({ spotlightId: item.id, focusSectionId: null });
    return {
      shown: true, navigated, found: true,
      name: getLang() === "en" ? item.en : item.name,
      category: getLang() === "en" ? item.categoryTitleEn : item.categoryTitle,
      price: item.price, was: item.was ?? null, out_of_stock: !!item.out,
    };
  },

  open_aminotherapy_section({ section }) {
    const id = AMINO_SECTION[section];
    if (!id) return { shown: false, reason: "unknown_section" };
    const navigated = showSection("aminotherapy", id, section === "prices" ? { highlightId: "amino-price" } : {});
    return { shown: true, navigated, section };
  },

  show_order_info({ topic }) {
    if (!["delivery", "payment", "returns"].includes(topic)) return { shown: false, reason: "unknown_topic" };
    const navigated = showSection("orders", topic);
    return { shown: true, navigated, topic };
  },

  show_branches({ area = "" }) {
    const text = String(area || "").trim();
    if (text) {
      const targets = [
        ...CENTERS.map((c) => ({ id: c.id, name: `${c.area} ${c.name}`, en: `${c.areaEn} ${c.nameEn}`, label: pick(c, "name"), kind: "center" })),
        ...PHARMACY_AREAS.map((a) => ({ id: a.id, name: a.area, en: a.areaEn, label: pick(a, "area"), kind: "pharmacies", count: a.items.length })),
      ];
      const { item, score } = matchBoth(text, targets, "name", "en");
      if (item && score >= 30) {
        const { navigated } = ensureScreen("branches");
        setState({ spotlightId: item.id, focusSectionId: null });
        return { shown: true, navigated, found: true, matched: item.label, kind: item.kind, pharmacies: item.count ?? 0 };
      }
    }
    const navigated = showSection("branches", "centers");
    return { shown: true, navigated, found: !text, matched: null };
  },

  show_about_raghad({ section }) {
    const id = section === "founder" ? "founder" : "story";
    const navigated = showSection("about", id);
    return { shown: true, navigated, section: id };
  },

  set_screen_language({ language }) {
    const lang = language === "en" ? "en" : "ar";
    const changed = setLang(lang);
    return { shown: true, changed, lang };
  },

  go_to_home() {
    const { navigated } = ensureScreen("home");
    if (!navigated) window.scrollTo({ top: 0, behavior: "smooth" });
    return { shown: true, navigated };
  },

  // -------------------------------------------------- state-changing (booking)
  start_booking_request() {
    const { navigated } = ensureScreen("aminotherapy", "booking");
    const b = getState().booking;
    const status = b.status === "sent" ? "filling" : b.status === "idle" ? "filling" : b.status;
    const fields = b.status === "sent" ? Object.fromEntries(BOOKING_FIELDS.map((f) => [f.key, ""])) : {};
    updateBooking({ open: true, status, fields, lastField: null });
    if (!navigated) setState({ focusSectionId: "booking" });
    const f = getState().booking.fields;
    return {
      shown: true, navigated,
      already_filled: BOOKING_FIELDS.filter((x) => f[x.key]).map((x) => x.label),
      missing_required: missingRequired(f),
    };
  },

  fill_booking_field({ field, value }) {
    if (!BOOKING_FIELDS.some((f) => f.key === field)) return { filled: false, reason: "unknown_field" };
    const { navigated } = ensureScreen("aminotherapy", "booking");
    updateBooking({ open: true, status: "filling", fields: { [field]: String(value ?? "").trim() }, lastField: field });
    if (!navigated) setState({ focusSectionId: "booking" });
    return { filled: true, navigated, field, missing_required: missingRequired(getState().booking.fields) };
  },

  submit_booking_request() {
    const { navigated } = ensureScreen("aminotherapy", "booking");
    if (!navigated) setState({ focusSectionId: "booking" });
    const b = getState().booking;
    const missing = missingRequired(b.fields);
    if (missing.length) return { ready: false, navigated, missing_required: missing };
    updateBooking({ open: true, status: "sending" });
    return { ready: true, navigated, fields: { ...b.fields } };
  },

  // Internal: the bot reports how sending the booking went.
  booking_status({ status }) {
    updateBooking({ status: status === "sent" ? "sent" : "error" });
    return { ok: true };
  },
};

/** Handle a server message; reply with the result if it was a UI command. */
export function handleServerMessage(data, client) {
  const msg = data?.type === "ui-command" ? data : data?.data?.type === "ui-command" ? data.data : null;
  if (!msg) return false;
  let result;
  try {
    const fn = TOOLS[msg.tool];
    result = fn ? fn(msg.args || {}) : { error: `unknown tool ${msg.tool}` };
    result = { ...result, lang: getLang() };
  } catch (e) {
    console.error("[ui-tools]", e);
    result = { error: String(e?.message || e) };
  }
  console.debug("[ui-tools]", msg.tool, msg.args, "->", result);
  try {
    client?.sendClientMessage("ui-result", { id: msg.id, result });
  } catch (e) {
    console.warn("[ui-tools] could not send result", e);
  }
  return true;
}
