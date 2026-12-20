/* ============================================================
   build-en.mjs — sinh các trang tiếng Anh dưới /en/

   Bản tiếng Anh KHÔNG dịch toàn bộ site. Nó nhắm đúng một nhóm:
   người nước ngoài đang cân nhắc mua căn hộ ở TP.HCM. Vì vậy chỉ
   có các trang nhóm này thật sự cần, thay vì nhân đôi 91 trang
   (gói deploy sẽ vượt ngưỡng từng làm build Tinh Gọn trượt im lặng).

   Nguồn pháp lý trong trang hướng dẫn lấy từ chính văn bản Luật Nhà
   ở 2023 số 27/2023/QH15, Điều 19 và Điều 20 — không lấy từ bài
   báo tóm tắt, vì các bài đó mâu thuẫn nhau về số điều.
   ============================================================ */
import fs from "node:fs";
import path from "node:path";
import { duAnPages, CAP_DU_AN } from "./build-en-duan.mjs";
import { fileURLToPath } from "node:url";

const SITE_URL = "https://paceland.vn";
const PHONE = "0903983737";
const PHONE_TEXT = "+84 903 983 737";

/* Cặp trang Việt ↔ Anh, dùng cho hreflang và nút chuyển ngôn ngữ.
   Trang nào chỉ có một bản thì để đối ứng là null. */
export const CAP_NGON_NGU = [
  { vi: "/index.html", en: "/en/index.html" },
  { vi: "/du-an.html", en: "/en/projects.html" },
  { vi: "/masteri-ct2.html", en: "/en/masteri-ct2.html" },
  { vi: "/du-an/the-global-city.html", en: "/en/the-global-city.html" },
  { vi: "/lien-he.html", en: "/en/contact.html" },
  { vi: null, en: "/en/foreign-ownership-vietnam.html" },
  ...CAP_DU_AN
];

const NAV_EN = [
  { href: "/en/index.html", label: "Home" },
  { href: "/en/projects.html", label: "Projects" },
  { href: "/en/foreign-ownership-vietnam.html", label: "Foreign ownership" },
  { href: "/en/contact.html", label: "Contact" }
];

const ORG_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "RealEstateAgent",
  "@id": SITE_URL + "/#organization",
  name: "PaceLand",
  legalName: "Pace Land Investment Joint Stock Company",
  url: SITE_URL + "/en/index.html",
  logo: SITE_URL + "/assets/img/logo.png",
  image: SITE_URL + "/assets/img/og-image.jpg",
  telephone: "+84903983737",
  email: "contact@paceland.vn",
  description:
    "Ho Chi Minh City real estate advisory for international buyers. Independent guidance on apartments in Thu Thiem, the Eastern districts and District 1, with the foreign ownership rules explained in full.",
  address: {
    "@type": "PostalAddress",
    streetAddress: "35 Street 36, Quarter 2, Binh Trung Ward",
    addressLocality: "Thu Duc City",
    addressRegion: "Ho Chi Minh City",
    addressCountry: "VN"
  },
  areaServed: ["Ho Chi Minh City", "Thu Thiem", "Thu Duc City", "District 1"],
  availableLanguage: ["en", "vi"],
  sameAs: [
    "https://www.facebook.com/paceland.vn/",
    "https://www.youtube.com/@paceland-vn",
    "https://www.tiktok.com/@paceland.vn"
  ],
  priceRange: "$$"
};

/* ---------- khung trang ---------- */

function khoiHreflang(enPath) {
  const cap = CAP_NGON_NGU.find((c) => c.en === enPath);
  let out = `<link rel="alternate" hreflang="en" href="${SITE_URL}${enPath}">`;
  if (cap && cap.vi) {
    out += `\n<link rel="alternate" hreflang="vi" href="${SITE_URL}${cap.vi}">`;
    out += `\n<link rel="alternate" hreflang="x-default" href="${SITE_URL}${cap.vi}">`;
  } else {
    out += `\n<link rel="alternate" hreflang="x-default" href="${SITE_URL}${enPath}">`;
  }
  return out;
}

function nutNgonNgu(enPath) {
  const cap = CAP_NGON_NGU.find((c) => c.en === enPath);
  const viHref = cap && cap.vi ? cap.vi : "/index.html";
  const nhan = cap && cap.vi ? "Xem trang này bằng tiếng Việt" : "Sang bản tiếng Việt của PaceLand";
  return (
    '<div class="lang-switch" role="group" aria-label="Language">' +
      '<span class="cur" aria-current="true">EN</span>' +
      `<a href="${viHref}" hreflang="vi" lang="vi" title="${nhan}">VI</a>` +
    "</div>"
  );
}

function header(enPath) {
  const links = NAV_EN.map(
    (n) => `<a class="${n.href === enPath ? "active" : ""}" href="${n.href}">${n.label}</a>`
  ).join("");
  return `<header class="en-topbar">
  <div class="container">
    <a class="brand" href="/en/index.html" aria-label="PaceLand"><img src="/assets/img/logo.png" alt="PaceLand" width="150" height="40"></a>
    <nav class="en-nav" aria-label="Main navigation">${links}</nav>
    <div class="acts">
      ${nutNgonNgu(enPath)}
      <a class="tel" href="tel:${PHONE}">${PHONE_TEXT}</a>
      <a class="btn" href="/en/contact.html">Talk to an advisor</a>
    </div>
  </div>
</header>`;
}

function footer() {
  return `<footer class="en-footer">
  <div class="container">
    <img src="/assets/img/logo-white.png" alt="PaceLand" width="150" height="40">
    <nav aria-label="Footer navigation">
      ${NAV_EN.map((n) => `<a href="${n.href}">${n.label}</a>`).join(" · ")}
      · <a href="/index.html" hreflang="vi" lang="vi">Tiếng Việt</a>
    </nav>
    <p>Pace Land Investment Joint Stock Company · 35 Street 36, Quarter 2, Binh Trung Ward, Thu Duc City, Ho Chi Minh City<br>
    Hotline <a href="tel:${PHONE}">${PHONE_TEXT}</a> · <a href="mailto:contact@paceland.vn">contact@paceland.vn</a></p>
    <p class="fine">PaceLand is a real estate advisory, not a law firm. Everything on these pages is general information drawn from the sources named on each page, current at the date shown. Project specifications, prices and payment terms come from developer documents and can change without notice. Nothing here is an offer, a contract, or legal or tax advice. Before you sign anything or transfer money, read the developer's own documents and take independent legal advice.</p>
  </div>
</footer>`;
}

function trang({ slug, title, description, keywords, image, body, schema, ogType }) {
  const enPath = "/en/" + slug;
  const url = SITE_URL + enPath;
  const img = image || "/assets/img/og-image.jpg";
  const ld = [ORG_SCHEMA, ...(schema || [])]
    .map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`)
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="icon" href="/assets/img/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,600;1,700;1,800&family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/styles.css">
<link rel="stylesheet" href="/assets/css/landing.css">
<link rel="stylesheet" href="/assets/css/en.css">
<link rel="canonical" href="${url}">
${khoiHreflang(enPath)}
<meta name="keywords" content="${keywords}">
<meta name="author" content="PaceLand">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#C70018">
<link rel="apple-touch-icon" href="/assets/img/icon.png">
<meta property="og:type" content="${ogType || "website"}">
<meta property="og:site_name" content="PaceLand">
<meta property="og:locale" content="en_US">
<meta property="og:locale:alternate" content="vi_VN">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE_URL}${img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${SITE_URL}${img}">
${ld}
</head>
<body class="en">
${header(enPath)}
<main>
${body}
</main>
${footer()}
<div class="lp-sticky">
  <a class="call" href="tel:${PHONE}">Call</a>
  <a href="https://zalo.me/${PHONE}" target="_blank" rel="noopener">Zalo</a>
  <a class="reg" href="/en/contact.html">Talk to an advisor</a>
</div>
<script src="/assets/js/data.js"></script>
<script src="/assets/js/main.js"></script>
</body>
</html>
`;
}

/* ---------- mảnh dùng lại ---------- */

function formLead(source, tieuDe, moTa) {
  return `<div class="lp-form-card">
  <h2>${tieuDe}</h2>
  <p class="note">${moTa}</p>
  <form data-pace-form data-lead-source="${source}">
    <input type="hidden" name="ngon_ngu" value="en">
    <div class="field-row two">
      <div class="form-field"><label>Full name *</label><input name="name" required placeholder="Your name"></div>
      <div class="form-field"><label>Phone or WhatsApp *</label><input name="phone" type="tel" required placeholder="+84 ..."></div>
    </div>
    <div class="form-field" style="margin-top:.9rem"><label>What are you looking for?</label>
      <select name="nhu_cau">
        <option selected>An apartment to live in</option>
        <option>An apartment to rent out</option>
        <option>Still comparing projects</option>
        <option>I want to understand the ownership rules first</option>
      </select>
    </div>
    <button class="btn btn--lg mt-2" type="submit" style="width:100%;justify-content:center">Request information</button>
    <div class="form-success mt-2">Thank you. A PaceLand advisor will contact you. Need us now? Call <strong>${PHONE_TEXT}</strong>.</div>
    <p class="priv">Your details are kept confidential and used only to advise you on property.</p>
  </form>
</div>`;
}

/* ---------- nội dung từng trang ---------- */

const NGAY_CAP_NHAT = "20 December 2026";

const PAGES = [
  /* ====================== 1. TRANG CHU ====================== */
  {
    slug: "index.html",
    title: "Buying an Apartment in Ho Chi Minh City as a Foreigner | PaceLand",
    description:
      "Independent advice for international buyers in Ho Chi Minh City. The foreign ownership rules in plain English, the projects that still have foreign quota, and the payment schedules worked out in full before you commit.",
    keywords:
      "buy apartment Ho Chi Minh City foreigner, foreign ownership Vietnam property, Vietnam real estate foreigners, Thu Thiem apartment, PaceLand",
    image: "/assets/img/media/the-global-city-1.jpg",
    body: `
<section class="en-hero">
  <div class="container">
    <div>
      <span class="eyebrow">PaceLand · Ho Chi Minh City</span>
      <h1>Buying property here is allowed. The limits are what nobody explains.</h1>
      <p class="sub">Foreign individuals can own apartments in Vietnam. What changes the decision is the detail: a fifty-year term rather than freehold, a hard thirty per cent cap on every apartment building, and payment schedules that run years before you hold a key. We put all of it in front of you before you pay anything.</p>
      <div class="lp-chips">
        <span class="chip"><b>50</b> years, renewable once</span>
        <span class="chip"><b>30%</b> cap per building</span>
        <span class="chip">Advice is <b>free</b> to buyers</span>
      </div>
      <p class="mt-3"><a class="btn btn--lg" href="/en/foreign-ownership-vietnam.html">Start with the ownership rules</a></p>
    </div>
    ${formLead("en-home", "Ask us a question", "Tell us what you are trying to work out. We answer in English, and we will tell you when the answer is no.")}
  </div>
</section>

<section class="section section--ivory">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Why this page exists</span>
      <h2 class="section-title mt-1">Most listing sites will not tell you what you are actually buying</h2>
    </div>
    <div class="en-prose">
      <p>Search for an apartment in Ho Chi Minh City and you will find the same renderings on a hundred sites, each with a phone number and no mention of the three things that decide whether the purchase works for you.</p>
      <ul>
        <li><b>Your ownership has an end date.</b> A foreign individual owns for no more than fifty years from the day the certificate is issued, renewable once. A Vietnamese buyer in the next unit owns indefinitely. The term is printed on your certificate.</li>
        <li><b>The building has a quota.</b> No more than thirty per cent of the apartments in any one building may be foreign-owned. When that fills, the answer is no, whatever the sales desk told you last month.</li>
        <li><b>You pay for years before you move in.</b> Most projects here sell off-plan. You will be paying instalments through 2029 on a building that does not exist yet, so who guarantees your money matters more than the finish of the show unit.</li>
      </ul>
      <p>None of that makes buying a bad idea. It makes it a decision you should take with the numbers in front of you. That is the only thing this English section is for.</p>
    </div>
  </div>
</section>

<section class="section section--paper">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Where to start</span>
      <h2 class="section-title mt-1">Three pages, in order</h2>
    </div>
    <div class="en-cards">
      <a class="en-card" href="/en/foreign-ownership-vietnam.html">
        <h3>1. What you are allowed to own</h3>
        <p>The rules straight from the 2023 Housing Law: who qualifies, the fifty-year term and its renewal, the thirty per cent cap, the exception for anyone married to a Vietnamese citizen, and what happens if you inherit beyond the cap.</p>
        <span class="more">Read the rules</span>
      </a>
      <a class="en-card" href="/en/projects.html">
        <h3>2. Which projects are open to you</h3>
        <p>The developments we track in Ho Chi Minh City, with what is confirmed and what is still unpublished marked separately, so you can tell a fact from a sales line.</p>
        <span class="more">See the projects</span>
      </a>
      <a class="en-card" href="/en/masteri-ct2.html">
        <h3>3. What the payments really look like</h3>
        <p>Masteri CT2 launched in December 2026 with three payment options. We worked out what each one costs you in full, including the one that looks free and is not.</p>
        <span class="more">See the worked example</span>
      </a>
    </div>
  </div>
</section>

<section class="section section--ivory">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">How we work</span>
      <h2 class="section-title mt-1">We are paid by the developer, and you should know that</h2>
    </div>
    <div class="en-prose">
      <p>PaceLand is a brokerage. When you buy through us the developer pays our commission, which is why our advice costs you nothing and why you should weigh it accordingly. We think the honest response to that is to be useful enough that the arrangement does not matter: to show you the schedule that costs you least rather than the one that pays us most, and to say plainly when a project is not right for you.</p>
      <p>What we will do: send you the developer's own price sheet for the specific unit, translate the terms that matter, tell you how much foreign quota is left in a building before you get attached to it, and work out each payment option in full.</p>
      <p>What we will not do: tell you a figure we cannot source, promise a rental yield, or push you to transfer a booking deposit before you have read what you are signing.</p>
    </div>
  </div>
</section>
`
  },

  /* ============ 2. HUONG DAN SO HUU CHO NGUOI NUOC NGOAI ============ */
  {
    slug: "foreign-ownership-vietnam.html",
    title: "Can Foreigners Buy Property in Vietnam? The 2026 Rules | PaceLand",
    description:
      "Yes, with limits. Foreign individuals may own apartments for up to 50 years, renewable once, capped at 30% of any building and 250 landed houses per ward-sized area. Straight from the 2023 Housing Law, Articles 19 and 20.",
    keywords:
      "can foreigners buy property in Vietnam, foreign ownership Vietnam apartment, Vietnam 2023 Housing Law, 50 year ownership Vietnam, 30 percent foreign quota, buy apartment Vietnam as foreigner",
    ogType: "article",
    body: `
<section class="en-hero en-hero--slim">
  <div class="container">
    <div>
      <span class="eyebrow">Updated ${NGAY_CAP_NHAT}</span>
      <h1>Can a foreigner buy property in Vietnam?</h1>
      <p class="sub">Yes, and the rules are clearer than their reputation. What follows is taken from the Law on Housing 2023 (Law 27/2023/QH15), which took effect on 1 August 2024, with the relevant provisions in Articles 19 and 20. Where the law leaves something to the Government, we say so rather than guessing.</p>
    </div>
  </div>
</section>

<section class="section section--tight section--ivory">
  <div class="container">
    <div class="en-prose">
      <h2>The short answer</h2>
      <p>A foreign individual who enters Vietnam legally may buy and own <b>apartments and landed housing in commercial housing projects</b>. You get a certificate in your own name. You may sell, lease, gift and bequeath it. Three limits apply, and they are the whole of the difference between your position and a Vietnamese buyer's.</p>
      <div class="post-table-wrap mt-3">
        <table class="post-table">
          <caption class="sr-only">The three limits on foreign property ownership in Vietnam</caption>
          <thead><tr><th scope="col">Limit</th><th scope="col">What it says</th><th scope="col">Source</th></tr></thead>
          <tbody>
            <tr><td><b>Term</b></td><td><b>50 years maximum</b> from the date your certificate is issued, <b>renewable once</b> for a further period of up to 50 years if you want it. The term must be written on the certificate itself.</td><td>Article 20.2(c)</td></tr>
            <tr><td><b>Share of a building</b></td><td>Foreign owners together may hold no more than <b>30% of the apartments in one apartment building</b>.</td><td>Article 19.1</td></tr>
            <tr><td><b>Landed housing</b></td><td>For villas and terraced houses, no more than <b>250 houses</b> within an area whose population is equivalent to one ward.</td><td>Article 19.1</td></tr>
          </tbody>
        </table>
      </div>
      <p class="mt-3">Article 19.2 closes the obvious gap: if a ward-sized area contains several apartment buildings, or a street of landed houses, the same ceilings still apply rather than multiplying.</p>
    </div>
  </div>
</section>

<section class="section section--paper">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">The exception worth knowing</span>
      <h2 class="section-title mt-1">Married to a Vietnamese citizen? The term does not apply to you</h2>
    </div>
    <div class="en-prose">
      <p>Article 20.2(c) ends with a sentence that changes the picture entirely for a large number of buyers: a foreign individual <b>married to a Vietnamese citizen living in Vietnam</b> owns housing with the rights of a Vietnamese citizen. No fifty-year clock, no end date on the certificate.</p>
      <p>If that describes you, say so at the start of any conversation with a sales desk. It changes which units you can be sold, and it changes what your property is worth when you come to sell it, because your buyer inherits your position rather than the remainder of a term.</p>
    </div>
  </div>
</section>

<section class="section section--ivory">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">The part people get wrong</span>
      <h2 class="section-title mt-1">What the fifty-year term actually means when you sell</h2>
    </div>
    <div class="en-prose">
      <p>The common worry is that the building is taken away after fifty years. That is not what the provision says. The term attaches to <b>your</b> ownership, counted from the issue of <b>your</b> certificate, and it can be renewed once.</p>
      <p>The commercial consequence is subtler and matters more. If you sell to another foreign buyer, they take over the remaining term. If you sell to a Vietnamese buyer, the position converts to ordinary indefinite ownership. So a foreign-owned unit has two different values depending on who is buying it, and the gap widens as the term runs down. Ten years in, you are selling thirty to forty remaining years to a foreign buyer and something permanent to a local one.</p>
      <p>This is the single most important thing to understand before you choose between a project aimed at foreign buyers and one where most units go to Vietnamese owners. It is also the reason the thirty per cent cap is worth asking about early: in a building where foreign quota is nearly full, your eventual pool of foreign buyers is capped too.</p>
    </div>
  </div>
</section>

<section class="section section--paper">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Gifts and inheritance</span>
      <h2 class="section-title mt-1">Beyond the cap, you receive the value, not the property</h2>
    </div>
    <div class="en-prose">
      <p>Article 20.2(b) covers the case where a foreign individual is gifted or inherits housing that falls outside the permitted categories, exceeds the quantity limits in Article 19, or sits in an area designated as needed for national defence and security. In those cases you are entitled to <b>the value of the housing</b>, not ownership of it.</p>
      <p>Worth knowing if you are planning to pass property to children who are not Vietnamese citizens: what they receive may be a payment rather than the apartment.</p>
    </div>
  </div>
</section>

<section class="section section--ivory">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">What is not covered</span>
      <h2 class="section-title mt-1">Three things this law does not give you</h2>
    </div>
    <div class="en-prose">
      <ul>
        <li><b>Land.</b> All land in Vietnam is under state ownership with use rights granted on top. The Housing Law gives you ownership of housing, not of land as such. Nobody, Vietnamese or foreign, buys land outright here.</li>
        <li><b>Areas reserved for defence and security.</b> Article 19.3 leaves it to the Government to define these. A project inside one is closed to foreign buyers regardless of its quota.</li>
        <li><b>Condotels and other commercial-land products.</b> A unit built on commercial-service land and sold as tourist accommodation is not <i>housing</i> under this law, so the foreign ownership route described here does not apply to it. These are sold on a different basis with a fixed land term, and if you are considering one, take specific legal advice rather than assuming the apartment rules carry over.</li>
      </ul>
      <p>The detailed implementing rules, including how a "ward-sized population" is calculated and how renewal works in practice, are set by the Government under Article 19.3, principally through Decree 95/2024/ND-CP.</p>
    </div>
  </div>
</section>

<section class="section section--paper">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Before you transfer anything</span>
      <h2 class="section-title mt-1">Five questions to put to the sales desk in writing</h2>
    </div>
    <div class="en-prose">
      <ol>
        <li><b>How much foreign quota is left in this specific building?</b> Not the project, the building. Ask for it in writing and ask when the figure was last updated.</li>
        <li><b>Is there a bank guarantee on this project, and which bank?</b> For housing sold before completion, Vietnamese law requires the developer to have a bank guarantee of its financial obligations to buyers, and lets the buyer decline it in writing. Some price sheets offer a small discount for declining. Think hard before taking it.</li>
        <li><b>What exactly is the booking deposit, and when is it refundable?</b> Get the receipt terms before the transfer, not after.</li>
        <li><b>Show me the price sheet for this unit.</b> The unit code, the usable area, the net price, every discount line and the full instalment schedule. Every number you have been told should appear on it.</li>
        <li><b>If I choose the loan option, what happens when the interest support ends?</b> The margin, the reset formula, and the early repayment penalty are in the credit contract, not the price sheet.</li>
      </ol>
      <p class="mt-3">We can get you the first four. The fifth comes from the bank, and it should be read before you sign the deposit agreement rather than after.</p>
    </div>
    <div class="mt-3" style="max-width:640px;margin-inline:auto">
      ${formLead("en-ownership-guide", "Ask about a specific building", "Tell us which project you are looking at and we will come back with the remaining foreign quota and the current price sheet.")}
    </div>
  </div>
</section>
`,
    schema: [
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Can foreigners buy property in Vietnam?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. Under the Law on Housing 2023 (Law 27/2023/QH15), in force since 1 August 2024, a foreign individual who enters Vietnam legally may buy, lease-purchase, receive as a gift, inherit and own apartments and landed housing within commercial housing projects, and is issued a certificate in their own name. Three limits apply: ownership runs for a maximum of 50 years from the date the certificate is issued and may be renewed once; foreign owners together may hold no more than 30% of the apartments in one apartment building; and for landed housing no more than 250 houses within an area with a population equivalent to one ward. Projects in areas designated as needed for national defence and security are excluded."
            }
          },
          {
            "@type": "Question",
            name: "How long can a foreigner own an apartment in Vietnam?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "A maximum of 50 years, counted from the date the ownership certificate is issued, under Article 20.2(c) of the Law on Housing 2023. It may be extended once for a further period of up to 50 years if the owner wants it. The term must be stated on the certificate. The limit attaches to the individual owner rather than to the building, so selling to a Vietnamese buyer converts the position to ordinary indefinite ownership, while selling to another foreign buyer passes on only the remaining term."
            }
          },
          {
            "@type": "Question",
            name: "Is there a limit on how many apartments foreigners can own in one building in Vietnam?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. Article 19.1 of the Law on Housing 2023 caps foreign ownership at 30% of the apartments in a single apartment building. For landed housing such as villas and terraced houses, the limit is 250 houses within an area whose population is equivalent to one ward. Article 19.2 adds that where a ward-sized area contains several apartment buildings, or landed houses along one street, the same ceilings still apply rather than being multiplied. Because quota is allocated in order of registration, the practical advice is to ask how much remains in the specific building before committing to a unit."
            }
          },
          {
            "@type": "Question",
            name: "Does the 50-year ownership limit apply if I am married to a Vietnamese citizen?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No. Article 20.2(c) of the Law on Housing 2023 provides that a foreign individual married to a Vietnamese citizen living in Vietnam owns housing with the rights of a Vietnamese citizen. There is no 50-year term and no end date recorded on the certificate. This materially changes resale value, because a future buyer takes an indefinite position rather than the remainder of a term, so it is worth raising at the start of any discussion with a sales desk."
            }
          },
          {
            "@type": "Question",
            name: "Can foreigners buy land in Vietnam?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No, and neither can Vietnamese citizens in the sense the question usually means. All land in Vietnam is under state ownership, with land use rights granted on top of it. The Law on Housing 2023 gives foreign individuals ownership of housing, not ownership of land. What a foreign buyer acquires is the housing unit together with the associated rights, for the term recorded on the certificate."
            }
          },
          {
            "@type": "Question",
            name: "Can a foreigner buy a condotel in Vietnam?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "A condotel is built on commercial-service land and sold as tourist accommodation rather than as housing, so it falls outside the Law on Housing provisions that allow foreign individuals to own apartments. These products are sold on a different legal basis with a fixed land term set by the land allocation decision for the project. Anyone considering a condotel should take specific legal advice on what they would hold and for how long, rather than assuming the apartment ownership rules carry across."
            }
          },
          {
            "@type": "Question",
            name: "What happens if a foreigner inherits property in Vietnam beyond the ownership limit?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Article 20.2(b) of the Law on Housing 2023 provides that where a foreign individual is gifted or inherits housing that is outside the permitted categories, exceeds the quantity limits in Article 19, or lies in an area designated as needed for national defence and security, that person is entitled to the value of the housing rather than to ownership of it. This matters for estate planning where the intended beneficiaries are not Vietnamese citizens."
            }
          }
        ]
      }
    ]
  },

  /* ====================== 3. DANH SACH DU AN ====================== */
  {
    slug: "projects.html",
    title: "Ho Chi Minh City Projects Open to Foreign Buyers | PaceLand",
    description:
      "Apartment projects in Ho Chi Minh City where foreign buyers can purchase, ranked by how much of the building is already delivered, with the published facts separated from what has not been published.",
    keywords:
      "Ho Chi Minh City apartments for foreigners, buy apartment Vietnam foreigner, Thao Dien apartment, Thu Duc apartment project, ready to move in apartment HCMC",
    image: "/assets/img/media/the-global-city-1.jpg",
    body: `
<section class="en-hero en-hero--slim">
  <div class="container">
    <div>
      <span class="eyebrow">Updated ${NGAY_CAP_NHAT}</span>
      <h1>Ranked by how much of it already exists</h1>
      <p class="sub">Most comparisons of this kind are sorted by price. For someone buying from another country, the more useful order is how much of the building is finished, because that decides how long your money sits with a developer before you hold anything.</p>
    </div>
  </div>
</section>

<section class="section section--tight section--ivory">
  <div class="container">
    <div class="post-table-wrap">
      <table class="post-table">
        <caption class="sr-only">Ho Chi Minh City apartment projects open to foreign buyers, ordered by delivery status</caption>
        <thead><tr><th scope="col">Project</th><th scope="col">Entry price</th><th scope="col">Where it stands</th><th scope="col">What that means for you</th></tr></thead>
        <tbody>
          <tr>
            <td><b><a href="/en/the-berkley.html">The Berkley</a></b><br><small>Thao Dien &middot; SonKim Land</small></td>
            <td>&asymp; VND 250m per m&sup2;<br><small>reference, Sep 2026</small></td>
            <td><b>Finished</b><br><small>launched Mar 2026, built</small></td>
            <td>You can stand in the actual apartment. No multi-year instalment schedule. But only 85 units, so the foreign ceiling is 25.</td>
          </tr>
          <tr>
            <td><b><a href="/en/vinhomes-grand-park.html">Vinhomes Grand Park</a></b><br><small>Long Binh &middot; Vinhomes</small></td>
            <td>From VND 2.1bn<br><small>reference, Dec 2025</small></td>
            <td><b>Largely delivered</b><br><small>70,000+ residents</small></td>
            <td>More than 11,000 certificates issued by end 2024, so the paperwork is proven here. The trade-off is distance from the centre.</td>
          </tr>
          <tr>
            <td><b><a href="/en/eaton-park.html">Eaton Park</a></b><br><small>Mai Chi Tho &middot; Gamuda Land</small></td>
            <td>From VND 9.5bn<br><small>phase 3, Jul 2026</small></td>
            <td><b>Handover started</b><br><small>all 6 towers topped out</small></td>
            <td>Short remaining payment runway. Malaysian listed developer, and the city's densest expatriate rental corridor at the door.</td>
          </tr>
          <tr>
            <td><b><a href="/en/masteri-ct2.html">Masteri CT2</a></b><br><small>The Global City &middot; Masterise Homes</small></td>
            <td>Three payment routes published</td>
            <td><b>Just launched</b><br><small>11 Dec 2026</small></td>
            <td>Studio to 4 bedrooms. Tower count, unit count and handover date <i>not yet published</i>. The payment comparison is where the money is.</td>
          </tr>
          <tr>
            <td><b><a href="/en/gladia-heights.html">Gladia Heights</a></b><br><small>Vo Chi Cong &middot; Khang Dien &times; Keppel Land</small></td>
            <td>From VND 4.4bn<br><small>reference, Sep 2026</small></td>
            <td><b>Under construction</b><br><small>handover expected Q4 2027</small></td>
            <td>Roughly two years of paying before handover, certificates expected 2028. The partner is Keppel Land, owned by Singapore-listed Keppel Ltd.</td>
          </tr>
          <tr>
            <td><b><a href="/en/the-prive.html">The Priv&eacute;</a></b><br><small>Nam Rach Chiec &middot; Bluemarq Group</small></td>
            <td>&asymp; VND 133m per m&sup2;<br><small>ex-VAT, Jul 2026</small></td>
            <td><b>Advanced, date open</b><br><small>handover not published</small></td>
            <td>Construction is verifiable tower by tower, but the handover date has not been released. Settle it in the contract before paying.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</section>

<section class="section section--ink">
  <div class="container">
    <div class="en-prose en-prose--dark">
      <span class="eyebrow">Read this before the table</span>
      <h2>Finished and unfinished are two different purchases</h2>
      <p>A completed building and a drawing of one are sold on the same page, at similar prices per square metre, using the same photographs. They are not the same transaction, and the difference falls hardest on a buyer who is not in the country.</p>
      <p>On a finished building you can verify what you are buying: the actual light at four in the afternoon, the actual noise, the actual view from that floor rather than from the floor in the rendering. The money moves once. The ownership certificate is a question with an answer today.</p>
      <p>On an unbuilt one you are extending credit to a developer for two or three years, in instalments, against a building that does not exist, with a handover date that may move. That can be an entirely sensible thing to do, and it is how most of this market works. But it should be a decision you made, not one you drifted into because the brochure looked the same.</p>
      <p>The question that separates them is simple and worth asking out loud: <b>if this developer stopped work tomorrow, what would I be holding?</b></p>
    </div>
  </div>
</section>

<section class="section section--tight section--paper">
  <div class="container">
    <div class="en-prose">
      <h2>The master plan behind two of these</h2>
      <p>Masteri CT2 sits inside <a href="/en/the-global-city.html">The Global City</a>, a 117.4 hectare township by Masterise Homes with a master plan by Foster + Partners. If you are looking at CT2, the township page is worth reading first: the stage each subzone has reached differs sharply, and the SOHO commercial street has been handed over with certificates since 30 November 2024, which tells you something about the delivery record there.</p>
      <h2>What is deliberately not on this list</h2>
      <p><b>Resort and beach projects.</b> We advise on several, and they are absent here on purpose. Condotels and most beach-resort apartments are built on commercial-service land and are not classified as housing under the Law on Housing, so the foreign ownership route described in <a href="/en/foreign-ownership-vietnam.html">our guide</a> does not apply to them at all. Selling one to a foreign buyer on the strength of that guide would be selling into a legal dead end. If a resort product interests you, ask and we will tell you exactly what you would and would not own.</p>
      <p><b>Landed housing.</b> Villas, townhouses and shophouses fall under a separate and much tighter cap: 250 houses in an area of ward-sized population, rather than 30% of a building. It is workable, but it is a different conversation.</p>
      <p><b>Off-market transactions.</b> Part of what PaceLand handles is not published anywhere, in either language. If nothing here fits, that does not mean nothing exists.</p>
      <p><a href="/du-an.html" hreflang="vi" lang="vi">See the full portfolio on the Vietnamese site</a></p>
    </div>
    <div class="mt-3" style="max-width:640px;margin-inline:auto">
      ${formLead("en-projects", "Ask about availability", "Tell us the project and unit type. We come back with the remaining foreign quota for that specific building and the developer's current price sheet.")}
    </div>
  </div>
</section>
`
  },

  /* ====================== 4. MASTERI CT2 ====================== */
  {
    slug: "masteri-ct2.html",
    title: "Masteri CT2, The Global City: The Three Payment Options Compared | PaceLand",
    description:
      "Masteri CT2 launched on 11 December 2026 at The Global City. Three payment options with discounts of 6%, 12% and zero. We work out what each one really costs, including the one that looks free.",
    keywords:
      "Masteri CT2, Masteri CT2 payment, The Global City apartment, Masterise Homes, studio apartment Ho Chi Minh City, buy Masteri CT2 foreigner",
    image: "/assets/img/media/the-global-city-1.jpg",
    body: `
<section class="en-hero en-hero--slim">
  <div class="container">
    <div>
      <span class="eyebrow">Launched 11 December 2026 · The Global City</span>
      <h1>Masteri CT2: three ways to pay, and what each really costs</h1>
      <p class="sub">The newest high-rise subzone at The Global City, and the first there to offer studios alongside one to four bedroom layouts. Project facts below come from the launch announcement and press coverage of 17 December 2026. The payment terms come from the developer's own price calculation sheet dated 18 December 2026.</p>
    </div>
    ${formLead("en-masteri-ct2", "Request the Masteri CT2 price sheet", "We send the floor-by-floor availability, the layouts, and the developer's price sheet for the specific unit you are considering.")}
  </div>
</section>

<section class="section section--tight section--ivory">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Confirmed and unconfirmed</span>
      <h2 class="section-title mt-1">What the developer has actually published</h2>
    </div>
    <div class="post-table-wrap">
      <table class="post-table">
        <caption class="sr-only">Masteri CT2: published and unpublished information</caption>
        <thead><tr><th scope="col">Item</th><th scope="col">Position</th></tr></thead>
        <tbody>
          <tr><td>Launch date</td><td><b>11 December 2026</b></td></tr>
          <tr><td>Location</td><td>Fronting Lien Phuong Street, inside The Global City, Binh Trung Ward, Ho Chi Minh City</td></tr>
          <tr><td>Layouts</td><td>Studio to 4 bedrooms. <b>First high-rise subzone at The Global City with studios</b></td></tr>
          <tr><td>Handover condition</td><td>Fitted with built-in furniture</td></tr>
          <tr><td>On-site amenities</td><td>Lobby, co-working space, Business Lounge, retail and services at podium level</td></tr>
          <tr><td>Series</td><td>16th project in the Masteri Collection</td></tr>
          <tr><td>Booking deposit</td><td><b>VND 100 million</b> per unit, credited against instalment 1</td></tr>
          <tr><td>Number of towers, units, floors</td><td><i>Not published</i></td></tr>
          <tr><td>Layout areas</td><td><i>Not published</i></td></tr>
          <tr><td>Handover date</td><td><i>Not published.</i> The payment schedule's last dated instalment is 20 April 2029, so handover falls after that</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</section>

<section class="section section--ink">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">The decision</span>
      <h2 class="section-title mt-1" style="color:#fff">Three options, and the one that looks free is not</h2>
      <p class="lead mt-2" style="color:#D9C7AF;max-width:64ch">The three payment routes differ in when you pay, but the part that decides the cost is the discount attached to each. Taking a unit with a net price of VND 9.5 billion as a worked example:</p>
    </div>
    <div class="post-table-wrap">
      <table class="post-table">
        <caption class="sr-only">Masteri CT2 payment options compared</caption>
        <thead><tr><th scope="col">&nbsp;</th><th scope="col">Standard</th><th scope="col">Accelerated</th><th scope="col">70% loan</th></tr></thead>
        <tbody>
          <tr><td><b>Discount</b></td><td>6%</td><td><b>12%</b></td><td>0%</td></tr>
          <tr><td><b>Discount in money</b><br><small>on a VND 9.5bn unit</small></td><td>≈ VND 568m</td><td>≈ VND 1.14bn</td><td>nil</td></tr>
          <tr><td><b>When the bulk is paid</b></td><td>Nine instalments of 5% every two months, 20 Dec 2027 to 20 Apr 2029, then 25% at the handover notice</td><td>One payment of 70% by 30 Nov 2027</td><td>Bank disburses 70% by 30 Nov 2027</td></tr>
          <tr><td><b>Interest support</b></td><td>—</td><td>—</td><td>Yes, until the handover notice</td></tr>
        </tbody>
      </table>
    </div>
    <div class="en-prose en-prose--dark mt-3">
      <h3>The loan option costs about VND 568 million</h3>
      <p>The loan route carries interest support from the developer and a discount of zero, where the standard route carries a discount of six per cent. Choosing the loan therefore means giving up that six per cent, which on a VND 9.5 billion unit is roughly VND 568 million. That is the real price of the interest support, and the question to ask is whether the interest you genuinely avoid during the support period comes to more than that. Answering it requires the length of the support period and the reset formula afterwards, both of which sit in the credit contract rather than the price sheet.</p>
      <h3>Paying early returns roughly 9% a year</h3>
      <p>The accelerated route pays six per cent more than the standard one. In exchange you hand over about VND 6.2 billion roughly twelve months earlier on average, for about VND 568 million. That works out at approximately nine per cent a year on the money brought forward, which is better than a Vietnamese bank deposit. The arithmetic favours it if you are holding idle cash. What the arithmetic does not price is that the money sits with the developer for years before you hold a key, and since the handover date has not been published, the twelve month figure is our estimate from the payment schedule rather than a commitment.</p>
      <h3>The 0.35% for declining the bank guarantee</h3>
      <p>The price sheet carries a separate discount line of 0.35% that applies if the buyer declines to receive the bank guarantee certificate. Housing sold before completion requires the developer to hold a bank guarantee of its financial obligations, and the buyer is entitled to decline it in writing. On a VND 9.5 billion unit the discount is about VND 33 million. In exchange, if the developer hands over late, there is no bank standing behind your money. On a project whose handover date is not yet published, that is a low price for the protection you would be giving up.</p>
    </div>
    <p class="mt-3" style="text-align:center"><a class="btn btn--lg" href="/masteri-ct2.html#thanh-toan" hreflang="vi" lang="vi">Open the full payment calculator (Vietnamese)</a></p>
  </div>
</section>

<section class="section section--paper">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">For foreign buyers</span>
      <h2 class="section-title mt-1">The quota question comes first</h2>
    </div>
    <div class="en-prose">
      <p>The developer's price sheet includes separate schedules for foreign buyers, so the subzone does sell to them. The instalment percentages and dates match the standard Vietnamese schedule; what differs is the paperwork, not the cash flow.</p>
      <p>What matters more is the ceiling. No more than thirty per cent of the apartments in any one building may be foreign-owned, and quota goes in order of registration. On a subzone that launched days ago this is the first question to settle, before you choose a layout or a floor. Ask for the remaining quota in the specific building, in writing, with the date it was last updated.</p>
      <p class="mt-2"><a href="/en/foreign-ownership-vietnam.html">How the thirty per cent cap and the fifty-year term work</a></p>
    </div>
  </div>
</section>
`,
    schema: [
      {
        "@context": "https://schema.org",
        "@type": "ApartmentComplex",
        name: "Masteri CT2",
        url: SITE_URL + "/en/masteri-ct2.html",
        image: SITE_URL + "/assets/img/media/the-global-city-1.jpg",
        description:
          "High-rise subzone within The Global City township developed by Masterise Homes, launched to the market on 11 December 2026. The first high-rise subzone at The Global City to offer studio units, alongside one to four bedroom layouts, handed over with built-in furniture. Located fronting Lien Phuong Street. The 16th project in the Masteri Collection series.",
        containedInPlace: {
          "@type": "Place",
          name: "The Global City",
          url: SITE_URL + "/en/the-global-city.html"
        },
        address: {
          "@type": "PostalAddress",
          streetAddress: "Lien Phuong Street, The Global City, Binh Trung Ward",
          addressLocality: "Ho Chi Minh City",
          addressRegion: "Ho Chi Minh City",
          addressCountry: "VN"
        },
        containsPlace: [
          { "@type": "Apartment", name: "Studio" },
          { "@type": "Apartment", name: "1 bedroom" },
          { "@type": "Apartment", name: "2 bedrooms" },
          { "@type": "Apartment", name: "3 bedrooms" },
          { "@type": "Apartment", name: "4 bedrooms" }
        ]
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "What are the payment options for Masteri CT2?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "The developer's price calculation sheet dated 18 December 2026 sets out three. Standard carries a 6% discount and spreads payment across 14 instalments, ending with 25% at the estimated handover notice. Accelerated carries a 12% discount and concentrates 70% into a single payment due 30 November 2027. The third is a 70% bank loan with developer interest support until the handover notice, which carries no payment-method discount. All three begin with a booking deposit of VND 100 million, followed by 10% of the selling price within seven days to sign the deposit agreement, with the booking amount credited against that instalment."
            }
          },
          {
            "@type": "Question",
            name: "Is the zero interest loan at Masteri CT2 actually free?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No. The loan option carries a payment-method discount of zero, while the standard option carries 6%. Choosing the loan means forgoing that 6%, which on a unit with a net selling price of VND 9.5 billion is approximately VND 568 million. That figure is the real cost of the interest support, and should be compared against the interest actually avoided during the support period. The length of that period and the rate reset formula afterwards are set out in the credit contract rather than the price sheet, so both should be read before signing the deposit agreement."
            }
          },
          {
            "@type": "Question",
            name: "Can foreigners buy at Masteri CT2?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. The developer's price calculation sheet includes separate payment schedules for foreign buyers, with the same instalment percentages and dates as the Vietnamese standard schedule. Under the Law on Housing 2023 a foreign individual may own for a maximum of 50 years from the issue of the certificate, renewable once, and foreign owners together may hold no more than 30% of the apartments in any one building. Because quota is allocated in order of registration and the subzone launched in December 2026, the remaining foreign quota in the specific building should be confirmed in writing before choosing a unit."
            }
          },
          {
            "@type": "Question",
            name: "When will Masteri CT2 be handed over?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "The developer has not published a handover date. What can be said from the price calculation sheet dated 18 December 2026 is that the last instalment carrying a specific date falls on 20 April 2029, with the final instalment due on issue of the estimated handover notice after that. Handover therefore falls after April 2029 on the schedule as published. The sheet itself states that the schedule in it is indicative and that actual progress follows the developer's notices from time to time."
            }
          }
        ]
      }
    ]
  },

  /* ====================== 5. THE GLOBAL CITY ====================== */
  {
    slug: "the-global-city.html",
    title: "The Global City, Ho Chi Minh City: Township Overview | PaceLand",
    description:
      "A 117.4 hectare township in eastern Ho Chi Minh City developed by Masterise Homes, master planned by Foster + Partners. The subzones, what has been delivered, and what is still being built.",
    keywords:
      "The Global City, Masterise Homes, Foster Partners Ho Chi Minh City, Thu Duc township, SOHO commercial street, Binh Trung",
    image: "/assets/img/media/the-global-city-1.jpg",
    body: `
<section class="en-hero en-hero--slim">
  <div class="container">
    <div>
      <span class="eyebrow">Updated ${NGAY_CAP_NHAT}</span>
      <h1>The Global City</h1>
      <p class="sub">A 117.4 hectare township on Do Xuan Hop and Lien Phuong streets in Binh Trung Ward, eastern Ho Chi Minh City. Developed by Masterise Homes, with SDI Corp named on the project, which was allocated the land in January 2001. Master plan by Foster + Partners, signed in London on 22 February 2022; landscape by WATG.</p>
    </div>
  </div>
</section>

<section class="section section--tight section--ivory">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">The subzones</span>
      <h2 class="section-title mt-1">Seven, at different stages</h2>
    </div>
    <div class="post-table-wrap">
      <table class="post-table">
        <caption class="sr-only">The Global City subzones</caption>
        <thead><tr><th scope="col">Subzone</th><th scope="col">Type</th><th scope="col">Status</th><th scope="col">Detail</th></tr></thead>
        <tbody>
          <tr><td><b>SOHO</b></td><td>Shophouses</td><td>Delivered</td><td>915 five-storey commercial townhouses with lifts, certificates issued from 30 November 2024</td></tr>
          <tr><td><b>SOLA</b></td><td>Low rise</td><td>Under development</td><td>—</td></tr>
          <tr><td><b>Masteri Grand View</b></td><td>Apartments</td><td>Selling</td><td>Two towers, Spark and Glow, 25 floors, 616 units of 57 to 181 m². Topped out 29 January 2026</td></tr>
          <tr><td><b>LUMIÈRE Midtown</b></td><td>Apartments</td><td>Under construction</td><td>Two towers, 23 residential floors, 808 units. Handover expected 2027</td></tr>
          <tr><td><b>Masteri Park Place</b></td><td>Apartments</td><td>Next phase</td><td>3.12 hectares, four towers of 24 to 27 floors plus an office tower. Main contractor Coteccons per November 2025 sales material</td></tr>
          <tr><td><b>Masteri Cosmo Central</b></td><td>Apartments</td><td>Launched 15 Jan 2026</td><td>Six towers of 19 to 29 floors with an office tower</td></tr>
          <tr><td><b><a href="/en/masteri-ct2.html">Masteri CT2</a></b></td><td>Apartments</td><td>Launched 11 Dec 2026</td><td>Studio to 4 bedrooms, the first subzone here with studios, fronting Lien Phuong Street</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</section>

<section class="section section--paper">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">The township</span>
      <h2 class="section-title mt-1">Planned for roughly 40,000 residents</h2>
    </div>
    <div class="en-prose">
      <p>The detailed 1/500 plan, as adjusted, was approved in November 2015. The township is planned for around 40,000 residents and 20,400 people working on site, with a two kilometre water feature canal, a City Park of 13 hectares and 123,000 m² of planned retail.</p>
      <p>Ownership is indefinite for Vietnamese buyers and runs for 50 years for foreign individuals, which is the ordinary position under the Law on Housing 2023 rather than anything specific to this project. The thirty per cent per building cap applies here as everywhere.</p>
      <p>The point worth making about the location is that it is no longer a drawing. SOHO is handed over with certificates issued and trading, which tells you more about delivery risk than any rendering of a future phase.</p>
      <p class="mt-2"><a href="/du-an/the-global-city.html" hreflang="vi" lang="vi">Full project file, legal status and progress (Vietnamese)</a></p>
    </div>
    <div class="mt-3" style="max-width:640px;margin-inline:auto">
      ${formLead("en-the-global-city", "Ask about The Global City", "Tell us which subzone and unit type interests you. We will come back with availability, remaining foreign quota and the current price sheet.")}
    </div>
  </div>
</section>
`
  },

  /* ====================== 6. LIEN HE ====================== */
  {
    slug: "contact.html",
    title: "Talk to a PaceLand Advisor in English | Ho Chi Minh City Property",
    description:
      "Ask about foreign ownership quota, payment schedules or a specific building in Ho Chi Minh City. We answer in English, and we tell you when the answer is no.",
    keywords:
      "Ho Chi Minh City property advisor English, PaceLand contact, buy apartment Vietnam help, real estate consultant Ho Chi Minh City",
    body: `
<section class="en-hero en-hero--slim">
  <div class="container">
    <div>
      <span class="eyebrow">Contact</span>
      <h1>Ask us something specific</h1>
      <p class="sub">The questions we are most useful on: how much foreign quota is left in a particular building, what a payment schedule actually costs across its full term, whether a project's legal position is what the sales desk says it is, and which of the three payment options fits the money you have.</p>
      <p class="sub mt-2">Advice is free to buyers because developers pay our commission on completion. We would rather tell you a project is wrong for you than place you in it.</p>
    </div>
    ${formLead("en-contact", "Send us your question", "Include the project or building name if you have one. We usually reply the same working day.")}
  </div>
</section>

<section class="section section--tight section--ivory">
  <div class="container">
    <div class="en-prose">
      <h2>Reach us directly</h2>
      <ul>
        <li><b>Phone and WhatsApp:</b> <a href="tel:${PHONE}">${PHONE_TEXT}</a></li>
        <li><b>Zalo:</b> <a href="https://zalo.me/${PHONE}" target="_blank" rel="noopener">chat on Zalo</a>, the messaging app most used in Vietnam</li>
        <li><b>Email:</b> <a href="mailto:contact@paceland.vn">contact@paceland.vn</a></li>
        <li><b>Office:</b> 35 Street 36, Quarter 2, Binh Trung Ward, Thu Duc City, Ho Chi Minh City</li>
      </ul>
      <p class="mt-3">Working hours are Monday to Saturday, 8:30 to 18:00 Indochina Time (UTC+7). If you are writing from Europe or the Americas, say what hours suit you and we will call then.</p>
      <h2 class="mt-3">Before you call, these may answer it</h2>
      <ul>
        <li><a href="/en/foreign-ownership-vietnam.html">What foreigners may own, for how long, and the thirty per cent cap</a></li>
        <li><a href="/en/masteri-ct2.html">Masteri CT2: the three payment options worked out in full</a></li>
        <li><a href="/en/projects.html">Projects we track, with the unpublished parts marked</a></li>
      </ul>
    </div>
  </div>
</section>
`
  }
];

/* ---------- chạy ---------- */

/* Trang dự án nằm ở build-en-duan.mjs; gọi ở đây vì chúng cần
   formLead và NGAY_CAP_NHAT của file này. */
const TAT_CA_TRANG = [...PAGES, ...duAnPages({ formLead, NGAY_CAP_NHAT })];

export function buildEn(ROOT) {
  const dir = path.join(ROOT, "en");
  fs.mkdirSync(dir, { recursive: true });
  let n = 0;
  for (const p of TAT_CA_TRANG) {
    const html = trang(p);
    const file = path.join(dir, p.slug);
    const before = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    if (before !== html) {
      fs.writeFileSync(file, html);
      n++;
    }
  }
  return { tong: TAT_CA_TRANG.length, capNhat: n, duongDan: TAT_CA_TRANG.map((p) => "/en/" + p.slug) };
}

/* Chạy trực tiếp: node tools/build-en.mjs */
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("build-en.mjs")) {
  const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const r = buildEn(ROOT);
  console.log(`  ✓ /en/: ${r.tong} trang (${r.capNhat} file cập nhật)`);
}
