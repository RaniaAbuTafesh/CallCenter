// Site content, taken from raghad_organics_knowledge.txt (jo.raghadorganics.com).
// Prices in JOD. `was` = price before discount. `out` = out of stock.

export const CATEGORIES = [
  {
    id: "hair", title: "العناية بالشعر", img: "img/hair.jpg",
    blurb: "للشعر الجاف والتالف والقشرة والتساقط.",
    items: [
      { name: "تريتمنت الشعر بالأرجان", price: 9 },
      { name: "زيوت الشعر بالأرجان", price: 22 },
      { name: "ماسك الشعر بالمايونيز", price: 12 },
      { name: "ماسك الأفوكادو", price: 15, was: 25 },
      { name: "بكج الأفوكادو", price: 25, was: 40 },
      { name: "تريتمنت المورينجا والتين الشوكي", price: 10, was: 15 },
      { name: "شامبو هايدراسورس", price: 14.9, note: "للترطيب" },
      { name: "شامبو بيوريفاينج", price: 14.9, note: "للقشرة والشعر الدهني" },
      { name: "فرشاة الشعر ضد التساقط", price: 8 },
      { name: "فرشاة الشعيرات المختلطة", price: 11 },
      { name: "بكج الشعر", price: 43, out: true },
      { name: "مجموعة العناية بشعر الرجال", price: 47 },
      { name: "منشفة الشعر Orange Petal", price: 13 },
    ],
  },
  {
    id: "amino-care", title: "مجموعة الأمينوثيرابي", img: "img/amino.jpg",
    blurb: "للعناية بالشعر بعد جلسة الأمينوثيرابي وللشعر التالف.",
    items: [
      { name: "مجموعة الأمينوثيرابي كاملة", price: 95 },
      { name: "ماسك الأمينوثيرابي (الإصلاح العميق)", price: 28 },
      { name: "شامبو الأمينوثيرابي المنخفض", price: 24 },
      { name: "بلسم الأمينوثيرابي", price: 24 },
      { name: "سيروم الأمينوثيرابي المخملي", price: 19 },
    ],
  },
  {
    id: "kids", title: "الأطفال", img: "img/products.jpg",
    blurb: "تركيبات لطيفة لشعر الأطفال.",
    items: [
      { name: "شامبو شعر الأطفال", price: 13.9 },
      { name: "بلسم شعر الأطفال", price: 13.9 },
      { name: "ليف إن للأطفال", price: 16.9 },
      { name: "زيت الشعر للأطفال", price: 16.9, note: "من عمر 6 أشهر" },
      { name: "مجموعة العناية بشعر الأطفال", price: 42 },
      { name: "بكج الأطفال Kids Package", price: 53 },
      { name: "ليفة الدبدوب الصغير للأطفال", price: 8 },
    ],
  },
  {
    id: "skin", title: "العناية بالبشرة", img: "img/skin.jpg",
    blurb: "تفتيح البشرة، حب الشباب، والبشرة الجافة.",
    items: [
      { name: "سيروم الألفا أربوتين الليلي", price: 23, note: "لا يُنصح به أثناء الحمل" },
      { name: "مقشر الجوجوبا والكاكاو", price: 16 },
      { name: "صابونة الكركم والشاي الأخضر", price: 6 },
      { name: "صابونة حليب الماعز والسمسم", price: 6 },
      { name: "بكج التفتيح للبشرة العادية أو الجافة", price: 43 },
      { name: "عرض تفتيح البشرة الدهنية", price: 43 },
      { name: "منشفة الوجه Orange Petal", price: 7 },
    ],
  },
  {
    id: "body", title: "العناية بالجسم", img: "img/products.jpg",
    blurb: "مقشرات، صابون، وزيوت للجسم.",
    items: [
      { name: "مقشر أوراق الورد", price: 17 },
      { name: "مقشر القهوة والزنجبيل", price: 18, out: true },
      { name: "غسول المناطق الحساسة", price: 12.5 },
      { name: "زيت جنين القمح والجوجوبا", price: 6.9 },
      { name: "صابونية الحمام الشرقي", price: 19 },
      { name: "مزيل عرق رغد أورجانكس", price: 12 },
      { name: "ليفة استحمام وتقشير الجسم والوجه", price: 9 },
      { name: "قفاز القطن العضوي", price: 6 },
      { name: "كيس القطن العضوي للاستحمام", price: 7 },
      { name: "ليفة القطن العضوي للظهر", price: 8.5 },
      { name: "منشفة الجسم Orange Petal", price: 16 },
      { name: "مجموعة مناشف Orange Petal", price: 32 },
    ],
  },
  {
    id: "bath", title: "بكجات الاستحمام", img: "img/products.jpg",
    blurb: "كل بكج فيه مقشر، صابونة مناطق حساسة، جل استحمام، لوشن، وبخاخ معطر.",
    items: [
      { name: "بكج لا دانتيل", price: 37 },
      { name: "بكج أورينتال مدموزيل", price: 37 },
      { name: "بكج سويس جاردنز", price: 37 },
      { name: "بكج ذا ليجند للرجال", price: 29 },
      { name: "بكج الحمام الشرقي", price: 43.9, out: true },
      { name: "هدية العروس", price: 43.9, out: true },
    ],
  },
  {
    id: "delicious", title: "رغد ديليشس", img: "img/products.jpg",
    blurb: "4 روائح: فانيلا، فراولة، كراميل، وعلكة.",
    items: [
      { name: "البوكس الكامل لكل رائحة", price: 54, note: "زيت وزبدة وبودرة وزبدة شفايف" },
      { name: "زبدة الجسم 100 مل", price: 20 },
      { name: "زيت الجسم 150 مل", price: 15 },
      { name: "بودرة الجسم اللامعة 25 غم", price: 15 },
      { name: "زبدة الشفايف 10 غم", price: 6 },
    ],
  },
  {
    id: "lenses", title: "العدسات الملونة", img: "img/products.jpg",
    blurb: "28 دينار للزوج. عرض: اشتري 1 واحصل على 1 مجاناً بـ 33.",
    items: [
      { name: "عدسات بترا", price: 28, was: 33 },
      { name: "عدسات عود", price: 28, was: 33 },
      { name: "عدسات غزالة", price: 28, was: 33, out: true },
      { name: "عدسات يافا", price: 28, was: 33 },
      { name: "عدسات رماد", price: 28 },
      { name: "عدسات ريحان", price: 28 },
      { name: "عدسات صدف", price: 28 },
      { name: "عدسات عجلون", price: 28 },
      { name: "عدسات نيل", price: 28 },
    ],
  },
  {
    id: "gifts", title: "هدايا وإضافات", img: "img/products.jpg",
    blurb: "بوكسات الهدايا والشنط.",
    items: [
      { name: "بوكس هدايا", price: 6, note: "أحمر، أخضر، أسود، أوف وايت" },
      { name: "شنطة جينز Denim Bag", price: 23 },
    ],
  },
];

// Stable ids: section = category id, item = p-<category>-<n>.
CATEGORIES.forEach((c) => c.items.forEach((it, i) => (it.id = `p-${c.id}-${i + 1}`)));

export const PRODUCTS = CATEGORIES.flatMap((c) => c.items.map((it) => ({ ...it, category: c.id, categoryTitle: c.title })));

export const CENTERS = [
  { id: "c-khalda", name: "مركز رغد المحارب", area: "خلدا، عمّان", detail: "مول لولو خلدا، شارع الأميرة زينب", phone: "06 222 2700" },
  { id: "c-irbid", name: "مركز الأمينوثيرابي إربد", area: "إربد", detail: "شارع وصفي التل، مجمع خريس التجاري", phone: "06 222 2700 تحويلة 4" },
  { id: "c-dallas", name: "مركز دالاس", area: "أمريكا", detail: "Irving, 5330 N MacArthur Blvd, Suite 116", phone: "" },
  { id: "c-erbil", name: "مركز أربيل", area: "العراق", detail: "Erbil Empire C6، الطابق الثالث", phone: "" },
];

// Pharmacies grouped by area (each group is one highlight target).
export const PHARMACY_AREAS = [
  { id: "a-khalda", area: "خلدا", items: [["صيدلية النرجس", "0775371900"], ["صيدلية بولنت", "0790706703"], ["صيدلية Drug Center", "0785968699"], ["صيدلية نبض خلدا", "0795607592"], ["صيدلية روحي", "0796388884"]] },
  { id: "a-abdullah", area: "شارع الملك عبدالله الثاني", items: [["صيدلية عالم الصحة", "0790966410"]] },
  { id: "a-makkah", area: "شارع مكة", items: [["صيدلية Drug Center", "0785955393"]] },
  { id: "a-rabieh", area: "الرابية", items: [["صيدلية روحي", "065532032"]] },
  { id: "a-5th", area: "الدوار الخامس", items: [["صيدلية روحي", "065935599"]] },
  { id: "a-kilo", area: "دوار الكيلو", items: [["صيدلية الرويال", "0795246545"]] },
  { id: "a-summaq", area: "أم السماق", items: [["صيدلية دانا", "0797984375"], ["صيدلية 911", "0791135911"], ["صيدلية كيرماكس", "0782209000"]] },
  { id: "a-waha", area: "دوار الواحة", items: [["صيدلية هيدروجين", "065530433"], ["صيدلية دوار الواحة", "0797234864"]] },
  { id: "a-madina", area: "شارع المدينة المنورة", items: [["صيدلية عمر", "0791018838"], ["صيدلية روحي فرع 1", "065513550"], ["صيدلية روحي فرع 2", "065511193"], ["صيدلية Drug Center", "0785968688"], ["Aster Orange بجانب كارفور", "065626443"], ["Aster Orange مقابل المحيط", "065543322"]] },
  { id: "a-tlaa", area: "تلاع العلي", items: [["صيدلية Drug Center", "0785953595"]] },
];

export const BOOKING_FIELDS = [
  { key: "name", label: "الاسم" },
  { key: "phone", label: "رقم الهاتف" },
  { key: "city", label: "المدينة" },
  { key: "hair_type", label: "نوع الشعر" },
  { key: "hair_length", label: "طول الشعر" },
  { key: "preferred_time", label: "الوقت المفضّل" },
];
export const BOOKING_REQUIRED = ["name", "phone", "city", "preferred_time"];

// ------------------------------------------------------------ Arabic matching
export function normalizeAr(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[ً-ْـ]/g, "") // harakat, tatweel
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .map((w) => (w.startsWith("ال") && w.length > 3 ? w.slice(2) : w))
    .map((w) => (w.startsWith("لل") && w.length > 3 ? w.slice(2) : w))
    .filter(Boolean)
    .join(" ");
}

/** Best match for free text among items with a `name`; returns {item, score}. */
export function bestMatch(text, items, key = "name") {
  const q = normalizeAr(text);
  if (!q) return { item: null, score: 0 };
  const qWords = q.split(" ");
  let best = { item: null, score: 0 };
  for (const it of items) {
    const n = normalizeAr(it[key]);
    let score = 0;
    if (n === q) score = 100;
    else if (n.includes(q)) score = 60 + q.length / n.length * 20;
    else {
      const nWords = n.split(" ");
      const hits = qWords.filter((w) => nWords.some((x) => x.startsWith(w) || w.startsWith(x))).length;
      score = (hits / qWords.length) * 50 + (hits / nWords.length) * 10;
    }
    if (score > best.score) best = { item: it, score };
  }
  return best;
}

export function formatPrice(n) {
  const s = Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, "");
  return `${s} د.أ`;
}
