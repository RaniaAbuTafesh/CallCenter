// Language: Arabic (default, RTL) or English (LTR).
// The voice tools can switch it (when the caller starts speaking English),
// and so can the toggle in the header. Pages re-render on change.

const KEY = "raghad.lang";
const listeners = new Set();

function initial() {
  const q = new URLSearchParams(location.search).get("lang");
  if (q === "en" || q === "ar") return q;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "en" || saved === "ar") return saved;
  } catch { /* storage blocked */ }
  return "ar";
}

let lang = initial();

export const getLang = () => lang;

/** Pick the string for the current language. */
export const L = (ar, en) => (lang === "en" ? en : ar);

/** Pick obj[key] or obj[key + "En"] for the current language. */
export const pick = (obj, key) => (lang === "en" && obj?.[`${key}En`]) || obj?.[key] || "";

export function setLang(next) {
  if (next !== "ar" && next !== "en") return false;
  if (next === lang) return false;
  lang = next;
  try { localStorage.setItem(KEY, lang); } catch { /* ignore */ }
  applyDocument();
  for (const fn of [...listeners]) fn(lang);
  return true;
}

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Strings in the persistent shell (header, assistant card, dock, footer).
const STR = {
  "nav.home": ["الرئيسية", "Home"],
  "nav.products": ["المنتجات", "Products"],
  "nav.aminotherapy": ["الأمينوثيرابي", "Aminotherapy"],
  "nav.orders": ["الطلبات والتوصيل", "Orders & delivery"],
  "nav.branches": ["الفروع", "Branches"],
  "nav.about": ["عن رغد", "About"],
  "nav.aria": ["صفحات الموقع", "Site pages"],
  "lang.switch": ["English", "عربي"],
  "lang.switchAria": ["Switch to English", "التحويل للعربي"],
  "voice.title": ["المساعدة الصوتية", "Voice assistant"],
  "voice.sub": ["احكي باللهجة اللي بتريحك، وهي بتسمعك وبترد عليكِ بالصوت.", "Speak Arabic or English. She listens and answers out loud."],
  "conv.title": ["نص المحادثة", "Conversation"],
  "conv.sub": ["كل اللي بتحكيه وردود المساعدة بيظهروا هون مباشرة.", "What you say and her replies show up here live."],
  "conv.clear": ["مسح", "Clear"],
  "conv.empty": ["لما تبدأ المكالمة، رح تظهر المحادثة هون.", "Start a call and the conversation appears here."],
  "drawer.close": ["سكّري المحادثة", "Close conversation"],
  "dock.title": ["المساعدة الصوتية", "Voice assistant"],
  "dock.hint": ["اضغطي لتشوفي المحادثة", "Tap to see the conversation"],
  "foot.service": ["خدمة العملاء", "Customer service"],
  "foot.hours": ["السبت إلى الخميس، 9 الصبح لـ 5 المسا", "Saturday to Thursday, 9 am to 5 pm"],
  "foot.address": ["العنوان", "Address"],
  "foot.addressText": ["شارع الأميرة زينب، خلدا، عمّان", "Princess Zeinab St., Khalda, Amman"],
  "foot.allPoints": ["كل نقاط البيع", "All points of sale"],
  "foot.follow": ["تابعونا", "Follow us"],
  "foot.demo": ["هاي نسخة تجريبية من المساعدة الصوتية لرغد أورجانكس.", "This is a demo of the Raghad Organics voice assistant."],
  "foot.official": ["الموقع الرسمي", "Official website"],
};

export const S = (key) => {
  const v = STR[key];
  return v ? (lang === "en" ? v[1] : v[0]) : key;
};

export function applyDocument() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
  document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = S(el.dataset.i18n)));
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => el.setAttribute("aria-label", S(el.dataset.i18nAria)));
}
