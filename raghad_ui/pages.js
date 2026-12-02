// The six pages. Each page is { title(), html(), mount?(root) -> cleanup }.
// All text comes in Arabic and English (L / pick from i18n.js).
// Pages react to the UI store (focus / spotlight / highlight) via bindCues().

import { CATEGORIES, CENTERS, PHARMACY_AREAS, BOOKING_FIELDS, BOOKING_REQUIRED, formatPrice } from "./site-data.js";
import { getState, setState, subscribe, updateBooking } from "./store.js";
import { L, pick, getLang } from "./i18n.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const price = (n) => formatPrice(n, getLang());

function pageHead(kicker, title, sub) {
  return `
    <header class="page-head">
      <div class="page-head-inner">
        <p class="kicker">${esc(kicker)}</p>
        <h1>${esc(title)}</h1>
        ${sub ? `<p class="page-sub">${esc(sub)}</p>` : ""}
      </div>
    </header>`;
}

function sectionNav(items) {
  return `<nav class="chips" aria-label="${L("أقسام الصفحة", "Page sections")}">${items
    .map(([id, label]) => `<a class="chip" href="#${id}" data-section="${id}">${esc(label)}</a>`)
    .join("")}</nav>`;
}

const fact = (id, ar, en, arText, enText) =>
  `<li data-cue-item id="${id}"><strong>${esc(L(ar, en))}</strong> ${esc(L(arText, enText))}</li>`;

// ------------------------------------------------------------------ Home
const TOPICS = [
  ["img/hair.jpg", ["العناية بالشعر", "Hair care"], ["اقتراحات حسب نوع شعرك: جاف، تالف، قشرة أو تساقط.", "Picks for dry or damaged hair, dandruff or hair loss."], ["شو بتنصحوني لشعري الجاف؟", "What do you recommend for dry hair?"]],
  ["img/skin.jpg", ["العناية بالبشرة", "Skin care"], ["تفتيح البشرة، حب الشباب، والبشرة الجافة.", "Brightening, acne and dry skin."], ["عندي حب شباب، شو بستعمل؟", "I have acne, what should I use?"]],
  ["img/amino.jpg", ["جلسات الأمينوثيرابي", "Aminotherapy sessions"], ["السعر، مدة الجلسة، الفروع، وحجز موعد.", "Price, session length, branches and booking."], ["بدي أحجز جلسة أمينوثيرابي", "I'd like to book an aminotherapy session"]],
  ["img/products.jpg", ["الطلبات والتوصيل", "Orders & delivery"], ["مدة التوصيل، طرق الدفع، والاستبدال والاسترجاع.", "Delivery time, payment, exchanges and returns."], ["كيف بقدر أرجّع منتج؟", "How can I return a product?"]],
];

const home = {
  title: () => L("مساعدة رغد أورجانكس الصوتية", "Raghad Organics voice assistant"),
  html: () => `
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-media" aria-hidden="true"></div>
    <div class="hero-inner">
      <div class="hero-copy">
        <h1 id="hero-title">${L("مساعدة رغد أورجانكس الصوتية", "Raghad Organics voice assistant")}<span>${L("صوتك بيوصّلِك للي بدك تعرفيه.", "Your voice takes you to what you need.")}</span></h1>
        <p>${L(
          "اسألي عن منتجات الشعر والبشرة والجسم، الأسعار، التوصيل، أو احجزي جلسة أمينوثيرابي. بتسمعك وبترد عليكِ بالصوت، وبتفرجيكِ الجواب على الشاشة.",
          "Ask about hair, skin and body products, prices and delivery, or book an aminotherapy session. She listens, answers out loud, and shows you the answer on screen."
        )}</p>
        <div class="hero-actions">
          <button class="btn btn-primary" data-action="call" type="button">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12z"/></svg>
            <span data-call-label="hero">${L("احكي مع المساعدة الآن", "Talk to the assistant")}</span>
          </button>
          <a class="btn btn-ghost" href="tel:062222700">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>
            ${L("اتصلي بخدمة العملاء", "Call customer service")}
          </a>
        </div>
      </div>
      <figure class="signature">
        <img src="img/signature.png" alt="${L("توقيع رغد المحارب", "Raghad Al-Mharib's signature")}" width="700" height="481" />
        <figcaption>${L("د. رغد المحارب، مؤسِّسة رغد أورجانكس", "Dr. Raghad Al-Mharib, founder of Raghad Organics")}</figcaption>
      </figure>
    </div>
  </section>

  <div class="assistant-slot" id="assistant-slot"></div>

  <section class="topics" id="topics" aria-labelledby="topics-title">
    <h2 id="topics-title">${L("بشو بتقدر تساعدك المساعدة؟", "What can the assistant help with?")}</h2>
    <p class="topics-sub">${L("اختاري موضوع وابدئي المكالمة، أو احكي عن أي شي ببالك.", "Pick a topic and start the call, or ask about anything.")}</p>
    <ul class="topic-grid">
      ${TOPICS.map(
        ([img, t, d, q]) => `
      <li>
        <button class="topic" type="button" data-action="call-topic">
          <img src="${img}" alt="" loading="lazy" />
          <span class="topic-body"><strong>${L(...t)}</strong><span>${L(...d)}</span><em>${L("جرّبي:", "Try:")} ${L(...q)}</em></span>
        </button>
      </li>`
      ).join("")}
    </ul>
  </section>`,
};

// ------------------------------------------------------------------ Products
const products = {
  title: () => L("المنتجات | رغد أورجانكس", "Products | Raghad Organics"),
  html: () => `
  ${pageHead(L("المنتجات", "Products"), L("منتجات رغد أورجانكس", "Raghad Organics products"),
    L("زيوت طبيعية ومستخلصات عشبية بتركيبات مدروسة. الأسعار بالدينار الأردني.", "Natural oils and herbal extracts in carefully made formulas. Prices in Jordanian dinars."))}
  <div class="page">
    ${sectionNav(CATEGORIES.map((c) => [c.id, pick(c, "title")]))}
    ${CATEGORIES.map(
      (c) => `
    <section class="block" id="${c.id}" data-cue-section>
      <div class="block-head">
        <h2>${esc(pick(c, "title"))}</h2>
        <p>${esc(pick(c, "blurb"))}</p>
      </div>
      <ul class="cards" data-spot-group>
        ${c.items
          .map(
            (it) => `
        <li class="card ${it.out ? "is-out" : ""}" id="${it.id}" data-cue-item>
          <span class="card-name">${esc(getLang() === "en" ? it.en : it.name)}</span>
          ${it.note ? `<span class="card-note">${esc(pick(it, "note"))}</span>` : ""}
          <span class="card-price">
            ${price(it.price)}
            ${it.was ? `<s>${price(it.was)}</s>` : ""}
            ${it.out ? `<em class="tag">${L("نفد", "Sold out")}</em>` : ""}
          </span>
        </li>`
          )
          .join("")}
      </ul>
    </section>`
    ).join("")}
    <p class="fineprint">${L("الأسعار ممكن تتغيّر، والموقع الرسمي هو المرجع.", "Prices may change; the official website is the reference.")}</p>
  </div>`,
};

// ------------------------------------------------------------------ Aminotherapy
function bookingFormHTML() {
  return `
  <section class="block booking" id="booking" data-cue-section>
    <div class="block-head">
      <h2>${L("طلب حجز جلسة", "Book a session")}</h2>
      <p>${L("عبّي الطلب، أو خلّي المساعدة الصوتية تعبّيه وإنتِ بتحكي. الفريق بيتصل فيكِ ليأكّد الموعد.",
        "Fill in the request, or let the voice assistant fill it in while you talk. The team will call you to confirm.")}</p>
    </div>
    <form class="booking-form" id="booking-form" novalidate>
      ${BOOKING_FIELDS.map(
        (f) => `
      <label class="field" data-field="${f.key}">
        <span>${esc(pick(f, "label"))}${BOOKING_REQUIRED.includes(f.key) ? ' <b aria-hidden="true">*</b>' : ""}</span>
        <input name="${f.key}" autocomplete="off" ${f.key === "phone" ? 'inputmode="tel" dir="ltr"' : ""} />
      </label>`
      ).join("")}
      <p class="booking-status" id="booking-status" role="status" aria-live="polite"></p>
    </form>
  </section>`;
}

function mountBooking(root) {
  const form = root.querySelector("#booking-form");
  if (!form) return () => {};
  const statusEl = root.querySelector("#booking-status");
  const STATUS = {
    idle: "",
    filling: L("المساعدة عم تعبّي الطلب…", "The assistant is filling in your request…"),
    sending: L("عم نرسل الطلب…", "Sending your request…"),
    sent: L("وصل طلبك ✓ الفريق رح يتصل فيكِ ليأكّد الموعد.", "Request received ✓ The team will call you to confirm."),
    error: L("ما قدرنا نرسل الطلب. اتصلي على 06 222 2700.", "We couldn't send the request. Please call 06 222 2700."),
  };
  const render = (s) => {
    const b = s.booking;
    form.closest(".booking").classList.toggle("is-open", b.open);
    for (const f of BOOKING_FIELDS) {
      const input = form.elements[f.key];
      if (document.activeElement !== input && input.value !== b.fields[f.key]) input.value = b.fields[f.key];
    }
    if (b.lastField) {
      const label = form.querySelector(`[data-field="${b.lastField}"]`);
      label?.classList.remove("just-filled");
      void label?.offsetWidth;
      label?.classList.add("just-filled");
    }
    form.dataset.status = b.status;
    statusEl.textContent = STATUS[b.status] ?? "";
  };
  form.addEventListener("input", (e) => {
    if (e.target.name) updateBooking({ fields: { [e.target.name]: e.target.value }, lastField: null });
  });
  form.addEventListener("submit", (e) => e.preventDefault());
  render(getState());
  return subscribe((s, changed) => changed.includes("booking") && render(s));
}

const aminotherapy = {
  title: () => L("الأمينوثيرابي | رغد أورجانكس", "Aminotherapy | Raghad Organics"),
  html: () => `
  ${pageHead(L("خدمة الأمينوثيرابي", "Aminotherapy service"), L("جلسات الأمينوثيرابي لفرد الشعر", "Aminotherapy hair-straightening sessions"),
    L("أول منتج فرد شعر صناعة أردنية، خالٍ من الفورمالديهايد.", "The first Jordanian-made hair-straightening treatment, formaldehyde-free."))}
  <div class="page">
    ${sectionNav([
      ["amino-about", L("عن الجلسة", "About")],
      ["amino-steps", L("خطوات الجلسة", "How it works")],
      ["amino-prices", L("الأسعار", "Prices")],
      ["amino-branches", L("الفروع", "Branches")],
      ["booking", L("احجزي", "Book")],
    ])}
    <section class="block" id="amino-about" data-cue-section>
      <div class="block-head"><h2>${L("عن الجلسة", "About the session")}</h2></div>
      <ul class="facts" data-spot-group>
        ${fact("amino-fact-ingredients", "المكوّنات", "Ingredients",
          "زيوت طبيعية، زبدة الشيا، بروتينات نباتية، أحماض الفواكه، الألوفيرا، الميرمية، وأحماض أمينية.",
          "Natural oils, shea butter, plant proteins, fruit acids, aloe vera, sage and amino acids.")}
        ${fact("amino-fact-benefits", "الفوائد", "Benefits",
          "فرد الشعر، إزالة الهيشان، لمعان، وتغذية الشعر والتقليل من التساقط.",
          "Straightens, removes frizz, adds shine, nourishes and reduces hair fall.")}
        ${fact("amino-fact-suits", "لمين مناسبة", "Who it suits",
          "لكل أنواع الشعر: الطبيعي والمصبوغ والكيرلي. الهايلايت بعد فحص من المختص. ما بتغيّر لون الشعر.",
          "All hair types: natural, coloured and curly. Highlighted hair after a specialist check. It doesn't change hair colour.")}
        ${fact("amino-fact-lasts", "مدة النتيجة", "How long it lasts", "من 6 أشهر لسنة.", "6 months to a year.")}
      </ul>
    </section>
    <section class="block" id="amino-steps" data-cue-section>
      <div class="block-head"><h2>${L("خطوات الجلسة", "How the session works")}</h2><p>${L("الجلسة الكاملة حوالي 3 ساعات.", "A full session takes about 3 hours.")}</p></div>
      <ol class="steps" data-spot-group>
        <li data-cue-item id="amino-step-1">${L("المنتج بيضل على الشعر 30 لـ 45 دقيقة.", "The treatment stays on the hair for 30 to 45 minutes.")}</li>
        <li data-cue-item id="amino-step-2">${L("تمليس بخصل رفيعة جداً.", "Flat-ironing in very thin sections.")}</li>
        <li data-cue-item id="amino-step-3">${L("غسيل وسشوار.", "Wash and blow-dry.")}</li>
      </ol>
      <p class="note-line" id="amino-mini" data-cue-item><strong>${L("الميني سيرفس", "Mini service")}</strong> ${L(
        "حوالي ساعتين بالسشوار بدل الستريتنر، ما بيفرد بالكامل، ومناسب للأطفال والشعر المصبوغ.",
        "About 2 hours with a blow-dryer instead of a flat iron. Not fully straight; good for kids and coloured hair."
      )}</p>
    </section>
    <section class="block" id="amino-prices" data-cue-section>
      <div class="block-head"><h2>${L("الأسعار", "Prices")}</h2></div>
      <div class="price-hero" id="amino-price" data-cue-item>
        <span>${L("يبدأ من", "From")}</span><strong>${price(100)}</strong>
        <p>${L("السعر بيختلف حسب نوع الشعر وطوله وكثافته وكمية المنتج. الاستشارة وفحص الخصلة مجاناً بالفرع.",
          "The price depends on hair type, length, thickness and the amount of product. Consultation and strand test are free at the branch.")}</p>
      </div>
    </section>
    <section class="block" id="amino-branches" data-cue-section>
      <div class="block-head"><h2>${L("فروع الأمينوثيرابي", "Aminotherapy centres")}</h2><p>${L("هاتف فروع عمّان وإربد: 06 222 2700", "Amman and Irbid: 06 222 2700")}</p></div>
      <ul class="rows" data-spot-group>${CENTERS.map(
        (c) => `<li class="row" id="amino-${c.id}" data-cue-item><strong>${esc(pick(c, "name"))}</strong><span>${esc(pick(c, "area"))}${L("، ", ", ")}${esc(pick(c, "detail"))}</span></li>`
      ).join("")}</ul>
    </section>
    ${bookingFormHTML()}
  </div>`,
  mount: mountBooking,
};

// ------------------------------------------------------------------ Orders
const orders = {
  title: () => L("الطلبات والتوصيل | رغد أورجانكس", "Orders & delivery | Raghad Organics"),
  html: () => `
  ${pageHead(L("الطلبات والتوصيل", "Orders & delivery"), L("الطلب، التوصيل، والاسترجاع", "Ordering, delivery and returns"),
    L("اطلبي من الموقع، والتوصيل لكل الأردن.", "Order online, with delivery across Jordan."))}
  <div class="page">
    ${sectionNav([["delivery", L("التوصيل", "Delivery")], ["payment", L("الدفع", "Payment")], ["returns", L("الاستبدال والاسترجاع", "Returns")]])}
    <section class="block" id="delivery" data-cue-section>
      <div class="block-head"><h2>${L("التوصيل", "Delivery")}</h2></div>
      <ul class="facts" data-spot-group>
        ${fact("delivery-time", "داخل الأردن", "Within Jordan", "خلال 2 لـ 3 أيام.", "2 to 3 days.")}
        ${fact("delivery-intl", "الشحن الدولي", "International shipping", "متوفر عن طريق شركات شحن عالمية.", "Available through international couriers.")}
        ${fact("delivery-fee", "رسوم التوصيل", "Delivery fee", "بتظهر عند إتمام الطلب، أو اسألي خدمة العملاء.", "Shown at checkout, or ask customer service.")}
      </ul>
    </section>
    <section class="block" id="payment" data-cue-section>
      <div class="block-head"><h2>${L("طرق الدفع", "Payment")}</h2></div>
      <ul class="facts" data-spot-group>
        ${fact("payment-methods", "المتاح", "Accepted", "البطاقات الائتمانية، Apple Pay، ووسائل الدفع الإلكتروني.", "Credit cards, Apple Pay and other online payment methods.")}
        ${fact("payment-currency", "العملة", "Currency", "الدينار الأردني.", "Jordanian dinar.")}
      </ul>
    </section>
    <section class="block" id="returns" data-cue-section>
      <div class="block-head"><h2>${L("الاستبدال والاسترجاع", "Exchanges and returns")}</h2></div>
      <ul class="facts" data-spot-group>
        ${fact("returns-window", "المدة", "Time limit", "خلال 7 أيام من تاريخ الشراء.", "Within 7 days of purchase.")}
        ${fact("returns-condition", "الشرط", "Condition", "المنتج بحالته وغلافه الأصلي، غير مستخدم وغير مفتوح.", "Unused and unopened, in its original packaging.")}
        ${fact("returns-fee", "رسوم الشحن", "Return shipping", "3 دنانير إذا المنتج سليم. إذا تالف أو غير مطابق، الشركة بتتحمّلها.", "JOD 3 if the product is fine. If it's damaged or wrong, we cover it.")}
        ${fact("returns-how", "كيف", "How", "اتصلي على 06 222 2700.", "Call 06 222 2700.")}
      </ul>
    </section>
  </div>`,
};

// ------------------------------------------------------------------ Branches
const branches = {
  title: () => L("الفروع ونقاط البيع | رغد أورجانكس", "Branches & stockists | Raghad Organics"),
  html: () => `
  ${pageHead(L("الفروع", "Branches"), L("وين بتلاقي منتجاتنا", "Where to find us"),
    L("مراكز رغد أورجانكس والصيدليات اللي بتبيع منتجاتنا.", "Raghad Organics centres and the pharmacies that stock our products."))}
  <div class="page">
    ${sectionNav([["centers", L("المراكز", "Centres")], ["pharmacies", L("الصيدليات", "Pharmacies")]])}
    <section class="block" id="centers" data-cue-section>
      <div class="block-head"><h2>${L("المراكز", "Centres")}</h2></div>
      <ul class="rows" data-spot-group>
        ${CENTERS.map(
          (c) => `<li class="row" id="${c.id}" data-cue-item><strong>${esc(pick(c, "name"))}</strong><span>${esc(pick(c, "area"))}${L("، ", ", ")}${esc(pick(c, "detail"))}</span>${
            c.phone ? `<a href="tel:${c.phone.replace(/\D/g, "").slice(0, 9)}" dir="ltr">${esc(c.phone.replace("تحويلة", "ext."))}</a>` : ""
          }</li>`
        ).join("")}
      </ul>
    </section>
    <section class="block" id="pharmacies" data-cue-section>
      <div class="block-head"><h2>${L("الصيدليات بعمّان", "Pharmacies in Amman")}</h2></div>
      <div class="areas" data-spot-group>
        ${PHARMACY_AREAS.map(
          (a) => `
        <div class="area" id="${a.id}" data-cue-item>
          <h3>${esc(pick(a, "area"))}</h3>
          <ul>${a.items.map(([n, p, en]) => `<li><span>${esc(L(n, en))}</span><a href="tel:${p}" dir="ltr">${p}</a></li>`).join("")}</ul>
        </div>`
        ).join("")}
      </div>
    </section>
  </div>`,
};

// ------------------------------------------------------------------ About
const about = {
  title: () => L("عن رغد أورجانكس", "About Raghad Organics"),
  html: () => `
  ${pageHead(L("عن رغد", "About"), L("رغد أورجانكس", "Raghad Organics"), L("علامة أردنية لمستحضرات التجميل الطبيعية.", "A Jordanian brand of natural cosmetics."))}
  <div class="page">
    ${sectionNav([["story", L("قصتنا", "Our story")], ["founder", L("المؤسِّسة", "Founder")]])}
    <section class="block" id="story" data-cue-section>
      <div class="block-head"><h2>${L("قصتنا", "Our story")}</h2></div>
      <ul class="facts" data-spot-group>
        ${fact("story-idea", "الفكرة", "The idea", "عناية شخصية آمنة وطبيعية، لتحس كل امرأة إنها جميلة من برّا ومن جوّا.", "Safe, natural personal care, so every woman feels beautiful inside and out.")}
        ${fact("story-amino", "أول أمينوثيرابي عربي", "First Arab aminotherapy", "أول من أدخل تقنية الأمينوثيرابي لفرد الشعر للعالم العربي.", "The first to bring aminotherapy hair straightening to the Arab world.")}
        ${fact("story-award", "جائزة", "Award", "أفضل المنتجات الطبيعية في الشرق الأوسط، مهرجان النجوم العربي 2019.", "Best natural products in the Middle East, Arab Stars Festival 2019.")}
        ${fact("story-gmp", "شهادة GMP", "GMP certified", "المصنع حاصل على شهادة الممارسات الجيدة في التصنيع.", "The factory holds a Good Manufacturing Practice certificate.")}
        ${fact("story-free", "خالية من", "Free from", "البارابين، السلفات، الأملاح، الأمونيا، والدايميثيكون (حسب الأسئلة الشائعة).", "Parabens, sulphates, salts, ammonia and dimethicone (per the FAQ).")}
      </ul>
    </section>
    <section class="block founder" id="founder" data-cue-section>
      <figure class="founder-sign"><img src="img/signature.png" alt="${L("توقيع د. رغد المحارب", "Dr. Raghad Al-Mharib's signature")}" width="700" height="481" /></figure>
      <div>
        <div class="block-head"><h2>${L("د. رغد المحارب", "Dr. Raghad Al-Mharib")}</h2><p>${L("المؤسِّسة والرئيسة التنفيذية", "Founder and CEO")}</p></div>
        <ul class="facts" data-spot-group>
          ${fact("founder-edu", "الدراسة", "Education",
            "بكالوريوس هندسة طاقة كهربائية، ماجستير إدارة مشاريع، ودكتوراه في ذكاء الأعمال من جامعة Westcliff بكاليفورنيا.",
            "BSc in electrical power engineering, MSc in project management, and a doctorate in business intelligence from Westcliff University, California.")}
          ${fact("founder-start", "البداية", "The start",
            "بدأت بتحضير مستحضرات طبيعية بمطبخ بيتها لصحباتها، وصار الشغف علامة معروفة.",
            "She began making natural products in her home kitchen for friends, and the passion became a well-known brand.")}
          ${fact("founder-vision", "رؤيتها", "Her vision",
            "كل امرأة بتستاهل الأفضل، والعناية بالجمال طريقة للتعبير عن حب النفس.",
            "Every woman deserves the best, and caring for your beauty is a way of loving yourself.")}
        </ul>
        <blockquote id="founder-quote" data-cue-item>${L(
          "\"منتجاتي أثبتت أن الصناعة الأردنية قادرة على المنافسة والفوز.\"",
          "\"My products proved that Jordanian industry can compete and win.\""
        )}</blockquote>
      </div>
    </section>
  </div>`,
};

export const PAGES = { home, products, aminotherapy, orders, branches, about };

// ------------------------------------------------------------------ Cues
// Every page subscribes to the store and reacts to focus / spotlight / highlight.
export function bindCues(root) {
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const find = (id) => (id ? root.querySelector(`#${CSS.escape(id)}`) : null);

  const apply = (s, changed) => {
    if (changed.includes("focusSectionId")) {
      const el = find(s.focusSectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        root.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c.dataset.section === s.focusSectionId));
        el.classList.remove("is-focused");
        void el.offsetWidth;
        el.classList.add("is-focused");
      }
    }
    if (changed.includes("spotlightId")) {
      root.querySelectorAll(".is-spotlight").forEach((e) => e.classList.remove("is-spotlight"));
      root.querySelectorAll(".has-spotlight").forEach((e) => e.classList.remove("has-spotlight"));
      const el = find(s.spotlightId);
      if (el) {
        el.classList.add("is-spotlight");
        el.closest("[data-spot-group]")?.classList.add("has-spotlight");
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
    if (changed.includes("highlightId")) {
      const el = find(s.highlightId);
      if (el) {
        if (!changed.includes("spotlightId") && !changed.includes("focusSectionId")) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        el.classList.remove("is-highlight");
        void el.offsetWidth;
        el.classList.add("is-highlight");
        later(() => el.classList.remove("is-highlight"), 2600);
      }
    }
  };

  // Clicking a section chip uses the same store path as the voice tools.
  const onClick = (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    e.preventDefault();
    setState({ focusSectionId: chip.dataset.section });
  };
  root.addEventListener("click", onClick);

  const unsub = subscribe(apply);
  return {
    apply,
    cleanup() {
      unsub();
      root.removeEventListener("click", onClick);
      timers.forEach(clearTimeout);
    },
  };
}
