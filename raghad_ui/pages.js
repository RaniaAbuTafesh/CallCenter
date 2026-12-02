// The six pages. Each page is { title, html(), mount?(root) -> cleanup }.
// Pages react to the UI store (focus / spotlight / highlight) via bindCues().

import { CATEGORIES, CENTERS, PHARMACY_AREAS, BOOKING_FIELDS, BOOKING_REQUIRED, formatPrice } from "./site-data.js";
import { getState, setState, subscribe, updateBooking } from "./store.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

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
  return `<nav class="chips" aria-label="أقسام الصفحة">${items
    .map(([id, label]) => `<a class="chip" href="#${id}" data-section="${id}">${esc(label)}</a>`)
    .join("")}</nav>`;
}

// ------------------------------------------------------------------ Home
const home = {
  title: "مساعدة رغد أورجانكس الصوتية",
  html: () => `
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-media" aria-hidden="true"></div>
    <div class="hero-inner">
      <div class="hero-copy">
        <h1 id="hero-title">مساعدة رغد أورجانكس الصوتية<span>صوتك بيوصّلِك للي بدك تعرفيه.</span></h1>
        <p>اسألي عن منتجات الشعر والبشرة والجسم، الأسعار، التوصيل،
          أو احجزي جلسة أمينوثيرابي. بتسمعك وبترد عليكِ بالصوت، وبتفرجيكِ الجواب على الشاشة.</p>
        <div class="hero-actions">
          <button class="btn btn-primary" data-action="call" type="button">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12z"/></svg>
            <span data-call-label="hero">احكي مع المساعدة الآن</span>
          </button>
          <a class="btn btn-ghost" href="tel:062222700">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>
            اتصلي بخدمة العملاء
          </a>
        </div>
      </div>
      <figure class="signature">
        <img src="img/signature.png" alt="توقيع رغد المحارب" width="700" height="481" />
        <figcaption>د. رغد المحارب، مؤسِّسة رغد أورجانكس</figcaption>
      </figure>
    </div>
  </section>

  <div class="assistant-slot" id="assistant-slot"></div>

  <section class="topics" id="topics" aria-labelledby="topics-title">
    <h2 id="topics-title">بشو بتقدر تساعدك المساعدة؟</h2>
    <p class="topics-sub">اختاري موضوع وابدئي المكالمة، أو احكي عن أي شي ببالك.</p>
    <ul class="topic-grid">
      ${[
        ["img/hair.jpg", "العناية بالشعر", "اقتراحات حسب نوع شعرك: جاف، تالف، قشرة أو تساقط.", "شو بتنصحوني لشعري الجاف؟"],
        ["img/skin.jpg", "العناية بالبشرة", "تفتيح البشرة، حب الشباب، والبشرة الجافة.", "عندي حب شباب، شو بستعمل؟"],
        ["img/amino.jpg", "جلسات الأمينوثيرابي", "السعر، مدة الجلسة، الفروع، وحجز موعد.", "بدي أحجز جلسة أمينوثيرابي"],
        ["img/products.jpg", "الطلبات والتوصيل", "مدة التوصيل، طرق الدفع، والاستبدال والاسترجاع.", "كيف بقدر أرجّع منتج؟"],
      ]
        .map(
          ([img, t, d, q]) => `
      <li>
        <button class="topic" type="button" data-action="call-topic">
          <img src="${img}" alt="" loading="lazy" />
          <span class="topic-body"><strong>${t}</strong><span>${d}</span><em>جرّبي: ${q}</em></span>
        </button>
      </li>`
        )
        .join("")}
    </ul>
  </section>`,
};

// ------------------------------------------------------------------ Products
const products = {
  title: "المنتجات | رغد أورجانكس",
  html: () => `
  ${pageHead("المنتجات", "منتجات رغد أورجانكس", "زيوت طبيعية ومستخلصات عشبية بتركيبات مدروسة. الأسعار بالدينار الأردني.")}
  <div class="page">
    ${sectionNav(CATEGORIES.map((c) => [c.id, c.title]))}
    ${CATEGORIES.map(
      (c) => `
    <section class="block" id="${c.id}" data-cue-section>
      <div class="block-head">
        <h2>${esc(c.title)}</h2>
        <p>${esc(c.blurb)}</p>
      </div>
      <ul class="cards" data-spot-group>
        ${c.items
          .map(
            (it) => `
        <li class="card ${it.out ? "is-out" : ""}" id="${it.id}" data-cue-item>
          <span class="card-name">${esc(it.name)}</span>
          ${it.note ? `<span class="card-note">${esc(it.note)}</span>` : ""}
          <span class="card-price">
            ${formatPrice(it.price)}
            ${it.was ? `<s>${formatPrice(it.was)}</s>` : ""}
            ${it.out ? `<em class="tag">نفد</em>` : ""}
          </span>
        </li>`
          )
          .join("")}
      </ul>
    </section>`
    ).join("")}
    <p class="fineprint">الأسعار ممكن تتغيّر، والموقع الرسمي هو المرجع.</p>
  </div>`,
};

// ------------------------------------------------------------------ Aminotherapy
const BRANCHES_AMINO = CENTERS.map(
  (c) => `<li class="row" id="amino-${c.id}" data-cue-item><strong>${esc(c.name)}</strong><span>${esc(c.area)}، ${esc(c.detail)}</span></li>`
).join("");

function bookingFormHTML() {
  return `
  <section class="block booking" id="booking" data-cue-section>
    <div class="block-head">
      <h2>طلب حجز جلسة</h2>
      <p>عبّي الطلب، أو خلّي المساعدة الصوتية تعبّيه وإنتِ بتحكي. الفريق بيتصل فيكِ ليأكّد الموعد.</p>
    </div>
    <form class="booking-form" id="booking-form" novalidate>
      ${BOOKING_FIELDS.map(
        (f) => `
      <label class="field" data-field="${f.key}">
        <span>${f.label}${BOOKING_REQUIRED.includes(f.key) ? ' <b aria-hidden="true">*</b>' : ""}</span>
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
    filling: "المساعدة عم تعبّي الطلب…",
    sending: "عم نرسل الطلب…",
    sent: "وصل طلبك ✓ الفريق رح يتصل فيكِ ليأكّد الموعد.",
    error: "ما قدرنا نرسل الطلب. اتصلي على 06 222 2700.",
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
  title: "الأمينوثيرابي | رغد أورجانكس",
  html: () => `
  ${pageHead("خدمة الأمينوثيرابي", "جلسات الأمينوثيرابي لفرد الشعر", "أول منتج فرد شعر صناعة أردنية، خالٍ من الفورمالديهايد.")}
  <div class="page">
    ${sectionNav([["amino-about", "عن الجلسة"], ["amino-steps", "خطوات الجلسة"], ["amino-prices", "الأسعار"], ["amino-branches", "الفروع"], ["booking", "احجزي"]])}
    <section class="block" id="amino-about" data-cue-section>
      <div class="block-head"><h2>عن الجلسة</h2></div>
      <ul class="facts" data-spot-group>
        <li data-cue-item id="amino-fact-ingredients"><strong>المكوّنات</strong> زيوت طبيعية، زبدة الشيا، بروتينات نباتية، أحماض الفواكه، الألوفيرا، الميرمية، وأحماض أمينية.</li>
        <li data-cue-item id="amino-fact-benefits"><strong>الفوائد</strong> فرد الشعر، إزالة الهيشان، لمعان، وتغذية الشعر والتقليل من التساقط.</li>
        <li data-cue-item id="amino-fact-suits"><strong>لمين مناسبة</strong> لكل أنواع الشعر: الطبيعي والمصبوغ والكيرلي. الهايلايت بعد فحص من المختص. ما بتغيّر لون الشعر.</li>
        <li data-cue-item id="amino-fact-lasts"><strong>مدة النتيجة</strong> من 6 أشهر لسنة.</li>
      </ul>
    </section>
    <section class="block" id="amino-steps" data-cue-section>
      <div class="block-head"><h2>خطوات الجلسة</h2><p>الجلسة الكاملة حوالي 3 ساعات.</p></div>
      <ol class="steps" data-spot-group>
        <li data-cue-item id="amino-step-1">المنتج بيضل على الشعر 30 لـ 45 دقيقة.</li>
        <li data-cue-item id="amino-step-2">تمليس بخصل رفيعة جداً.</li>
        <li data-cue-item id="amino-step-3">غسيل وسشوار.</li>
      </ol>
      <p class="note-line" id="amino-mini" data-cue-item><strong>الميني سيرفس</strong> حوالي ساعتين بالسشوار بدل الستريتنر، ما بيفرد بالكامل، ومناسب للأطفال والشعر المصبوغ.</p>
    </section>
    <section class="block" id="amino-prices" data-cue-section>
      <div class="block-head"><h2>الأسعار</h2></div>
      <div class="price-hero" id="amino-price" data-cue-item>
        <span>يبدأ من</span><strong>100 د.أ</strong>
        <p>السعر بيختلف حسب نوع الشعر وطوله وكثافته وكمية المنتج. الاستشارة وفحص الخصلة مجاناً بالفرع.</p>
      </div>
    </section>
    <section class="block" id="amino-branches" data-cue-section>
      <div class="block-head"><h2>فروع الأمينوثيرابي</h2><p>هاتف فروع عمّان وإربد: 06 222 2700</p></div>
      <ul class="rows" data-spot-group>${BRANCHES_AMINO}</ul>
    </section>
    ${bookingFormHTML()}
  </div>`,
  mount: mountBooking,
};

// ------------------------------------------------------------------ Orders
const orders = {
  title: "الطلبات والتوصيل | رغد أورجانكس",
  html: () => `
  ${pageHead("الطلبات والتوصيل", "الطلب، التوصيل، والاسترجاع", "اطلبي من الموقع، والتوصيل لكل الأردن.")}
  <div class="page">
    ${sectionNav([["delivery", "التوصيل"], ["payment", "الدفع"], ["returns", "الاستبدال والاسترجاع"]])}
    <section class="block" id="delivery" data-cue-section>
      <div class="block-head"><h2>التوصيل</h2></div>
      <ul class="facts" data-spot-group>
        <li data-cue-item id="delivery-time"><strong>داخل الأردن</strong> خلال 2 لـ 3 أيام.</li>
        <li data-cue-item id="delivery-intl"><strong>الشحن الدولي</strong> متوفر عن طريق شركات شحن عالمية.</li>
        <li data-cue-item id="delivery-fee"><strong>رسوم التوصيل</strong> بتظهر عند إتمام الطلب، أو اسألي خدمة العملاء.</li>
      </ul>
    </section>
    <section class="block" id="payment" data-cue-section>
      <div class="block-head"><h2>طرق الدفع</h2></div>
      <ul class="facts" data-spot-group>
        <li data-cue-item id="payment-methods"><strong>المتاح</strong> البطاقات الائتمانية، Apple Pay، ووسائل الدفع الإلكتروني.</li>
        <li data-cue-item id="payment-currency"><strong>العملة</strong> الدينار الأردني.</li>
      </ul>
    </section>
    <section class="block" id="returns" data-cue-section>
      <div class="block-head"><h2>الاستبدال والاسترجاع</h2></div>
      <ul class="facts" data-spot-group>
        <li data-cue-item id="returns-window"><strong>المدة</strong> خلال 7 أيام من تاريخ الشراء.</li>
        <li data-cue-item id="returns-condition"><strong>الشرط</strong> المنتج بحالته وغلافه الأصلي، غير مستخدم وغير مفتوح.</li>
        <li data-cue-item id="returns-fee"><strong>رسوم الشحن</strong> 3 دنانير إذا المنتج سليم. إذا تالف أو غير مطابق، الشركة بتتحمّلها.</li>
        <li data-cue-item id="returns-how"><strong>كيف</strong> اتصلي على 06 222 2700.</li>
      </ul>
    </section>
  </div>`,
};

// ------------------------------------------------------------------ Branches
const branches = {
  title: "الفروع ونقاط البيع | رغد أورجانكس",
  html: () => `
  ${pageHead("الفروع", "وين بتلاقي منتجاتنا", "مراكز رغد أورجانكس والصيدليات اللي بتبيع منتجاتنا.")}
  <div class="page">
    ${sectionNav([["centers", "المراكز"], ["pharmacies", "الصيدليات"]])}
    <section class="block" id="centers" data-cue-section>
      <div class="block-head"><h2>المراكز</h2></div>
      <ul class="rows" data-spot-group>
        ${CENTERS.map(
          (c) => `<li class="row" id="${c.id}" data-cue-item><strong>${esc(c.name)}</strong><span>${esc(c.area)}، ${esc(c.detail)}</span>${
            c.phone ? `<a href="tel:${c.phone.replace(/\D/g, "").slice(0, 9)}" dir="ltr">${esc(c.phone)}</a>` : ""
          }</li>`
        ).join("")}
      </ul>
    </section>
    <section class="block" id="pharmacies" data-cue-section>
      <div class="block-head"><h2>الصيدليات بعمّان</h2></div>
      <div class="areas" data-spot-group>
        ${PHARMACY_AREAS.map(
          (a) => `
        <div class="area" id="${a.id}" data-cue-item>
          <h3>${esc(a.area)}</h3>
          <ul>${a.items.map(([n, p]) => `<li><span>${esc(n)}</span><a href="tel:${p}" dir="ltr">${p}</a></li>`).join("")}</ul>
        </div>`
        ).join("")}
      </div>
    </section>
  </div>`,
};

// ------------------------------------------------------------------ About
const about = {
  title: "عن رغد أورجانكس",
  html: () => `
  ${pageHead("عن رغد", "رغد أورجانكس", "علامة أردنية لمستحضرات التجميل الطبيعية.")}
  <div class="page">
    ${sectionNav([["story", "قصتنا"], ["founder", "المؤسِّسة"]])}
    <section class="block" id="story" data-cue-section>
      <div class="block-head"><h2>قصتنا</h2></div>
      <ul class="facts" data-spot-group>
        <li data-cue-item id="story-idea"><strong>الفكرة</strong> عناية شخصية آمنة وطبيعية، لتحس كل امرأة إنها جميلة من برّا ومن جوّا.</li>
        <li data-cue-item id="story-amino"><strong>أول أمينوثيرابي عربي</strong> أول من أدخل تقنية الأمينوثيرابي لفرد الشعر للعالم العربي.</li>
        <li data-cue-item id="story-award"><strong>جائزة</strong> أفضل المنتجات الطبيعية في الشرق الأوسط، مهرجان النجوم العربي 2019.</li>
        <li data-cue-item id="story-gmp"><strong>شهادة GMP</strong> المصنع حاصل على شهادة الممارسات الجيدة في التصنيع.</li>
        <li data-cue-item id="story-free"><strong>خالية من</strong> البارابين، السلفات، الأملاح، الأمونيا، والدايميثيكون (حسب الأسئلة الشائعة).</li>
      </ul>
    </section>
    <section class="block founder" id="founder" data-cue-section>
      <figure class="founder-sign"><img src="img/signature.png" alt="توقيع د. رغد المحارب" width="700" height="481" /></figure>
      <div>
        <div class="block-head"><h2>د. رغد المحارب</h2><p>المؤسِّسة والرئيسة التنفيذية</p></div>
        <ul class="facts" data-spot-group>
          <li data-cue-item id="founder-edu"><strong>الدراسة</strong> بكالوريوس هندسة طاقة كهربائية، ماجستير إدارة مشاريع، ودكتوراه في ذكاء الأعمال من جامعة Westcliff بكاليفورنيا.</li>
          <li data-cue-item id="founder-start"><strong>البداية</strong> بدأت بتحضير مستحضرات طبيعية بمطبخ بيتها لصحباتها، وصار الشغف علامة معروفة.</li>
          <li data-cue-item id="founder-vision"><strong>رؤيتها</strong> كل امرأة بتستاهل الأفضل، والعناية بالجمال طريقة للتعبير عن حب النفس.</li>
        </ul>
        <blockquote id="founder-quote" data-cue-item>"منتجاتي أثبتت أن الصناعة الأردنية قادرة على المنافسة والفوز."</blockquote>
      </div>
    </section>
  </div>`,
};

export const PAGES = { home, products, aminotherapy, orders, branches, about };

// ------------------------------------------------------------------ Cues
// Every page subscribes to the store and reacts to focus / spotlight / highlight.
export function bindCues(root) {
  let timers = [];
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
