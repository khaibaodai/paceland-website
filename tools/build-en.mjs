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
import { createHash } from "node:crypto";

/* Goc du an, tinh tu vi tri file nay. buildEn() nhan ROOT tu ben goi
   (prerender.mjs), nhung ham bam asset chay o tang module nen can
   moc rieng, khong phu thuoc thu muc dang dung. */
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
import { duAnPages, CAP_DU_AN, docCo, anhTag, khungAnh, thuVienAnh } from "./build-en-duan.mjs";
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
  { vi: "/chinh-sach-bao-mat.html", en: "/en/privacy.html" },
  { vi: "/dieu-khoan-su-dung.html", en: "/en/terms.html" },
  { vi: null, en: "/en/foreign-ownership-vietnam.html" },
  { vi: null, en: "/en/thao-dien.html" },
  { vi: null, en: "/en/thu-thiem.html" },
  ...CAP_DU_AN
];

/* Sáu mục. Đã đo lại bề rộng thanh đầu trang ở 1280/1120/1024/960/905
   sau khi thêm mục thứ sáu; các bậc thu gọn nằm trong assets/css/en.css. */
const NAV_EN = [
  { href: "/en/index.html", label: "Home" },
  { href: "/en/projects.html", label: "Projects" },
  { href: "/en/thao-dien.html", label: "Thao Dien" },
  { href: "/en/thu-thiem.html", label: "Thu Thiem" },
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

/* Nút mở menu và tấm menu dùng ĐÚNG id #burger / #mobileNav và đúng
   lớp .burger / .mobile-nav của bản tiếng Việt, nên initMobileMenu()
   sẵn có trong main.js nhận luôn và CSS trong styles.css dùng lại
   được — không phải viết thêm JS cho riêng phần tiếng Anh.
   Dưới 1024px thanh điều hướng ngang bị ẩn (xem en.css), trước đây
   khách dùng điện thoại không còn đường nào ngoài chân trang. */
function header(enPath) {
  const links = NAV_EN.map(
    (n) => `<a class="${n.href === enPath ? "active" : ""}" href="${n.href}">${n.label}</a>`
  ).join("");
  const cap = CAP_NGON_NGU.find((c) => c.en === enPath);
  const viHref = cap && cap.vi ? cap.vi : "/index.html";
  const mLinks = NAV_EN.map(
    (n) => `<a href="${n.href}"${n.href === enPath ? ' aria-current="page"' : ""}>${n.label}</a>`
  ).join("\n    ");
  return `<header class="en-topbar">
  <div class="container">
    <a class="brand" href="/en/index.html" aria-label="PaceLand"><img src="/assets/img/logo.png" alt="PaceLand" width="150" height="40"></a>
    <nav class="en-nav" aria-label="Main navigation">${links}</nav>
    <div class="acts">
      ${nutNgonNgu(enPath)}
      <a class="tel" href="tel:${PHONE}">${PHONE_TEXT}</a>
      <a class="btn" href="/en/contact.html">Talk to an advisor</a>
    </div>
    <button class="burger" id="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="mobileNav"><span></span><span></span><span></span></button>
  </div>
</header>
<div class="mobile-nav" id="mobileNav" aria-label="Menu">
    ${mLinks}
    <a href="${viHref}" hreflang="vi" lang="vi">Tiếng Việt</a>
  <div class="m-foot"><a href="tel:${PHONE}" style="color:var(--red);font-weight:700">${PHONE_TEXT}</a><br>contact@paceland.vn</div>
</div>`;
}

function footer() {
  return `<footer class="en-footer">
  <div class="container">
    <img src="/assets/img/logo-white.png" alt="PaceLand" width="150" height="40">
    <nav aria-label="Footer navigation">
      ${NAV_EN.map((n) => `<a href="${n.href}">${n.label}</a>`).join(" · ")}
      · <a href="/en/privacy.html">Privacy policy</a> · <a href="/en/terms.html">Terms of use and ownership</a>
      · <a href="/index.html" hreflang="vi" lang="vi">Tiếng Việt</a>
    </nav>
    <p>Pace Land Investment Joint Stock Company · 35 Street 36, Quarter 2, Binh Trung Ward, Thu Duc City, Ho Chi Minh City<br>
    Hotline <a href="tel:${PHONE}">${PHONE_TEXT}</a> · <a href="mailto:contact@paceland.vn">contact@paceland.vn</a></p>
    <p class="fine">PaceLand is a real estate advisory, not a law firm. Everything on these pages is general information drawn from the sources named on each page, current at the date shown. Project specifications, prices and payment terms come from developer documents and can change without notice. Nothing here is an offer, a contract, or legal or tax advice. Before you sign anything or transfer money, read the developer's own documents and take independent legal advice.</p>
    <p class="fine">Text, 3D maps and site design are owned by PaceLand. Project names and images belong to their developers.</p>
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

/* Bam noi dung CSS/JS de gan ?v=, giong buoc 6 cua prerender.mjs.
   Truoc day trang tieng Anh goi asset tran: may chu khong gui
   Cache-Control nen trinh duyet tu doan thoi han theo Last-Modified,
   khach quay lai co the giu ban cu ca ngay va khong thay thay doi. */
const bamAsset = (rel) => {
  try {
    return createHash("md5").update(fs.readFileSync(path.join(GOC, rel))).digest("hex").slice(0, 8);
  } catch {
    return null;
  }
};
const v = (rel) => {
  const h = bamAsset(rel);
  return h ? `/${rel}?v=${h}` : `/${rel}`;
};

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
<link rel="stylesheet" href="${v("assets/css/styles.css")}">
<link rel="stylesheet" href="${v("assets/css/landing.css")}">
<link rel="stylesheet" href="${v("assets/css/en.css")}">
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
<script src="${v("assets/js/data.js")}"></script>
<script src="${v("assets/js/main.js")}"></script>
</body>
</html>
`;
}

/* ---------- mảnh dùng lại ---------- */

/* Thẻ dự án có ảnh, dùng ở trang chủ và trang danh sách.

   Trang danh sách vốn chỉ có một bảng so sánh: đọc thì tốt, nhưng
   khách mở trang lần đầu không thấy dự án trông ra sao, mà mua nhà
   ở nước khác thì nhìn vẫn là bước đầu tiên. Thẻ đặt TRÊN bảng để
   nhìn trước rồi so sau; bảng vẫn giữ nguyên vì nó mới là chỗ đọc
   kỹ được.

   Mỗi thẻ là MỘT thẻ <a> bọc cả ảnh lẫn chữ, không phải ảnh một
   link và tiêu đề một link nữa: hai link cùng đích cạnh nhau bắt
   người dùng bàn phím bấm Tab hai lần cho cùng một chỗ, và trình
   đọc màn hình đọc trùng. Ảnh để alt="" vì tiêu đề ngay bên dưới
   đã nói đúng cái tên đó rồi. */
function theDuAn(ds) {
  return `<div class="en-pcards">
      ${ds
        .filter((d) => docCo(d.anh))
        .map(
          (d) => `<a class="en-pcard" href="${d.href}">
        <span class="en-pcard__anh">${anhTag(d.anh, "")}</span>
        <span class="en-pcard__noi">
          <b>${d.ten}</b>
          <span class="en-pcard__phu">${d.phu}</span>
          <span class="en-pcard__moc">${d.moc}</span>
        </span>
      </a>`
        )
        .join("\n      ")}
    </div>`;
}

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
    <p class="priv">By sending this form you agree that PaceLand may contact you about property, as described in our <a href="/en/privacy.html" target="_blank" rel="noopener">Privacy policy</a>.</p>
  </form>
</div>`;
}

/* ---------- hai trang pháp lý: dùng chung lớp .pl-* trong styles.css với bản tiếng Việt ---------- */
const bangPl = (dau, hang, lop = "") => `<div class="pl-bang${lop}"><table>
<thead><tr>${dau.map((x) => `<th scope="col">${x}</th>`).join("")}</tr></thead>
<tbody>
${hang.map((h) => `<tr><th scope="row">${h[0]}</th>${h.slice(1).map((x, i) => `<td data-ten="${dau[i + 1]}">${x}</td>`).join("")}</tr>`).join("\n")}
</tbody>
</table></div>`;
const dsPl = (muc) => `<ul>\n${muc.map((m) => `<li>${m}</li>`).join("\n")}\n</ul>`;
const thanPl = ({ h1, dan, tom, muc, kia }) => `
<section class="en-hero en-hero--slim">
  <div class="container">
    <div>
      <h1>${h1}</h1>
      <p class="sub">${dan}</p>
      <p class="pl-ngay">In force from <time datetime="2027-01-01">1 January 2027</time>. If this page and the <a href="${kia.vi}" hreflang="vi" lang="vi">Vietnamese version</a> differ, the Vietnamese version applies.</p>
    </div>
  </div>
</section>

<section class="section section--paper pl-vung">
  <div class="container pl-khung">
    <nav class="pl-muc" aria-label="On this page">
      <p>On this page</p>
      <ol>
${muc.map((m) => `<li><a href="#${m[0]}">${m[1]}</a></li>`).join("\n")}
      </ol>
      <a class="pl-kia" href="${kia.href}">${kia.ten}</a>
    </nav>
    <article class="pl-bai">
      <div class="pl-tom">
        <h2>In short</h2>
${dsPl(tom)}
      </div>
${muc.map((m) => `<section id="${m[0]}">\n<h2>${m[1]}</h2>\n${m[2]}\n</section>`).join("\n")}
    </article>
  </div>
</section>
`;
const MAIL_PL = '<a href="mailto:contact@paceland.vn">contact@paceland.vn</a>';
const TEL_PL = `<a href="tel:${PHONE}">${PHONE_TEXT}</a>`;

/* ---------- nội dung từng trang ---------- */

const NGAY_CAP_NHAT = "21 December 2026";
const NGAY_MOI = "1 January 2027";       // trang dự án, Thao Dien, Thu Thiem: đã sửa theo số liệu mới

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
      <h2 class="section-title mt-1">Five pages, in order</h2>
    </div>
    <div class="en-cards en-cards--five">
      <a class="en-card" href="/en/foreign-ownership-vietnam.html">
        <span class="en-card__anh">${anhTag("/assets/img/media/post-10-percent.jpg", "A tower of grey apartments with a single one lit red, standing for the share of a building foreign buyers may own")}</span>
        <h3>1. What you are allowed to own</h3>
        <p>The rules straight from the 2023 Housing Law: who qualifies, the fifty-year term and its renewal, the thirty per cent cap, the exception for anyone married to a Vietnamese citizen, and what happens if you inherit beyond the cap.</p>
        <span class="more">Read the rules</span>
      </a>
      <a class="en-card" href="/en/thao-dien.html">
        <span class="en-card__anh">${anhTag("/assets/img/media/the-berkley.jpg", "A completed apartment tower in Thao Dien with a Metro Line 1 train passing in front of it")}</span>
        <h3>2. Where people like you live</h3>
        <p>Thao Dien is where most foreign buyers are taken first. The ward of that name was abolished in July 2025, four of its streets are the subject of an active anti-flood project, and prices inside it vary by more than two to one.</p>
        <span class="more">Read the area guide</span>
      </a>
      <a class="en-card" href="/en/thu-thiem.html">
        <span class="en-card__anh">${anhTag("/assets/img/media/gioi-thieu-visual.jpg", "Aerial view of Thu Thiem at dawn: a handful of towers among large empty plots, with the District 1 skyline across the river")}</span>
        <h3>3. The one everybody asks about</h3>
        <p>Thu Thiem was approved in 1996 and is still largely empty. Eight of its plots went back to auction this year because the last winners walked away, and there is very little in it you can actually buy.</p>
        <span class="more">Read the area guide</span>
      </a>
      <a class="en-card" href="/en/projects.html">
        <span class="en-card__anh">${anhTag("/assets/img/media/eaton-park-2.jpg", "Aerial render of six apartment towers above a lake at dusk with the city skyline behind")}</span>
        <h3>4. Which projects are open to you</h3>
        <p>The developments we track in Ho Chi Minh City, with what is confirmed and what is still unpublished marked separately, so you can tell a fact from a sales line.</p>
        <span class="more">See the projects</span>
      </a>
      <a class="en-card" href="/en/masteri-ct2.html">
        <span class="en-card__anh">${anhTag("/assets/img/media/the-global-city-1.jpg", "Render of The Global City township: apartment towers and low-rise blocks beside a lake with fountains")}</span>
        <h3>5. What the payments really look like</h3>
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
    <div class="mt-3">
      ${khungAnh(
        "/assets/img/media/post-co-van-tai-san.jpg",
        "On the left, hundreds of near-identical property listings fading into the distance; on the right, a single PaceLand investment report",
        "The difference we are trying to be worth: not another wall of listings, but the handful that fit what you actually asked for, with the figures checked."
      )}
    </div>
    <div class="en-prose mt-3">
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
      ${khungAnh(
        "/assets/img/media/post-10-percent.jpg",
        "A grey apartment tower of many identical flats with a single one lit in red, standing for the limited share of any building that foreign buyers may own at one time",
        "The second of those limits, as a picture. Every apartment building in Vietnam has a ceiling on how many of its flats may be in foreign hands at once; when it is reached the answer is no, however much you want that particular flat."
      )}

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
      ${khungAnh(
        "/assets/img/du-an/the-berkley-mat-bang.webp",
        "A developer floor plan published in English, showing five apartments on a typical floor, each labelled with its unit type, floor area and useable area",
        "What a good answer to the second question looks like. This floor plan, from The Berkley, gives <b>FA</b> (floor area, measured to the centre of the wall) and <b>UA</b> (useable area) separately for every apartment. Most price-per-square-metre figures you are quoted use the larger of the two, so ask which one your contract uses.",
        { doc: true }
      )}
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
      <span class="eyebrow">Updated ${NGAY_MOI}</span>
      <h1>Ranked by how much of it already exists</h1>
      <p class="sub">Most comparisons of this kind are sorted by price. For someone buying from another country, the more useful order is how much of the building is finished, because that decides how long your money sits with a developer before you hold anything.</p>
    </div>
  </div>
</section>

<section class="section section--tight section--paper">
  <div class="container">
    ${theDuAn([
      {
        href: "/en/the-berkley.html",
        anh: "/assets/img/media/the-berkley.jpg",
        ten: "The Berkley",
        phu: "Thao Dien &middot; SonKim Land &middot; 85 apartments",
        moc: "Finished &mdash; you can walk in"
      },
      {
        href: "/en/vinhomes-grand-park.html",
        anh: "/assets/img/media/vinhomes-grand-park-1.jpg",
        ten: "Vinhomes Grand Park",
        phu: "Long Binh &middot; Vinhomes &middot; 271 hectares",
        moc: "Largely delivered"
      },
      {
        href: "/en/eaton-park.html",
        anh: "/assets/img/media/eaton-park-2.jpg",
        ten: "Eaton Park",
        phu: "Mai Chi Tho &middot; Gamuda Land &middot; 1,980 apartments",
        moc: "Handover started"
      },
      {
        href: "/en/masteri-ct2.html",
        anh: "/assets/img/media/the-global-city-1.jpg",
        ten: "Masteri CT2",
        phu: "The Global City &middot; Masterise Homes",
        moc: "Just launched"
      },
      {
        href: "/en/gladia-heights.html",
        anh: "/assets/img/media/gladia-heights-2.jpg",
        ten: "Gladia Heights",
        phu: "Vo Chi Cong &middot; Khang Dien &times; Keppel &middot; 616 apartments",
        moc: "Under construction"
      },
      {
        href: "/en/the-prive.html",
        anh: "/assets/img/media/the-prive-2.jpg",
        ten: "The Priv&eacute;",
        phu: "Nam Rach Chiec &middot; Bluemarq &middot; 3,175 apartments",
        moc: "Advanced, date open"
      }
    ])}
  </div>
</section>

<section class="section section--tight section--ivory">
  <div class="container">
    <div class="en-prose">
      <h2>The same six, with the figures</h2>
      <p>The cards above are there so you can see what each one looks like. This table is the one to read: it sets the entry price against how much of the building actually exists, which is the comparison that matters when you are buying from abroad.</p>
    </div>
    <div class="post-table-wrap mt-3">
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
            <td><b><a href="/en/the-prive.html">The Privé</a></b><br><small>Nam Rach Chiec &middot; Bluemarq Group</small></td>
            <td>&asymp; VND 133m per m&sup2;<br><small>ex-VAT, Jul 2026</small></td>
            <td><b>Phase 1 topped out Nov 2026</b><br><small>first handovers expected from Q3 2027</small></td>
            <td>Construction is verifiable, but no handover date has been published for each tower. Settle yours in the contract before paying.</td>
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
      <h2>Three of these are in the same neighbourhood</h2>
      <p>The Berkley, Eaton Park and The Privé all sit in or beside <a href="/en/thao-dien.html">Thao Dien</a>, the riverside area where most of the city's foreign community lives and where the international schools and two Metro Line 1 stations are. If that is where you are being steered, read the area page first. It covers the ward renaming that took effect in July 2025, the streets that still flood and the work underway to fix them, and why the price per square metre inside that one neighbourhood varies by more than two to one.</p>
      <h2>None of them is in Thu Thiem</h2>
      <p>Worth saying plainly, because Thu Thiem is the name most foreign buyers arrive with. Two of these projects are marketed partly on how quickly you can reach it, and that is fair, but not one of them is inside it. The reason is not that we are hiding the good stuff: there is almost nothing finished in Thu Thiem to sell, eight of its plots went back to auction in 2026 because the previous winners abandoned their deposits, and the only delivered private apartments there now change hands as private resale. <a href="/en/thu-thiem.html">The Thu Thiem page</a> sets out what is actually there, what is law and what is still a drawing.</p>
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
    <div class="mt-3">
      ${khungAnh(
        "/assets/img/media/the-global-city-1.jpg",
        "Render of The Global City township, where Masteri CT2 is being built: apartment towers and low-rise blocks beside a lake with fountains",
        "Masteri CT2 sits inside <a href=\"/en/the-global-city.html\">The Global City</a>, shown here. No render of CT2 itself has been released yet, which is of a piece with how little else about it has been published."
      )}
    </div>
    <div class="post-table-wrap mt-3">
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

<section class="section section--tight section--paper">
  <div class="container">
    <div class="en-prose">
      <span class="eyebrow">What it looks like</span>
      <h2>A township, not a tower</h2>
      <p>Renders from the developer. The scale is what to take from them: this is 117.4 hectares of streets, canal and park being built out over years, and the subzone you buy in decides almost everything else about your purchase.</p>
    </div>
    <div class="mt-3">
      ${thuVienAnh([
        {
          src: "/assets/img/media/the-global-city-1.jpg",
          alt: "Render of The Global City: apartment towers and low-rise blocks along a lake with fountains, the Landmark 81 tower on the horizon",
          cap: "The township as planned, looking along the water feature. Landmark 81, in District 1, is the needle on the right horizon &mdash; useful for judging the distance."
        },
        {
          src: "/assets/img/du-an/the-global-city-tien-do.webp",
          alt: "Render of an apartment tower at The Global City above a lit retail podium, with the fountain lake alongside",
          cap: "An apartment tower over the retail podium. The 123,000 m&sup2; of planned retail sits at this level, below the flats."
        },
        {
          src: "/assets/img/media/the-global-city-2.jpg",
          alt: "Render of SOLA townhouses at The Global City: four-storey homes with deep balconies and mature planting",
          cap: "The SOLA low-rise subzone. Landed homes like these fall under a far tighter foreign cap than apartments &mdash; 250 houses in an area of ward-sized population."
        }
      ])}
    </div>
    <div class="mt-3">
      ${khungAnh(
        "/assets/img/du-an/the-global-city-mat-bang.webp",
        "Aerial masterplan render of the whole Global City township showing apartment clusters, rows of shophouses, the canal and the river around it",
        "The whole 117.4 hectare masterplan from the air. The long rows left of centre are the SOHO shophouses &mdash; the only subzone handed over with certificates so far.",
        { doc: true }
      )}
    </div>
  </div>
</section>

<section class="section section--ink">
  <div class="container">
    <div class="lp-loc">
      <div>
        <span class="eyebrow">Location &amp; connections</span>
        <h2 class="en-dark-h2">Where the township sits</h2>
        <div class="lp-loc-list">
          <div class="it"><div><b>Do Xuan Hop and Lien Phuong</b><span>The township fronts both. Lien Phuong is the street Masteri CT2 faces.</span></div></div>
          <div class="it"><div><b>Metro Line 1</b><span>Runs along Xa Lo Ha Noi to the north of the site, carrying passengers since December 2024.</span></div></div>
          <div class="it"><div><b>International schools</b><span>The developer&rsquo;s map marks ISHCMC, the Australian International School and TAS in the surrounding area.</span></div></div>
          <div class="it"><div><b>Two airports</b><span>Tan Son Nhat to the west, and the Long Thanh international airport under construction to the east.</span></div></div>
        </div>
      </div>
      <div class="media">${anhTag("/assets/img/du-an/the-global-city-vi-tri.webp", "Developer road map showing The Global City between District 1, Thao Dien, Tan Son Nhat airport and the future Long Thanh airport, with schools and hospitals marked")}</div>
    </div>
    <p class="lp-note mt-3">Developer location map, labelled in Vietnamese. <i>S&acirc;n Bay Qu&ocirc;c T&ecirc;</i> is an international airport, <i>Tr&#432;&#7901;ng Qu&#7889;c T&#7871;</i> an international school, <i>B&#7879;nh Vi&#7879;n</i> a hospital and <i>C&acirc;u</i> a bridge. The green dots along the northern road are Metro Line 1 stations.</p>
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
        <li><a href="/en/thao-dien.html">Thao Dien: the ward renaming, the flooding, and the price spread</a></li>
        <li><a href="/en/thu-thiem.html">Thu Thiem: why there is almost nothing there a foreigner can buy</a></li>
        <li><a href="/en/masteri-ct2.html">Masteri CT2: the three payment options worked out in full</a></li>
        <li><a href="/en/projects.html">Projects we track, with the unpublished parts marked</a></li>
      </ul>
    </div>
  </div>
</section>
`
  },

  /* ====================== 7. KHU THAO DIEN ====================== */
  /* Trang hướng dẫn khu vực, cùng loại với mục 2. Khách nước ngoài
     không tìm theo tên dự án mà tìm theo tên khu ("where do expats
     live in Ho Chi Minh City"), nên đây là cửa vào cho 5 trang dự án.
     Không ghép hreflang với bài /bai-viet/thao-dien-an-phu-... vì hai
     trang không phải bản dịch của nhau; chỉ dẫn link trong nội dung. */
  {
    slug: "thao-dien.html",
    title: "Thao Dien, Ho Chi Minh City: An Honest Guide for Foreign Buyers | PaceLand",
    description:
      "Thao Dien is where much of Ho Chi Minh City's foreign community has settled. The ward of that name was dissolved in July 2025, several of its streets still flood, and prices inside it vary by more than two to one. The published facts, and what a listing leaves out.",
    keywords:
      "Thao Dien, Thao Dien apartments, where do expats live in Ho Chi Minh City, Thao Dien Ho Chi Minh City, An Khanh ward, District 2 Saigon, Thao Dien international schools, Thao Dien flooding",
    image: "/assets/img/media/the-berkley.jpg",
    ogType: "article",
    body: `
<section class="en-hero en-hero--slim">
  <div class="container">
    <div>
      <span class="eyebrow">Updated ${NGAY_MOI}</span>
      <h1>Thao Dien: what you are actually buying into</h1>
      <p class="sub">Almost every foreign buyer in this city is shown Thao Dien within the first week. Very few are told that the ward of that name was abolished in 2025, that four of its streets are the subject of an active anti-flood project, or that prices inside this one neighbourhood vary by more than two to one. All three are on the public record.</p>
      <div class="lp-chips">
        <span class="chip"><b>An Khanh</b> ward since 1 Jul 2025</span>
        <span class="chip"><b>2</b> Metro Line 1 stations</span>
        <span class="chip"><b>85&ndash;250</b>m VND per m&sup2;</span>
      </div>
    </div>
  </div>
</section>

<section class="section section--ink">
  <div class="container">
    <div class="en-prose en-prose--dark">
      <span class="eyebrow">Start here</span>
      <h2>The ward called Thao Dien no longer exists</h2>
      <p>On 1 July 2025, Resolution 1685/NQ-UBTVQH15 of the National Assembly Standing Committee took effect and redrew Ho Chi Minh City's wards. Thao Dien ward was merged, together with Thu Thiem, An Loi Dong, An Khanh and part of An Phu, into a single new ward named <b>An Khanh</b>.</p>
      <p>This matters to you on paper rather than on the ground. Your sale and purchase agreement, your ownership certificate, your residence registration and your utility accounts will all say An Khanh ward. That is correct. It is not an error, and it does not mean you are looking at a different property.</p>
      <p>Two things follow that are worth acting on. First, a listing that still describes a property as "Thao Dien ward, District 2" is quoting an address that is out of date twice over: District 2 was absorbed into Thu Duc City in 2021, and Thu Duc City's wards were redrawn in 2025. It tells you something about how recently that listing was checked. Second, contracts get drafted from old templates. Before you sign, read the ward name on the document and ask whether it matches the current one.</p>
      <p>Thao Dien itself survives as what it always was in practice: the name of a neighbourhood, a street, and a Metro station. Nobody is going to stop calling it that.</p>
    </div>
  </div>
</section>

<section class="section section--tight section--ivory">
  <div class="container">
    <div class="en-prose">
      <h2>The facts, as published</h2>
    </div>
    <div class="post-table-wrap mt-2">
      <table class="post-table">
        <caption class="sr-only">Published facts about the Thao Dien neighbourhood, Ho Chi Minh City</caption>
        <tbody>
          <tr><th scope="row">Where it is</th><td>On the Saigon River, across the water from the city centre. Administratively part of An Khanh ward, Ho Chi Minh City. Formerly Thao Dien ward of District 2, then of Thu Duc City.</td></tr>
          <tr><th scope="row">Metro</th><td>Two stations on Line 1 (Ben Thanh &ndash; Suoi Tien) serve the area: <b>Thao Dien</b>, the sixth stop from Ben Thanh, and <b>An Phu</b>, the seventh. Both are elevated. The line has run commercially since 22 December 2024.</td></tr>
          <tr><th scope="row">International schools</th><td>Three groups operate campuses in or immediately beside the neighbourhood: <b>BIS HCMC</b> (Nord Anglia Education), on Thao Dien and Nguyen Van Huong streets; <b>ISHCMC</b> (Cognita), secondary on Xuan Thuy and primary on Vo Truong Toan in An Phu; and <b>EIS</b> (Inspired Education Group), on Le Van Mien. Campuses have moved before. Confirm the current address and admissions directly with the school.</td></tr>
          <tr><th scope="row">Apartment prices</th><td>Reference band for Thao Dien and An Phu together: <b>VND 85&ndash;140m per m&sup2;</b> (2026). The Berkley, which is inside Thao Dien, is quoted at around <b>VND 250m per m&sup2;</b> (September 2026).</td></tr>
          <tr><th scope="row">Gross rental yield</th><td>Commonly <b>3&ndash;5% a year</b> on apartment value across this market, with this area typically at the upper end of that range because the tenant pool is deep.</td></tr>
          <tr><th scope="row">The known problem</th><td>Local flooding on several internal streets, at high tide as well as after heavy rain. Covered in full below.</td></tr>
        </tbody>
      </table>
    </div>
    <div class="en-prose mt-3">
      <h2>Nobody publishes a headcount</h2>
      <p>Ho Chi Minh City does not break its foreign-resident statistics down by neighbourhood. So when a listing tells you that some precise number of expatriates live in Thao Dien, that figure was invented. We are not going to give you one either.</p>
      <p>What can be verified is the infrastructure a foreign community builds around itself once it is large enough, and here that is substantial: three international school groups, international-standard clinics, a dense riverside restaurant and grocery trade, and a rental market that prices and advertises in English. The Vietnamese side of this site makes the investment case for that in more depth, if you read Vietnamese: <a href="/bai-viet/thao-dien-an-phu-khu-lifestyle-giu-gia.html" hreflang="vi" lang="vi">Thao Dien &ndash; An Phu: why the lifestyle district holds its price best</a>.</p>
      <p>The honest version of the argument is this. A community of that size is slow to assemble and slow to leave, which is why the rental demand here has been more stable than in newer districts through soft patches in the sales market. It is also the single assumption your yield rests on. If you are buying principally to rent to foreign tenants, you are making a bet that this neighbourhood stays the default answer to the question of where to live. It has been the default for roughly two decades. That is evidence, not a guarantee.</p>
    </div>
  </div>
</section>

<section class="section section--paper">
  <div class="container">
    <div class="en-prose">
      <span class="eyebrow">The part agents skip</span>
      <h2>Yes, it floods. Here is where, and what is being done</h2>
      <p>Parts of Thao Dien sit on low ground beside a tidal river, with drainage laid out for a much smaller neighbourhood than the one that grew on top of it. The streets named repeatedly in Vietnamese press coverage are <b>Quoc Huong</b>, <b>Nguyen Van Huong</b>, <b>Thao Dien</b> and <b>Xuan Thuy</b>. Nguyen Van Huong appears on published lists of city streets that go under water at high tide alone, without any rain at all.</p>
      <p>There is an active fix. A drainage upgrade covering exactly those four streets is among the city's notable anti-flood works for 2026, with completion targeted for December 2026. On Nguyen Van Huong the roadway and pavements are being raised to a minimum elevation of 1.9 metres.</p>
      <p>A target is not a completion. We are writing this in December 2026 and we are not going to tell you the work is finished, because we have not seen it signed off. Ask, street by street, whether it has been.</p>
      <h2>What to ask, if you are looking here</h2>
      <ul>
        <li><b>Which street, not which neighbourhood.</b> Two towers a few hundred metres apart can have completely different experiences of a wet October. The name Thao Dien tells you nothing about this.</li>
        <li><b>What is the ground-floor level, and where are the basement pumps.</b> A well-built tower can stay dry while the road to it does not. You will still be driving on that road every day.</li>
        <li><b>Ask a resident, not the sales desk.</b> People who have lived through two rainy seasons in a building will tell you plainly. Management will show you a drainage drawing.</li>
        <li><b>Go in the rain.</b> If you are in the country between roughly May and November, view the apartment on a day when it is actually raining. Nothing else substitutes for it.</li>
      </ul>
      <p>None of this is a reason to avoid the area. It is a reason to choose the street carefully, and to hold the price down when the street is one of the bad ones.</p>
    </div>
  </div>
</section>

<section class="section section--tight section--ivory">
  <div class="container">
    <div class="en-prose">
      <h2>What you can actually buy here</h2>
      <p>Buildable land in Thao Dien proper has very nearly run out, which is why new supply is scarce and expensive, and why most of what gets marketed as "Thao Dien" is in fact in An Phu next door. That is not dishonest, the two run together and share the schools and the Metro stations, but you should know which one you are being shown.</p>
      ${khungAnh(
        "/assets/img/media/the-berkley.jpg",
        "A completed white apartment tower in Thao Dien at dusk, hemmed in by older and taller towers, with a Metro Line 1 train crossing the elevated viaduct in front of it",
        "Thao Dien in one photograph: a new building squeezed in between older ones, with Metro Line 1 running past the door. Land here ran out years ago, which is why new towers are small, why they cost what they do, and why the price per square metre changes so much from street to street."
      )}

      <ul>
        <li><b><a href="/en/the-berkley.html">The Berkley</a></b> is in Thao Dien itself, on Vo Nguyen Giap, a few minutes' walk from An Phu station. Twenty-one floors and only <b>85 apartments</b>, already built, launched March 2026. The one in this area you can walk into before you buy. It is also the tightest foreign quota in the city at 25 units.</li>
        <li><b><a href="/en/eaton-park.html">Eaton Park</a></b> is on Mai Chi Tho in An Phu: six towers, 1,980 apartments by Gamuda Land, all topped out in August 2026, handover expected from the third quarter of 2027. Built for the landlord case, in the corridor where that case is strongest.</li>
        <li><b><a href="/en/the-prive.html">The Privé</a></b> is further out at Nam Rach Chiec in An Phu, 3,175 apartments across twelve towers, at a materially lower price per square metre. Phase 1 topped out in November 2026 and the first apartments are expected from the third quarter of 2027, but no date has been published for each tower, which is the open question on that one.</li>
      </ul>
      <h2>The spread inside one neighbourhood</h2>
      <p>The reference band for Thao Dien and An Phu together is VND 85&ndash;140m per square metre. The Berkley, inside Thao Dien, is quoted at around VND 250m. So the top of this one small area is roughly double the bottom of it, and the newest luxury tower sits above both.</p>
      <p>The conclusion to draw is that the name on the envelope does not set the price. The building does: how many units it has, whether it is finished, who built it, which street it is on, and how it drains. Paying a Thao Dien premium for a building that happens to be nearby is the most common way to overpay in this market, and it is easy to do from abroad, because from abroad every one of these looks like the same dot on the same map.</p>
      <p>The other name you will be handed in your first week is Thu Thiem, across the river. It is a completely different proposition, and the comparison people draw between the two is usually drawn wrong, because almost nothing in Thu Thiem is finished: <a href="/en/thu-thiem.html">what is actually built there, and what is still a drawing</a>.</p>
    </div>
  </div>
</section>

<section class="section section--paper">
  <div class="container">
    <div class="en-prose">
      <h2>The thirty per cent cap, applied here</h2>
      <p>Foreign buyers may own no more than <b>30% of the apartments in one apartment building</b>. The cap is per building, not per project and not per neighbourhood, and the ceilings are not pooled across several buildings. Our <a href="/en/foreign-ownership-vietnam.html">guide to foreign ownership in Vietnam</a> sets out the statute, the fifty-year term, and what happens when you resell.</p>
      <p>In a neighbourhood this popular with foreign buyers, that quota binds more often than price does. A single building such as The Berkley has a hard arithmetic ceiling of 25 units, and once those are gone they are gone regardless of what you are willing to pay. In a multi-tower project such as Eaton Park the 30% runs tower by tower, so one tower can be closed to foreign buyers while the tower beside it, at the same price, is open.</p>
      <p>This is the first question to ask about any building here, before the price sheet and before the layouts: <b>how much of the foreign quota in this specific tower is left?</b> Ask for it in writing.</p>
    </div>
    <div class="mt-3" style="max-width:640px;margin-inline:auto">
      ${formLead("en-thao-dien", "Ask about a building in Thao Dien", "Tell us which building you are looking at. We come back with the remaining foreign quota in that specific tower, the current price sheet, and what we know about how that street handles rain.")}
    </div>
  </div>
</section>
`,
    schema: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "PaceLand English", item: SITE_URL + "/en/index.html" },
          { "@type": "ListItem", position: 2, name: "Thao Dien", item: SITE_URL + "/en/thao-dien.html" }
        ]
      },
      {
        "@context": "https://schema.org",
        "@type": "Place",
        name: "Thao Dien",
        alternateName: "Thảo Điền",
        description:
          "A riverside neighbourhood of Ho Chi Minh City, part of An Khanh ward since 1 July 2025, where much of the city's foreign community has settled. Served by the Thao Dien and An Phu stations of Metro Line 1.",
        url: SITE_URL + "/en/thao-dien.html",
        containedInPlace: {
          "@type": "City",
          name: "Ho Chi Minh City",
          address: { "@type": "PostalAddress", addressLocality: "An Khanh Ward", addressRegion: "Ho Chi Minh City", addressCountry: "VN" }
        }
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Is Thao Dien still a ward of Ho Chi Minh City?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No. Resolution 1685/NQ-UBTVQH15 took effect on 1 July 2025 and merged Thao Dien ward, together with Thu Thiem, An Loi Dong, An Khanh and part of An Phu, into a single new ward named An Khanh. Thao Dien remains in use as a neighbourhood name, a street name and the name of a Metro Line 1 station, but contracts, ownership certificates and residence paperwork now show An Khanh ward."
            }
          },
          {
            "@type": "Question",
            name: "Can a foreigner buy an apartment in Thao Dien?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes, within the statutory cap. Foreign buyers may own no more than 30% of the apartments in any one apartment building, and the limit applies per building rather than per project or per neighbourhood. In a single building such as The Berkley, with 85 apartments, that is a hard ceiling of 25 units. In a multi-tower project the 30% is counted tower by tower, so one tower can be closed to foreign buyers while another at the same price is open. Ask for the remaining quota in the specific tower, in writing."
            }
          },
          {
            "@type": "Question",
            name: "Does Thao Dien flood?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Parts of it do. Quoc Huong, Nguyen Van Huong, Thao Dien and Xuan Thuy streets are named repeatedly in Vietnamese press coverage of local flooding, and Nguyen Van Huong appears on published lists of streets that flood at high tide without rain. A drainage upgrade covering those four streets is among Ho Chi Minh City's notable anti-flood works for 2026, with completion targeted for December 2026; on Nguyen Van Huong the road and pavements are being raised to a minimum elevation of 1.9 metres. Flooding varies street by street, so ask about the specific street rather than the neighbourhood."
            }
          },
          {
            "@type": "Question",
            name: "Which international schools are in Thao Dien?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Three groups operate campuses in or immediately beside the neighbourhood: BIS HCMC, part of Nord Anglia Education, on Thao Dien and Nguyen Van Huong streets; ISHCMC, part of Cognita, with its secondary campus on Xuan Thuy and its primary campus on Vo Truong Toan in An Phu; and the European International School, part of Inspired Education Group, on Le Van Mien. Campuses have relocated in the past, so confirm the current address and admissions directly with the school."
            }
          },
          {
            "@type": "Question",
            name: "How do you get from Thao Dien to the centre of Ho Chi Minh City?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Two stations on Metro Line 1, Ben Thanh to Suoi Tien, serve the area: Thao Dien, the sixth stop from Ben Thanh, and An Phu, the seventh. Both are elevated stations and the line has operated commercially since 22 December 2024. By road the neighbourhood connects to the centre across the Saigon River."
            }
          },
          {
            "@type": "Question",
            name: "What do apartments cost in Thao Dien?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "The 2026 reference band for Thao Dien and An Phu together is VND 85 to 140 million per square metre. The Berkley, a 21-floor building of 85 apartments inside Thao Dien itself, was quoted at around VND 250 million per square metre in September 2026. The spread inside this one neighbourhood is therefore more than two to one, which means the area name does not set the price. The individual building does."
            }
          }
        ]
      }
    ]
  },

  /* ====================== 8. KHU THU THIEM ====================== */
  /* Cùng loại trang khu với mục 7. Khác Thảo Điền ở chỗ: KHÔNG có
     trang dự án tiếng Anh nào nằm trong Thủ Thiêm (Metropole là giao
     dịch kín, Metronas chưa mở bán), nên trang này không dẫn
     khách tới một căn hộ Thủ Thiêm — nó nói thẳng rằng gần như không
     mua mới được, rồi dẫn sang Thảo Điền / An Phú.
     vi: null vì bài /bai-viet/thu-thiem-2026-nguon-cung.html là bài
     bình luận thị trường, không phải bản dịch của trang khu này. */
  {
    slug: "thu-thiem.html",
    title: "Thu Thiem, Ho Chi Minh City: An Honest Guide for Foreign Buyers | PaceLand",
    description:
      "Thu Thiem is 657 hectares facing the old centre across the river, approved in 1996 and still largely empty. Eight of its plots go back to auction in 2026 because the last winners walked away. What a foreign buyer can and cannot actually purchase there.",
    keywords:
      "Thu Thiem, Thu Thiem apartments, Thu Thiem new urban area, buy apartment Thu Thiem foreigner, Thu Thiem financial centre, An Khanh ward, Thu Thiem land auction, Ho Chi Minh City new CBD",
    image: "/assets/img/media/metropole-1.jpg",
    ogType: "article",
    body: `
<section class="en-hero en-hero--slim">
  <div class="container">
    <div>
      <span class="eyebrow">Updated ${NGAY_MOI}</span>
      <h1>Thu Thiem: thirty years on, and still mostly empty land</h1>
      <p class="sub">Every pitch for this city arrives at Thu Thiem eventually: 657 hectares in a bend of the river, directly opposite the old centre, now part of the site of Vietnam's international financial centre. All of that is real and on the statute book. What tends to be left out is that the project was approved in 1996, that much of the peninsula is still vacant, that eight of its plots went back to auction this year because the previous winners walked away from their deposits, and that there is very little here a foreign buyer can actually purchase today.</p>
      <div class="lp-chips">
        <span class="chip"><b>657</b> ha, approved in 1996</span>
        <span class="chip"><b>0</b> Metro stations open today</span>
        <span class="chip"><b>8</b> plots re-auctioned in 2026</span>
      </div>
    </div>
  </div>
</section>

<section class="section section--ink">
  <div class="container">
    <div class="en-prose en-prose--dark">
      <span class="eyebrow">Start here</span>
      <h2>There is very little you can buy new in Thu Thiem</h2>
      <p>This is the first thing a foreign buyer should be told about Thu Thiem, and it is usually the last. The new-build market here is very small, for the simple reason that there is almost nothing finished to sell.</p>
      <p>What exists: three delivered subdivisions of <b>The Metropole Thu Thiem</b>, handed over and now trading only as resale, with a fourth phase, The OpusK, scheduled for the second quarter of 2027. Two projects in the Sala area, <a href="/du-an/sarene.html" hreflang="vi" lang="vi">Sarene</a> and <a href="/du-an/savila.html" hreflang="vi" lang="vi">Savila</a>, went on sale in September 2026 and are still under construction, with handover planned for late 2027. Beyond that there is <a href="/du-an/the-megapolis-thu-thiem.html" hreflang="vi" lang="vi">Metronas Thu Thiem</a>, beside the future Thu Thiem station, which announced its name and its first two towers on 14 December 2026 but has published no launch date and no prices. And beyond that there is land.</p>
      <p>That land has not been sold yet. <b>Eight plots in Thu Thiem, totalling more than 13.8 hectares, sit on Ho Chi Minh City's 2026 land-auction list</b>, and they are on it because earlier winning bidders either failed to complete their payment obligations or abandoned their deposits outright. A plot still being auctioned in 2026 is not an apartment anyone moves into before the 2030s.</p>
      <p>So when you are offered "an apartment in Thu Thiem", it is almost always one of three things: a resale unit in a delivered Metropole phase, a unit in a project that is <i>near</i> Thu Thiem rather than in it, or a unit in something that is still under construction or has not launched. Each of those can be a sensible purchase. They are three completely different transactions, with different risks, different paperwork and different prices, and the word Thu Thiem does not tell you which one you are being shown.</p>
      <p>We would rather put that at the top of the page than halfway through a sales call.</p>
    </div>
  </div>
</section>

<section class="section section--tight section--ivory">
  <div class="container">
    <div class="en-prose">
      <h2>The facts, as published</h2>
    </div>
    <div class="post-table-wrap mt-2">
      <table class="post-table">
        <caption class="sr-only">Published facts about the Thu Thiem New Urban Area, Ho Chi Minh City</caption>
        <tbody>
          <tr><th scope="row">Where it is</th><td>A peninsula of about <b>657 hectares</b> inside a bend of the Saigon River, directly across the water from the old city centre. Administratively part of An Khanh ward, Ho Chi Minh City; formerly Thu Thiem ward of District 2, then of Thu Duc City.</td></tr>
          <tr><th scope="row">Approved</th><td><b>4 June 1996</b>, under Prime Minister Vo Van Kiet. Assembling the land took more than a decade and relocated close to <b>15,000 households</b>; clearance now stands above 99%. The city's stated public target is completion before 2030.</td></tr>
          <tr><th scope="row">Administration</th><td>Thu Thiem ward was dissolved on 1 July 2025 under Resolution 1685/NQ-UBTVQH15 and merged, together with Thao Dien, An Loi Dong, An Khanh and part of An Phu, into a single new ward named <b>An Khanh</b>. Your contract and your ownership certificate will say An Khanh.</td></tr>
          <tr><th scope="row">Metro</th><td><b>None open on the peninsula yet.</b> Line 1 runs underground from Ben Thanh to Ba Son, then crosses the river north of Thu Thiem and continues up the Hanoi Highway. The nearest station, <b>Ba Son</b>, is on the District 1 side, reached across the Ba Son Bridge. Metro Line 2 is coming: its underground section of about 6.8 km from Ben Thanh to Thu Thiem broke ground on 29 April 2026 and is planned to open from the third quarter of 2030, with stations on the peninsula.</td></tr>
          <tr><th scope="row">Road links</th><td><b>Ba Son Bridge</b>, called Thu Thiem 2 until it was renamed in June 2023, opened on 28 April 2022: six lanes, an 885.7 m cable-stayed span, a reported VND 3,080 to 3,100 billion. The <b>Saigon River tunnel</b> has carried Mai Chi Tho Boulevard beneath the river since 2011. Thu Thiem Bridge 1 connects to Binh Thanh.</td></tr>
          <tr><th scope="row">Thu Thiem Bridge 4</th><td>The city People's Council approved the investment policy in <b>early February 2026</b>: about VND 5,063 billion, roughly 2.16 km of which 1.635 km is bridge, construction targeted to start in the third quarter of 2026 and finish in the fourth quarter of 2028. We have found no published confirmation that it has started.</td></tr>
          <tr><th scope="row">Financial centre</th><td><b>Resolution 222/2025/QH15</b>, dated 27 June 2025 and in force from 1 September 2025, established Vietnam's International Financial Centre across Ho Chi Minh City and Da Nang. The Ho Chi Minh City footprint of roughly 898 hectares spans parts of Ben Thanh and Sai Gon wards as well as Thu Thiem, so Thu Thiem is one component of it, not the whole of it. A <b>9.2-hectare core</b> inside Thu Thiem is planned in the first phase to house the regulators, supervisors and specialist tribunals.</td></tr>
          <tr><th scope="row">Apartment prices</th><td>PaceLand's reference band for Thu Thiem apartments is <b>VND 120 to 220m per m&sup2;</b> (2026). Resale at The Metropole Thu Thiem was referenced at <b>VND 330 to 500m per m&sup2;</b> in May 2026, well above that band.</td></tr>
          <tr><th scope="row">The known problem</th><td>The project's own history. Thirty years, close to 15,000 households relocated, 63 serving and former officials sanctioned, and 3,790 resettlement apartments that stood empty for eleven years. Covered in full below.</td></tr>
        </tbody>
      </table>
    </div>
    <div class="en-prose mt-3">
      <h2>What thirty years produced</h2>
      <p>The case for Thu Thiem is a case about location, and the location is genuinely exceptional: a large, contiguous, planned site immediately opposite a crowded old centre that cannot expand. Hard planning boundaries mean the residential land here is finite, and finite supply facing a growing city is the most durable argument in property. That argument is sound, and the Vietnamese side of this site makes it at length if you read Vietnamese: <a href="/bai-viet/thu-thiem-2026-nguon-cung.html" hreflang="vi" lang="vi">Thu Thiem 2026: the supply race between the big names</a>.</p>
      <p>What the argument does not tell you is how long it takes. The master plan was approved when Bill Clinton was in his first term. The first residents of the delivered towers moved in less than a decade ago. Large parts of the peninsula are, today, grass and hoarding. Anyone who bought here on a five-year view at any point in the past three decades has been wrong about the timing, and in several cases spectacularly so.</p>
      <p>That is not an argument against buying. It is an argument for buying only what is built, or for accepting honestly that you are making a ten- to twenty-year commitment in a market where the published completion target has moved repeatedly. If your horizon is shorter than that, the relevant question is not whether Thu Thiem will work. It probably will. The question is whether it will work inside the time you have.</p>
      ${khungAnh(
        "/assets/img/media/gioi-thieu-visual.jpg",
        "Aerial photograph of Thu Thiem at dawn: a cluster of towers beside large areas of bare ground, the Ba Son cable-stayed bridge, and the District 1 skyline across the Saigon river in mist",
        "Thu Thiem from the air, and the clearest answer to the question this page asks. The towers in the middle are the built part; most of what surrounds them is still bare ground, three decades after the plan was approved. The skyline across the river is District 1, a few hundred metres away."
      )}

    </div>
  </div>
</section>

<section class="section section--paper">
  <div class="container">
    <div class="en-prose">
      <span class="eyebrow">The part agents skip</span>
      <h2>The most famous price in Vietnamese property was never actually paid</h2>
      <p>On <b>10 December 2021</b> the city auctioned four plots in Thu Thiem's functional zone 3. After seventy rounds of bidding, plot 3-12, about 10,060 m&sup2;, went for <b>VND 24,500 billion</b>, roughly <b>VND 2.44 billion per square metre</b> and some 8.3 times the opening price. At the exchange rate of the time that is on the order of a hundred thousand US dollars per square metre of bare land. The figure went around the world.</p>
      <p>On 10 January 2022 the winning bidder wrote to the city asking to terminate the contract. The deposit forfeited was close to <b>VND 600 billion</b>. The winner of plot 3-9, which had gone for more than VND 5,000 billion, asked to withdraw as well. Neither plot was ever transferred, and because the withdrawals came after the auctions closed, the plots went back for re-auction rather than to the runners-up.</p>
      <p>This is why Thu Thiem land values should be read with more care than any other number in this market. Several of the benchmark prices that get quoted in investment arguments were bids that nobody completed. In 2026 the city put a vacant plot of 6,446 m&sup2; back on the block at a starting price above VND 1,901 billion, which works out at about <b>VND 295 million per square metre</b>. Those are different plots in different zones and the two figures are not directly comparable, but the order of magnitude is worth noticing: the city's own opening price in 2026 is a fraction of the headline bid of 2021.</p>
      <p>If someone shows you a Thu Thiem land-value chart, ask one question. Which of these transactions actually completed?</p>
      <h2>3,790 apartments, empty for eleven years</h2>
      <p>In the Binh Khanh area of Thu Thiem stand <b>3,790 resettlement apartments</b>, built for households displaced by the project and finished in <b>2015</b>. They were never occupied. Parts of them have degraded in the weather. The city tried to auction the block four times from 2017 onward and failed each time. The fifth attempt, on <b>11 December 2026</b>, finally succeeded: bidding opened above VND 18,253 billion and closed above <b>VND 18,313 billion</b>, which is roughly VND 4.8 billion per apartment by our own arithmetic, with the buyer named as a Vietnamese developer and more than VND 14,663 billion still to pay.</p>
      <p>That sale is three weeks old as we write. We have no view yet on what the buyer will do with the block, and nor does anyone else honestly.</p>
      <p>We include it because it is the clearest single illustration of what this place has been: a project where thousands of finished apartments can stand unused for over a decade a few hundred metres from land valued, on paper, at the highest figures in the country. Both facts are true at once. Any account of Thu Thiem that gives you only one of them is selling you something.</p>
      <h2>How the land was assembled, and what was found</h2>
      <p>Ho Chi Minh City's land acquisition for this project has been the subject of sustained official scrutiny. The Government Inspectorate concluded that a <b>4.3-hectare</b> area of the former Binh An ward fell outside the approved project boundary and that the city had departed from the approved plan in recovering it. A compensation package covering <b>331 households</b> was subsequently approved by the city's elected council, offering affected families a choice of cash, land or resettlement housing. Sixty-three serving and former officials received sanctions of varying severity over their roles. Most of the detailed published coverage runs from roughly 2018 to 2020, and we cannot verify from public sources what remains outstanding today.</p>
      <p>Read what that does and does not mean. It concerns compulsory purchase at the edge of the site in the 2000s, not the title of an apartment inside a completed private tower, and we are not aware of any suggestion that owners in the delivered towers hold defective title. What it does mean is that the paperwork history of any specific parcel here is worth a lawyer's hour, and that the long delays in this project have had causes beyond the property cycle.</p>
      <h2>What to ask, if you are looking here</h2>
      <ul>
        <li><b>Is this building finished, or is it a plan?</b> In Thu Thiem the honest answer is far more often the second than a buyer expects. Ask for the construction permit and the handover date in writing, not the brochure.</li>
        <li><b>Is it in Thu Thiem, or near it?</b> Several projects marketed on Thu Thiem adjacency are two bridges and twenty minutes away. Ask for the ward and the plot number.</li>
        <li><b>If it is a resale, who is selling and why.</b> Resale at Metropole is a private negotiation, not a developer price list. You need the ownership certificate, the outstanding balance and the service-charge history before the price is worth discussing.</li>
        <li><b>What is the completion assumption behind the price?</b> If the argument rests on the financial centre, see the next section, because part of that is law and part of it is a drawing.</li>
      </ul>
    </div>
  </div>
</section>

<section class="section section--tight section--ivory">
  <div class="container">
    <div class="en-prose">
      <h2>The financial centre: what is law, and what is a drawing</h2>
      <p>This distinction is doing most of the work in Thu Thiem sales arguments right now, so it is worth separating carefully.</p>
      <p><b>Law.</b> Resolution 222/2025/QH15 was passed on 27 June 2025 and took effect on 1 September 2025. It establishes Vietnam's International Financial Centre as a single centre operating across two cities, Ho Chi Minh City and Da Nang, with its own regulatory and dispute-resolution arrangements and a mandate to pilot business models that existing law does not cover. This is real, in force, and a significant piece of legislation. A 9.2-hectare core inside Thu Thiem is planned in the first phase to house the regulators, supervisors and specialist tribunals.</p>
      <p><b>Not the whole peninsula.</b> The Ho Chi Minh City footprint is roughly 898 hectares and spans parts of Ben Thanh and Sai Gon wards on the District 1 side as well as the Thu Thiem urban area. Thu Thiem is one component of a two-city centre, not its sole location, and there is active published debate about how much of the function should sit on the peninsula at all rather than in the existing central core.</p>
      <p><b>A drawing.</b> The 99-storey, 500-metre tower that appears in Thu Thiem presentations comes from a draft revision of the 1/2000 detailed plan for functional zone 1, which went out for public comment in February 2026. A private investment proposal of about USD 1.15 billion for that tower surfaced in April 2026. As far as we can establish from public sources, the plan revision has not been shown as approved and the tower is not under construction. It is a proposal attached to a draft.</p>
      <p>None of this makes the financial centre a fiction. It makes it a programme with a legal foundation and a long build-out, which is exactly the shape of everything else in Thu Thiem. Price the building you are buying. Do not price the tower in the rendering.</p>
    </div>
  </div>
</section>

<section class="section section--paper">
  <div class="container">
    <div class="en-prose">
      <h2>So what can a foreign buyer actually do here</h2>
      <p>Three honest options, in the order most buyers end up choosing them.</p>
      <ul>
        <li><b>Buy resale in a delivered Metropole phase.</b> This is the only way to own a finished apartment inside Thu Thiem today. It is a private transaction at a private price, it sits well above the general Thu Thiem reference band, and the foreign quota in each of those buildings was largely allocated years ago, so availability depends on who happens to be selling. Our Vietnamese page for the project carries the current detail: <a href="/du-an/metropole-thu-thiem.html" hreflang="vi" lang="vi">The Metropole Thu Thiem</a>.</li>
        <li><b>Buy across the bridge and keep the access.</b> The buildable, foreign-eligible stock in this half of the city is in <a href="/en/thao-dien.html">Thao Dien</a> and An Phu, a few kilometres east along Mai Chi Tho Boulevard, with two Metro Line 1 stations that Thu Thiem does not have. <a href="/en/the-berkley.html">The Berkley</a> is finished and walkable today; <a href="/en/eaton-park.html">Eaton Park</a> has topped out and is due to hand over from the third quarter of 2027. You get the proximity with far less completion risk.</li>
        <li><b>Buy off-plan, or wait, deliberately.</b> If you specifically want new-build in Thu Thiem, Sarene and Savila are the two projects selling today. Savila's parcel is on the city's December 2026 list of projects open to foreign ownership; for Sarene we have not been able to confirm that. Being on the list is a starting point, not a guarantee that quota is left in a given tower, so ask for it in writing together with the sale-eligibility letter. Beyond those two, the thing to watch is the land auctions, not the launch calendar.</li>
      </ul>
      <h2>The thirty per cent cap, applied here</h2>
      <p>Foreign buyers may own no more than <b>30% of the apartments in any one apartment building</b>. The cap is counted per building, not per project and not per district, and the ceilings are not pooled. Our <a href="/en/foreign-ownership-vietnam.html">guide to foreign ownership in Vietnam</a> sets out the statute, the fifty-year term and what happens when you resell.</p>
      <p>Thu Thiem has a particular version of this problem. Because so few buildings here are finished, the foreign quota that exists is concentrated in a small number of towers that were selling five or more years ago, which in practice means it has largely been used. A resale from a foreign owner releases quota; a resale from a Vietnamese owner does not create any. So the question to ask about a Thu Thiem resale is not only the price. It is whether the unit can be registered in your name at all.</p>
      <p>Ask for the building's remaining foreign quota in writing, before you negotiate, and be sceptical of any answer that arrives without a number on it.</p>
    </div>
    <div class="mt-3" style="max-width:640px;margin-inline:auto">
      ${formLead("en-thu-thiem", "Ask about a building in Thu Thiem", "Tell us what you have been offered. We come back with whether it is actually in Thu Thiem, whether it is built, and how much of the foreign quota in that specific building is left.")}
    </div>
  </div>
</section>
`,
    schema: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "PaceLand English", item: SITE_URL + "/en/index.html" },
          { "@type": "ListItem", position: 2, name: "Thu Thiem", item: SITE_URL + "/en/thu-thiem.html" }
        ]
      },
      {
        "@context": "https://schema.org",
        "@type": "Place",
        name: "Thu Thiem New Urban Area",
        alternateName: "Khu do thi moi Thu Thiem",
        description:
          "A 657-hectare planned urban area on a peninsula of the Saigon River in Ho Chi Minh City, directly opposite the old city centre, approved in 1996 and part of the site of Vietnam's International Financial Centre. Part of An Khanh ward since 1 July 2025.",
        url: SITE_URL + "/en/thu-thiem.html",
        containedInPlace: {
          "@type": "City",
          name: "Ho Chi Minh City",
          address: { "@type": "PostalAddress", addressLocality: "An Khanh Ward", addressRegion: "Ho Chi Minh City", addressCountry: "VN" }
        }
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Can a foreigner buy an apartment in Thu Thiem?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "In practice, only on the resale market, and only within the statutory cap. The only finished private apartments inside Thu Thiem are the delivered subdivisions of The Metropole Thu Thiem, which now trade as private resale rather than from a developer price list. Foreign buyers may own no more than 30% of the apartments in any one building, counted per building rather than per project, and in Thu Thiem that quota is concentrated in a small number of towers that sold years ago, so much of it has already been used. A resale from a foreign owner releases quota; a resale from a Vietnamese owner does not create any. Ask for the building's remaining foreign quota in writing before negotiating."
            }
          },
          {
            "@type": "Question",
            name: "Is there a Metro station in Thu Thiem?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Not yet. Metro Line 1 runs underground from Ben Thanh to Ba Son station, then crosses the Saigon River north of the Thu Thiem peninsula and continues up the Hanoi Highway, so no Line 1 station is on the peninsula itself. The nearest station is Ba Son, on the District 1 side, reached across the Ba Son Bridge. Metro Line 2 is coming: its underground section of about 6.8 km from Ben Thanh to Thu Thiem broke ground on 29 April 2026 and is planned to open from the third quarter of 2030, with stations on the peninsula."
            }
          },
          {
            "@type": "Question",
            name: "Why is so much of Thu Thiem still empty?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "The master plan was approved on 4 June 1996 and land assembly alone took more than a decade, relocating close to 15,000 households. Several land auctions did not complete: in December 2021 plot 3-12 was bid up to VND 24,500 billion, about VND 2.44 billion per square metre, and the winner withdrew a month later, forfeiting a deposit of close to VND 600 billion, while the winner of plot 3-9 also withdrew. Eight plots totalling more than 13.8 hectares returned to Ho Chi Minh City's 2026 auction list because earlier winners failed to complete payment or abandoned deposits. The city's current stated target is completion before 2030."
            }
          },
          {
            "@type": "Question",
            name: "Is Thu Thiem the site of Vietnam's international financial centre?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "It is one site of it. Resolution 222/2025/QH15, dated 27 June 2025 and effective from 1 September 2025, established the International Financial Centre as a single centre operating across Ho Chi Minh City and Da Nang. The Ho Chi Minh City footprint of roughly 898 hectares covers parts of Ben Thanh and Sai Gon wards as well as the Thu Thiem urban area, and a 9.2-hectare core inside Thu Thiem is planned in the first phase for regulators, supervisors and specialist tribunals. The 99-storey tower shown in many presentations comes from a draft revision of the detailed plan for functional zone 1, opened for public comment in February 2026, with a private investment proposal of about USD 1.15 billion reported in April 2026. It is not under construction."
            }
          },
          {
            "@type": "Question",
            name: "What do apartments cost in Thu Thiem?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "PaceLand's 2026 reference band for Thu Thiem apartments is VND 120 to 220 million per square metre. Resale at The Metropole Thu Thiem was referenced at VND 330 to 500 million per square metre in May 2026, well above that band, because it is the only delivered luxury product inside the area. Land prices quoted for Thu Thiem should be treated with caution, because several widely reported benchmark bids were never completed."
            }
          },
          {
            "@type": "Question",
            name: "Is Thu Thiem still a ward of Ho Chi Minh City?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No. Resolution 1685/NQ-UBTVQH15 took effect on 1 July 2025 and merged Thu Thiem ward, together with Thao Dien, An Loi Dong, An Khanh and part of An Phu, into a single new ward named An Khanh. Thu Thiem remains in use as the name of the urban area, the peninsula and its bridges, but contracts, ownership certificates and residence paperwork now show An Khanh ward."
            }
          }
        ]
      }
    ]
  },
  /* ====================== CHINH SACH BAO MAT, DIEU KHOAN ====================== */
  /* Bản rút gọn của /chinh-sach-bao-mat.html và /dieu-khoan-su-dung.html. Sửa bản tiếng Việt thì sửa luôn ở đây. */
  {
    slug: "privacy.html",
    title: "Privacy Policy | PaceLand, Ho Chi Minh City",
    description:
      "What personal data PaceLand collects, why, who sees it, how long we keep it, and how to ask us to show, correct or delete it, or to turn measurement off.",
    keywords: "PaceLand privacy policy, personal data protection Vietnam, delete my data PaceLand",
    body: thanPl({
      h1: "Privacy policy",
      dan: "We ask only for what we need to advise you. You can see, correct or delete your details at any time.",
      kia: { vi: "/chinh-sach-bao-mat.html", href: "/en/terms.html", ten: "Terms of use and ownership" },
      tom: [
        "We use the details you leave only for the question you asked.",
        "We do not sell, rent or trade client details.",
        `To see, correct or delete your details, or to stop contact: ${MAIL_PL} or ${TEL_PL}.`,
        'Prefer not to be measured? <a href="#tat-do-luong">Turn it off here</a>.'
      ],
      muc: [
        ["who", "Who is responsible", `
<p>Pace Land Investment Joint Stock Company (PaceLand) decides why personal data is collected on paceland.vn and processes it directly. Under Vietnamese law it is the personal data controller and processor.</p>
<p>Office: 35 Street 36, Quarter 2, Binh Trung Ward, Thu Duc City, Ho Chi Minh City. Email: ${MAIL_PL}. Phone: ${TEL_PL}.</p>
<p>This policy covers paceland.vn, the PaceLand 3D maps shown on it, and details you give us by phone, Zalo or Facebook.</p>`],
        ["what", "What we collect", bangPl(["When you", "We receive"], [
          ["Send an enquiry form, a form on a 3D map, or a chat request", "Name and phone number. Some forms also ask for email, needs, budget, the project or unit you are viewing, and a message. The chat box also sends your browser type."],
          ["Apply for a job", "Name, phone number, position, experience, device type. Email, CV link and message if you add them."],
          ["Ask about a partnership", "Name, phone number, email, current role."],
          ["Subscribe to the newsletter", "Email."],
          ["Send any form", "The page, the time, and how you reached the site (campaign name, referring page, first page opened)."],
          ["Browse the site", "Pages viewed, device type, browser, approximate area from your IP address, taps on call, Zalo and the 3D map buttons."]
        ]) + `
<p>We never ask for identity card, bank account or card numbers on this site. If someone using our name does, call ${TEL_PL} to check.</p>
<p>The loan, cash flow and feng shui calculators run on your own device. What you type there is not sent to us.</p>`],
        ["why", "What we use it for", dsPl([
          "Calling or writing back with the information you asked for.",
          "Reviewing job applications and partnership requests.",
          "Sending the newsletter to people who subscribed.",
          "Learning which pages are useful and where visitors come from.",
          "Blocking spam."
        ]) + `
<p>For any other use we ask you first. Saying no does not affect the advice you get.</p>`],
        ["who-sees", "Who sees it", `
<p><b>Inside PaceLand:</b> the advisor handling your request and that advisor's manager. For job applications, the person in charge of hiring.</p>
` + bangPl(["Service", "What it does", "What it receives"], [
          ["Formspree", "Receives forms and forwards them to the PaceLand mailbox", "What you typed in the form"],
          ["Google", "Visit statistics (Analytics), fonts, the map on the contact page", "Pages viewed, device type, IP address"],
          ["Meta (Facebook)", "Visit statistics on the Blanca City, Solina and Five Star pages and the thank-you page", "Pages viewed, device type, IP address"],
          ["GitHub, Esri, Cloudinary", "Host the 3D maps, satellite images and some of the site's images", "IP address when a map or image loads"]
        ]) + `
<p>These services run outside Vietnam, so what you send through a form may be stored abroad.</p>
<p><b>Developers, distributors and banks</b> receive your details only when you agree to each step, such as a show-flat visit, a contract or a loan enquiry. <b>State authorities</b> receive them when the law requires it.</p>`],
        ["how-long", "How long we keep it", bangPl(["Details", "Kept until"], [
          ["Enquiries", "The advice is finished, or you ask us to delete them."],
          ["Job applications", "There is a decision. If we do not hire you we delete them, unless you agree that we keep them for a later round."],
          ["Newsletter email", "You unsubscribe."],
          ["Transaction records", "The period set by law ends."]
        ])],
        ["rights", "Your rights", `
<p>Under Article 4 of the Law on Personal Data Protection you may know how your data is used; agree, refuse or withdraw consent; see and correct it; ask us to provide, delete or restrict it, or object to its use; complain, sue and claim damages.</p>
<p>Write to ${MAIL_PL} from any address, give the phone number or email you left with us and what you want done. We may call back to confirm it is you.</p>
` + bangPl(["Request", "We answer in", "Done in", "If others must act too"], [
          ["Withdraw consent, restrict, object", "2 working days", "15 days", "20 days"],
          ["See, correct, provide", "2 working days", "10 days", "15 days"],
          ["Delete", "2 working days", "20 days", "30 days"]
        ]) + `
<p>These are the limits in Decree 356/2025/ND-CP. A complex request may be extended once, and we will tell you why. If you leave someone else's details, please get that person's consent first.</p>`],
        ["measurement", "Cookies, measurement, and how to turn it off", bangPl(["Name", "Purpose", "Kept for"], [
          ["<code>pl_first</code>, <code>pl_utm</code>", "Remembers how you first reached the site", "Until you clear site data"],
          ["<code>pl_last</code>", "How you reached the site this time", "Until you close the tab"],
          ["<code>pl_ty</code>", "Lets the thank-you page greet you and link back", "Until you close the tab"],
          ["<code>pl_gh…</code>", "Remembers that you opened the unit list on a 3D map", "Until you close the tab"],
          ["<code>pl_apply_hist</code>", "Limits repeated job applications", "Until you clear site data"],
          ["<code>pl_tat_do</code>", "Remembers that you turned measurement off", "Until you turn it back on"],
          ["<code>_ga</code>, <code>_ga_…</code>", "Google Analytics tells visits apart", "Up to 2 years"],
          ["<code>_fbp</code>", "Meta tells visits apart, only on pages that carry its code", "About 3 months"]
        ], " pl-bang--hep") + `
<p>The name, phone number and email you type in a form are not passed to Google Analytics or to Meta.</p>
<div class="pl-tat" id="tat-do-luong">
  <p><b>Prefer not to be measured?</b> Turn it off here. The site and its forms keep working.</p>
  <button type="button" class="btn" data-tat-do aria-pressed="false">Turn off measurement in this browser</button>
  <p class="pl-tat__bao" role="status" data-tat-bao>Measurement is on. Your choice is remembered in this browser.</p>
</div>`],
        ["safety", "Keeping it safe", `
<p>The site uses an encrypted connection (https), and only people who need client details for their work can see them. If details are leaked or lost we act at once, tell the people affected, and notify the authority within 72 hours where Article 23 of the law requires it.</p>
<p>This site is not meant for children. If your child has sent us details, tell us and we will delete them.</p>`],
        ["changes", "Changes and complaints", `
<p>The date in force is at the top of this page. Before using details you already sent for something new, we ask you again.</p>
<p>Questions or complaints: ${MAIL_PL} or ${TEL_PL}. You may also complain to the personal data protection authority under the Ministry of Public Security.</p>
<p class="pl-can-cu">Legal basis: Law on Personal Data Protection No. 91/2025/QH15 and Decree 356/2025/ND-CP, both in force since 1 January 2026.</p>`]
      ]
    })
  },
  {
    slug: "terms.html",
    title: "Terms of Use and Content Ownership | PaceLand",
    description:
      "PaceLand owns the text, 3D maps and design on paceland.vn. This page says what you may use freely, what needs our permission, and what belongs to others.",
    keywords: "PaceLand terms of use, PaceLand copyright, PaceLand 3D map ownership",
    body: thanPl({
      h1: "Terms of use and ownership",
      dan: "PaceLand made and owns the text, 3D maps and design on paceland.vn. You are welcome to read, link and quote with credit.",
      kia: { vi: "/dieu-khoan-su-dung.html", href: "/en/privacy.html", ten: "Privacy policy" },
      tom: [
        "Articles, 3D maps, tools and design belong to PaceLand. Project names and images belong to their developers.",
        "Links and short quotes that credit paceland.vn are free to use.",
        "Copying whole articles, extracting a 3D map or embedding it elsewhere needs our written permission.",
        "Prices, areas and availability follow the developer's documents at the time of the transaction."
      ],
      muc: [
        ["scope", "When these terms apply", `
<p>They apply to paceland.vn and the PaceLand 3D maps. By continuing to use the site you accept them. Personal data is covered separately in the <a href="/en/privacy.html">Privacy policy</a>.</p>`],
        ["ours", "What PaceLand owns", `
<p>Pace Land Investment Joint Stock Company holds the rights in what it created:</p>
` + dsPl([
          "articles, analysis, comparison tables, answers and the way data is presented;",
          "the 3D maps: the building models we made, the interface, information panels, effects and the code we wrote;",
          "the calculators, unit lists and how they are arranged;",
          "photos, videos and graphics we produced;",
          "the PaceLand name, logo, slogan, visual identity and website design."
        ]) + `
<p>These are protected by the Vietnamese Law on Intellectual Property. Copyright exists from the moment a work is created, whether or not it is registered.</p>`],
        ["others", "What belongs to others", dsPl([
          "Project names, logos, renderings, floor plans and sales documents belong to the developers or other rights holders. We use them to present the projects.",
          'Map data belongs to <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> (ODbL licence), Overture Maps, Google Open Buildings, Microsoft, Copernicus and ESA WorldCover. Satellite images belong to Esri, Maxar and Earthstar Geographics.',
          "Open-source libraries such as three.js, and fonts, follow their own licences.",
          "Images and figures quoted from the press and state documents belong to the source named beside them."
        ])],
        ["allowed", "What you may do", dsPl([
          "Read and use the content for your own research.",
          "Link to any page.",
          "Quote a short passage, or post a screenshot of a 3D map, with credit to paceland.vn and the logo left in place.",
          "Search engines and AI assistants may read, summarise and cite public content with credit to paceland.vn."
        ])],
        ["permission", "What needs our written permission", dsPl([
          "Copying, translating or republishing an article in full or in large part.",
          "Downloading, extracting, modifying or rebuilding a 3D map, model, code or unit list for use elsewhere.",
          "Embedding a PaceLand page or 3D map in another website or app.",
          "Using our content for resale or to advertise someone else."
        ]) + `
<p>Write to ${MAIL_PL} with the part you want to use and where it will appear.</p>
<p>You may not remove our logo, name or source line; use our name, logo, or an advisor's photo or certificate number to pass as PaceLand; harvest contact details of advisors or clients; or interfere with the site.</p>`],
        ["information", "About the information here", dsPl([
          "It is for reference. It is not an offer, a contract, or legal, tax or investment advice.",
          "Prices, areas, progress, policies and availability follow the developer's documents at the time of the transaction.",
          "3D models are illustrations. Views, distances and sizes may differ from reality.",
          "Calculator results are estimates.",
          "PaceLand is an advisory firm, not the developer of the projects shown here."
        ]) + `
<p>If something is wrong or out of date, tell us at ${MAIL_PL}.</p>`],
        ["infringement", "If rights are infringed", `
<p>Where our content is used without permission we may ask for its removal, ask the platform to remove it, and seek protection and damages under the Law on Intellectual Property.</p>
<p>If your own image, document or name appears here wrongly, send the page link and proof of your rights to ${MAIL_PL}. We will check, then correct or remove it.</p>`],
        ["law", "Governing law", `
<p>Vietnamese law applies. In a dispute we talk first; if that fails, the competent court in Ho Chi Minh City decides. We may update these terms, and the date in force is at the top of this page.</p>`]
      ]
    })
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
