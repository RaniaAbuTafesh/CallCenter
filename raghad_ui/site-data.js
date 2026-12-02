// Site content, taken from raghad_organics_knowledge.txt (jo.raghadorganics.com).
// Prices in JOD. `was` = price before discount. `out` = out of stock.

export const CATEGORIES = [
  {
    id: "hair", title: "العناية بالشعر", titleEn: 'Hair care', img: "img/hair.jpg",
    blurb: "للشعر الجاف والتالف والقشرة والتساقط.",
    blurbEn: 'For dry and damaged hair, dandruff and hair loss.',
    items: [
      { name: "تريتمنت الشعر بالأرجان", en: 'Argan hair treatment', price: 9 },
      { name: "زيوت الشعر بالأرجان", en: 'Argan hair oils', price: 22 },
      { name: "ماسك الشعر بالمايونيز", en: 'Mayonnaise hair mask', price: 12 },
      { name: "ماسك الأفوكادو", en: 'Avocado mask', price: 15, was: 25 },
      { name: "بكج الأفوكادو", en: 'Avocado set', price: 25, was: 40 },
      { name: "تريتمنت المورينجا والتين الشوكي", en: 'Moringa & prickly pear treatment', price: 10, was: 15 },
      { name: "شامبو هايدراسورس", en: 'Hydrasource shampoo', price: 14.9, note: "للترطيب", noteEn: 'For hydration' },
      { name: "شامبو بيوريفاينج", en: 'Purifying shampoo', price: 14.9, note: "للقشرة والشعر الدهني", noteEn: 'For dandruff and oily hair' },
      { name: "فرشاة الشعر ضد التساقط", en: 'Anti hair-loss brush', price: 8 },
      { name: "فرشاة الشعيرات المختلطة", en: 'Mixed-bristle brush', price: 11 },
      { name: "بكج الشعر", en: 'Hair set', price: 43, out: true },
      { name: "مجموعة العناية بشعر الرجال", en: "Men's hair care set", price: 47 },
      { name: "منشفة الشعر Orange Petal", en: 'Orange Petal hair towel', price: 13 },
    ],
  },
  {
    id: "amino-care", title: "مجموعة الأمينوثيرابي", titleEn: 'Aminotherapy care', img: "img/amino.jpg",
    blurb: "للعناية بالشعر بعد جلسة الأمينوثيرابي وللشعر التالف.",
    blurbEn: 'Aftercare for aminotherapy sessions and for damaged hair.',
    items: [
      { name: "مجموعة الأمينوثيرابي كاملة", en: 'Full aminotherapy set', price: 95 },
      { name: "ماسك الأمينوثيرابي (الإصلاح العميق)", en: 'Aminotherapy deep-repair mask', price: 28 },
      { name: "شامبو الأمينوثيرابي المنخفض", en: 'Aminotherapy low-poo shampoo', price: 24 },
      { name: "بلسم الأمينوثيرابي", en: 'Aminotherapy conditioner', price: 24 },
      { name: "سيروم الأمينوثيرابي المخملي", en: 'Aminotherapy velvet serum', price: 19 },
    ],
  },
  {
    id: "kids", title: "الأطفال", titleEn: 'Kids', img: "img/products.jpg",
    blurb: "تركيبات لطيفة لشعر الأطفال.",
    blurbEn: "Gentle formulas for children's hair.",
    items: [
      { name: "شامبو شعر الأطفال", en: 'Kids shampoo', price: 13.9 },
      { name: "بلسم شعر الأطفال", en: 'Kids conditioner', price: 13.9 },
      { name: "ليف إن للأطفال", en: 'Kids leave-in', price: 16.9 },
      { name: "زيت الشعر للأطفال", en: 'Kids hair oil', price: 16.9, note: "من عمر 6 أشهر", noteEn: 'From 6 months' },
      { name: "مجموعة العناية بشعر الأطفال", en: 'Kids hair care set', price: 42 },
      { name: "بكج الأطفال Kids Package", en: 'Kids Package', price: 53 },
      { name: "ليفة الدبدوب الصغير للأطفال", en: 'Little teddy bath sponge', price: 8 },
    ],
  },
  {
    id: "skin", title: "العناية بالبشرة", titleEn: 'Skin care', img: "img/skin.jpg",
    blurb: "تفتيح البشرة، حب الشباب، والبشرة الجافة.",
    blurbEn: 'Brightening, acne and dry skin.',
    items: [
      { name: "سيروم الألفا أربوتين الليلي", en: 'Alpha arbutin night serum', price: 23, note: "لا يُنصح به أثناء الحمل", noteEn: 'Not advised during pregnancy' },
      { name: "مقشر الجوجوبا والكاكاو", en: 'Jojoba & cocoa scrub', price: 16 },
      { name: "صابونة الكركم والشاي الأخضر", en: 'Turmeric & green tea soap', price: 6 },
      { name: "صابونة حليب الماعز والسمسم", en: 'Goat milk & sesame soap', price: 6 },
      { name: "بكج التفتيح للبشرة العادية أو الجافة", en: 'Brightening set, normal or dry skin', price: 43 },
      { name: "عرض تفتيح البشرة الدهنية", en: 'Brightening offer, oily skin', price: 43 },
      { name: "منشفة الوجه Orange Petal", en: 'Orange Petal face towel', price: 7 },
    ],
  },
  {
    id: "body", title: "العناية بالجسم", titleEn: 'Body care', img: "img/products.jpg",
    blurb: "مقشرات، صابون، وزيوت للجسم.",
    blurbEn: 'Scrubs, soaps and body oils.',
    items: [
      { name: "مقشر أوراق الورد", en: 'Rose petal scrub', price: 17 },
      { name: "مقشر القهوة والزنجبيل", en: 'Coffee & ginger scrub', price: 18, out: true },
      { name: "غسول المناطق الحساسة", en: 'Intimate wash', price: 12.5 },
      { name: "زيت جنين القمح والجوجوبا", en: 'Wheat germ & jojoba oil', price: 6.9 },
      { name: "صابونية الحمام الشرقي", en: 'Oriental bath soap', price: 19 },
      { name: "مزيل عرق رغد أورجانكس", en: 'Raghad Organics deodorant', price: 12 },
      { name: "ليفة استحمام وتقشير الجسم والوجه", en: 'Body & face exfoliating sponge', price: 9 },
      { name: "قفاز القطن العضوي", en: 'Organic cotton mitt', price: 6 },
      { name: "كيس القطن العضوي للاستحمام", en: 'Organic cotton bath pouch', price: 7 },
      { name: "ليفة القطن العضوي للظهر", en: 'Organic cotton back scrubber', price: 8.5 },
      { name: "منشفة الجسم Orange Petal", en: 'Orange Petal body towel', price: 16 },
      { name: "مجموعة مناشف Orange Petal", en: 'Orange Petal towel set', price: 32 },
    ],
  },
  {
    id: "bath", title: "بكجات الاستحمام", titleEn: 'Bath sets', img: "img/products.jpg",
    blurb: "كل بكج فيه مقشر، صابونة مناطق حساسة، جل استحمام، لوشن، وبخاخ معطر.",
    blurbEn: 'Each set has a scrub, intimate wash, shower gel, lotion and body mist.',
    items: [
      { name: "بكج لا دانتيل", en: 'La Dentelle set', price: 37 },
      { name: "بكج أورينتال مدموزيل", en: 'Oriental Mademoiselle set', price: 37 },
      { name: "بكج سويس جاردنز", en: 'Swiss Gardens set', price: 37 },
      { name: "بكج ذا ليجند للرجال", en: 'The Legend set for men', price: 29 },
      { name: "بكج الحمام الشرقي", en: 'Oriental bath set', price: 43.9, out: true },
      { name: "هدية العروس", en: "Bride's gift", price: 43.9, out: true },
    ],
  },
  {
    id: "delicious", title: "رغد ديليشس", titleEn: 'Raghad Delicious', img: "img/products.jpg",
    blurb: "4 روائح: فانيلا، فراولة، كراميل، وعلكة.",
    blurbEn: '4 scents: vanilla, strawberry, caramel and bubble gum.',
    items: [
      { name: "البوكس الكامل لكل رائحة", en: 'Full box, any scent', price: 54, note: "زيت وزبدة وبودرة وزبدة شفايف", noteEn: 'Oil, butter, powder and lip butter' },
      { name: "زبدة الجسم 100 مل", en: 'Body butter 100 ml', price: 20 },
      { name: "زيت الجسم 150 مل", en: 'Body oil 150 ml', price: 15 },
      { name: "بودرة الجسم اللامعة 25 غم", en: 'Shimmer body powder 25 g', price: 15 },
      { name: "زبدة الشفايف 10 غم", en: 'Lip butter 10 g', price: 6 },
    ],
  },
  {
    id: "lenses", title: "العدسات الملونة", titleEn: 'Coloured lenses', img: "img/products.jpg",
    blurb: "28 دينار للزوج. عرض: اشتري 1 واحصل على 1 مجاناً بـ 33.",
    blurbEn: 'JOD 28 a pair. Offer: buy 1 get 1 free for 33.',
    items: [
      { name: "عدسات بترا", en: 'Petra lenses', price: 28, was: 33 },
      { name: "عدسات عود", en: 'Oud lenses', price: 28, was: 33 },
      { name: "عدسات غزالة", en: 'Ghazaleh lenses', price: 28, was: 33, out: true },
      { name: "عدسات يافا", en: 'Yafa lenses', price: 28, was: 33 },
      { name: "عدسات رماد", en: 'Ramad lenses', price: 28 },
      { name: "عدسات ريحان", en: 'Rayhan lenses', price: 28 },
      { name: "عدسات صدف", en: 'Sadaf lenses', price: 28 },
      { name: "عدسات عجلون", en: 'Ajloun lenses', price: 28 },
      { name: "عدسات نيل", en: 'Nile lenses', price: 28 },
    ],
  },
  {
    id: "gifts", title: "هدايا وإضافات", titleEn: 'Gifts & extras', img: "img/products.jpg",
    blurb: "بوكسات الهدايا والشنط.",
    blurbEn: 'Gift boxes and bags.',
    items: [
      { name: "بوكس هدايا", en: 'Gift box', price: 6, note: "أحمر، أخضر، أسود، أوف وايت", noteEn: 'Red, green, black, off-white' },
      { name: "شنطة جينز Denim Bag", en: 'Denim bag', price: 23 },
    ],
  },
];

// Stable ids: section = category id, item = p-<category>-<n>.
CATEGORIES.forEach((c) => c.items.forEach((it, i) => (it.id = `p-${c.id}-${i + 1}`)));

export const PRODUCTS = CATEGORIES.flatMap((c) =>
  c.items.map((it) => ({ ...it, category: c.id, categoryTitle: c.title, categoryTitleEn: c.titleEn }))
);

export const CENTERS = [
  { id: "c-khalda", name: "مركز رغد المحارب", area: "خلدا، عمّان", detail: "مول لولو خلدا، شارع الأميرة زينب", nameEn: 'Raghad Al-Mharib Centre', areaEn: 'Khalda, Amman', detailEn: 'Lulu Mall Khalda, Princess Zeinab St.', phone: "06 222 2700" },
  { id: "c-irbid", name: "مركز الأمينوثيرابي إربد", area: "إربد", detail: "شارع وصفي التل، مجمع خريس التجاري", nameEn: 'Aminotherapy Centre Irbid', areaEn: 'Irbid', detailEn: 'Wasfi Al-Tal St., Khrais complex', phone: "06 222 2700 تحويلة 4" },
  { id: "c-dallas", name: "مركز دالاس", area: "أمريكا", detail: "Irving, 5330 N MacArthur Blvd, Suite 116", nameEn: 'Dallas Centre', areaEn: 'USA', detailEn: 'Irving, 5330 N MacArthur Blvd, Suite 116', phone: "" },
  { id: "c-erbil", name: "مركز أربيل", area: "العراق", detail: "Erbil Empire C6، الطابق الثالث", nameEn: 'Erbil Centre', areaEn: 'Iraq', detailEn: 'Erbil Empire C6, 3rd floor', phone: "" },
];

// Pharmacies grouped by area (each group is one highlight target).
export const PHARMACY_AREAS = [
  { id: "a-khalda", areaEn: 'Khalda', area: "خلدا", items: [["صيدلية النرجس", "0775371900", 'Al-Narjes Pharmacy'], ["صيدلية بولنت", "0790706703", 'Bolent Pharmacy'], ["صيدلية Drug Center", "0785968699", 'Drug Center Pharmacy'], ["صيدلية نبض خلدا", "0795607592", 'Nabd Khalda Pharmacy'], ["صيدلية روحي", "0796388884", 'Rouhi Pharmacy']] },
  { id: "a-abdullah", areaEn: 'King Abdullah II St.', area: "شارع الملك عبدالله الثاني", items: [["صيدلية عالم الصحة", "0790966410", 'Health World Pharmacy']] },
  { id: "a-makkah", areaEn: 'Mecca St.', area: "شارع مكة", items: [["صيدلية Drug Center", "0785955393", 'Drug Center Pharmacy']] },
  { id: "a-rabieh", areaEn: 'Rabieh', area: "الرابية", items: [["صيدلية روحي", "065532032", 'Rouhi Pharmacy']] },
  { id: "a-5th", areaEn: '5th Circle', area: "الدوار الخامس", items: [["صيدلية روحي", "065935599", 'Rouhi Pharmacy']] },
  { id: "a-kilo", areaEn: 'Kilo Circle', area: "دوار الكيلو", items: [["صيدلية الرويال", "0795246545", 'Al-Royal Pharmacy']] },
  { id: "a-summaq", areaEn: 'Um Al-Summaq', area: "أم السماق", items: [["صيدلية دانا", "0797984375", 'Dana Pharmacy'], ["صيدلية 911", "0791135911", '911 Pharmacy'], ["صيدلية كيرماكس", "0782209000", 'CareMax Pharmacy']] },
  { id: "a-waha", areaEn: 'Waha Circle', area: "دوار الواحة", items: [["صيدلية هيدروجين", "065530433", 'Hydrogen Pharmacy'], ["صيدلية دوار الواحة", "0797234864", 'Waha Circle Pharmacy']] },
  { id: "a-madina", areaEn: 'Medina St.', area: "شارع المدينة المنورة", items: [["صيدلية عمر", "0791018838", 'Omar Pharmacy'], ["صيدلية روحي فرع 1", "065513550", 'Rouhi Pharmacy, branch 1'], ["صيدلية روحي فرع 2", "065511193", 'Rouhi Pharmacy, branch 2'], ["صيدلية Drug Center", "0785968688", 'Drug Center Pharmacy'], ["Aster Orange بجانب كارفور", "065626443", 'Aster Orange, next to Carrefour'], ["Aster Orange مقابل المحيط", "065543322", 'Aster Orange, opposite Al-Muheet']] },
  { id: "a-tlaa", areaEn: "Tla' Al-Ali", area: "تلاع العلي", items: [["صيدلية Drug Center", "0785953595", 'Drug Center Pharmacy']] },
];

export const BOOKING_FIELDS = [
  { key: "name", label: "الاسم", labelEn: "Name" },
  { key: "phone", label: "رقم الهاتف", labelEn: "Phone number" },
  { key: "city", label: "المدينة", labelEn: "City" },
  { key: "hair_type", label: "نوع الشعر", labelEn: "Hair type" },
  { key: "hair_length", label: "طول الشعر", labelEn: "Hair length" },
  { key: "preferred_time", label: "الوقت المفضّل", labelEn: "Preferred time" },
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

export function formatPrice(n, lang = "ar") {
  const s = Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, "");
  return lang === "en" ? `JOD ${s}` : `${s} د.أ`;
}
