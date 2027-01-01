/* ============================================================
   PACELAND — Prerender cho SEO/GEO
   Chạy:  node tools/prerender.mjs   (từ thư mục gốc website)

   Việc script làm:
   1. Sinh trang tĩnh cho TỪNG bài viết  -> /bai-viet/<id>.html
   2. Sinh trang tĩnh cho TỪNG dự án    -> /du-an/<id>.html
   3. Bơm nội dung tĩnh (bot đọc được, không cần JavaScript) vào
      index.html, du-an.html, goc-nhin.html, faq.html
   4. Chèn JSON-LD schema (doanh nghiệp, FAQ, danh sách dự án)
   5. Sinh lại sitemap.xml đầy đủ mọi URL

   Chạy lại bao nhiêu lần cũng an toàn (idempotent).
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { buildEn, CAP_NGON_NGU } from "./build-en.mjs";
import { buildContext, openJobs, renderCareersHub, renderJobPage, jobPostingLd, faqLd, itemListLd } from "./careers-render.mjs";
import { loadInventories, renderInventoryBody, inventoryHubCards, khoangGia, khoangDt, fmtTy } from "./gio-hang-render.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE_URL = "https://paceland.vn";

/* ---------- 1. Nạp data.js + components.js ---------- */
const dataSrc = fs.readFileSync(path.join(ROOT, "assets/js/data.js"), "utf8");
const compSrc = fs.readFileSync(path.join(ROOT, "assets/js/components.js"), "utf8");
const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(dataSrc + "\n" + compSrc, sandbox);
const W = sandbox.window;
const { SITE, NAV, PROJECTS, POSTS, FAQS, PARTNERS, JOBS, CAREERS } = W;
const renderProjectCard = W.renderProjectCard;
const renderPostCard = W.renderPostCard;
const renderPartnerCard = W.renderPartnerCard;
const resolveImg = W.resolveImg;
const laDuAnThongTin = W.laDuAnThongTin;   // nhà ở xã hội: chỉ đưa thông tin, không phân phối

/* ---------- Phiên bản asset = băm nội dung (8 ký tự md5) ----------
   Đổi nội dung file là đổi ?v= trên MỌI trang (bước cuối của script) — không còn phải tăng tay,
   kể cả khi Admin xuất bản data.js qua GitHub (CI chạy lại prerender). */
const assetHash = (rel) => createHash("md5").update(fs.readFileSync(path.join(ROOT, rel))).digest("hex").slice(0, 8);
const V = {
  data: assetHash("assets/js/data.js"),
  comp: assetHash("assets/js/components.js"),
  main: assetHash("assets/js/main.js"),
  css: assetHash("assets/css/styles.css"),
};

/* ---------- Tiện ích ---------- */
const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const stripTags = (s) => String(s == null ? "" : s).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
/* Bỏ cú pháp markdown (**đậm**, [chữ](link)) để đưa vào schema JSON-LD dạng chữ trơn */
const mdPlain = (s) => stripTags(String(s == null ? "" : s)
  .replace(/\*\*/g, "")
  .replace(/\[([^\]]+)\]\((?:\/|#|https:\/\/)[^\s)]*\)/g, "$1"));
const absUrl = (u) => {
  u = String(u || "");
  if (/^(data:|https?:|\/\/)/.test(u)) return u;
  return SITE_URL + "/" + u.replace(/^\//, "");
};
/* Chuyển các đường dẫn tương đối trong HTML card thành tuyệt đối */
const absolutize = (html) =>
  html
    .replace(/href="(?!https?:|\/|#|tel:|mailto:)/g, 'href="/')
    .replace(/src="(?!https?:|\/|data:)/g, 'src="/');

const isoDate = (dmy) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dmy || "");
  return m ? `${m[3]}-${m[2]}-${m[1]}` : new Date().toISOString().slice(0, 10);
};
const today = new Date().toISOString().slice(0, 10);

const ldTag = (id, obj) => `<script type="application/ld+json" id="${id}">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;

/* Chèn/thay JSON-LD trong <head> — idempotent */
function upsertLd(html, id, tag) {
  const re = new RegExp(`<script type="application/ld\\+json" id="${id}">[\\s\\S]*?</script>\\n?`);
  if (re.test(html)) return html.replace(re, tag + "\n");
  return html.replace("</head>", tag + "\n</head>");
}

/* Bơm nội dung vào container theo sentinel — idempotent */
function inject(html, key, anchorOpen, content) {
  const start = `<!--pr:${key}-->`, end = `<!--/pr:${key}-->`;
  const block = start + content + end;
  if (html.includes(start)) {
    const re = new RegExp(`<!--pr:${key}-->[\\s\\S]*?<!--/pr:${key}-->`);
    return html.replace(re, block);
  }
  if (!html.includes(anchorOpen)) {
    console.warn(`  ! Không tìm thấy anchor cho "${key}" — bỏ qua`);
    return html;
  }
  return html.replace(anchorOpen, anchorOpen.replace(/<\/div>$/, "") + block + "</div>");
}

/* ---------- Khối render dùng chung ---------- */
function renderBlock(b) {
  if (b.t === "p") return "<p>" + b.c + "</p>";
  if (b.t === "h") return "<h2>" + b.c + "</h2>";
  if (b.t === "q") return "<blockquote>" + b.c + "</blockquote>";
  if (b.t === "ul") return '<ul class="bullets">' + b.c.map((i) => "<li>" + i + "</li>").join("") + "</ul>";
  if (b.t === "table" && b.c && b.c.rows) {
    const thead = (b.c.head || []).map((h) => "<th>" + h + "</th>").join("");
    const rows = b.c.rows.map((r) => "<tr>" + r.map((c) => "<td>" + c + "</td>").join("") + "</tr>").join("");
    return '<div class="post-table-wrap"><table class="post-table">' + (thead ? "<thead><tr>" + thead + "</tr></thead>" : "") + "<tbody>" + rows + "</tbody></table></div>";
  }
  return "";
}

const ORG_LD = {
  "@context": "https://schema.org",
  "@type": "RealEstateAgent",
  "@id": SITE_URL + "/#organization",
  name: SITE.name,
  alternateName: "Pace Land",
  legalName: SITE.legalName,
  slogan: SITE.tagline,
  description: "Mạng lưới bất động sản kín tại TP.HCM — tư vấn căn hộ hạng sang, siêu sang tại Thủ Thiêm, Khu Đông, Quận 1 dựa trên dữ liệu. Tư vấn miễn phí cho người mua.",
  url: SITE_URL + "/",
  logo: SITE_URL + "/assets/img/logo.png",
  image: SITE_URL + "/assets/img/og-image.jpg",
  telephone: "+84" + SITE.hotlineRaw.replace(/^0/, ""),
  email: SITE.email,
  address: { "@type": "PostalAddress", streetAddress: "35 Đường số 36, Khu phố 2, P. Bình Trưng", addressLocality: "TP. Thủ Đức", addressRegion: "TP. Hồ Chí Minh", addressCountry: "VN" },
  areaServed: ["TP. Hồ Chí Minh", "Thủ Thiêm", "TP. Thủ Đức", "Quận 1"],
  sameAs: [SITE.zalo, SITE.zaloOA, SITE.facebook, SITE.youtube, SITE.tiktok].filter((x) => x && x !== "#"),
  priceRange: "$$$$",
};
const WEBSITE_LD = { "@context": "https://schema.org", "@type": "WebSite", "@id": SITE_URL + "/#website", url: SITE_URL + "/", name: "PaceLand", inLanguage: "vi-VN", publisher: { "@id": SITE_URL + "/#organization" } };

/* ---------- Khung trang con (bài viết / dự án) ---------- */
/* Footer tĩnh: bot đọc được liên kết điều hướng mà không cần chạy JS; components.js vẫn dựng lại khi tải trang */
const FOOTER_HTML = typeof sandbox.buildFooter === "function" ? sandbox.buildFooter() : "";
const footerRoot = () => `<div id="footer-root"><!--pr:footer-->${FOOTER_HTML}<!--/pr:footer--></div>`;

function pageShell({ title, desc, canonical, ogImage, ogType, ldTags, bodyMain, bodyClass = "", extraHead = "", extraScripts = "", robots = "index, follow", ogImageAlt = "", ogImageSize = null }) {
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="icon" href="/assets/img/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,600;1,700;1,800&family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/styles.css?v=${V.css}">
<link rel="canonical" href="${canonical}">
<meta name="robots" content="${robots}">
<meta name="theme-color" content="#C70018">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="PaceLand">
<meta property="og:locale" content="vi_VN">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage}">
${ogImageSize ? `<meta property="og:image:width" content="${ogImageSize[0]}">
<meta property="og:image:height" content="${ogImageSize[1]}">
` : ""}${ogImageAlt ? `<meta property="og:image:alt" content="${esc(ogImageAlt)}">
` : ""}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${ogImage}">
${ldTags.join("\n")}
${extraHead}</head>
<body${bodyClass ? ` class="${bodyClass}"` : ""}>
<div id="header-root"></div>
<main>
${bodyMain}
</main>
${footerRoot()}
<script src="/assets/js/data.js?v=${V.data}"></script>
<script src="/assets/js/components.js?v=${V.comp}"></script>
<script src="/assets/js/main.js?v=${V.main}"></script>
${extraScripts}</body>
</html>
`;
}

/* Card phân khu: ảnh + trạng thái + thông số + ghi chú. Phân khu không có ảnh vẫn hiển thị gọn. */
function zoneCard(z, projectName, projectId) {
  const specs = [["Loại hình", z.type], ["Quy mô", z.size], ["Giá tham khảo", z.price]].filter(([, v]) => v);
  const href = z.link || (z.slug && projectId ? `/du-an/${projectId}/${z.slug}.html` : "");
  const ext = href && /^https?:/.test(href);
  return `<article class="zone-card">
${z.image ? `<figure class="zc-media"><img src="/${esc(resolveImg(z.image, 900))}" alt="${esc(z.name)} — ${esc(projectName)}" loading="lazy" decoding="async"></figure>` : ""}
<div class="zc-body">
  <div class="zc-head"><h3>${esc(z.name)}</h3>${z.status ? `<span class="pill">${esc(z.status)}</span>` : ""}</div>
  ${specs.length ? `<dl class="zc-specs">${specs.map(([l, v]) => `<div><dt>${esc(l)}</dt><dd${l === "Giá tham khảo" ? ' class="is-price"' : ""}>${esc(v)}</dd></div>`).join("")}</dl>` : ""}
  ${z.note ? `<p class="zc-note">${esc(z.note)}</p>` : ""}
  ${href ? `<a class="zc-link" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${esc(z.linkLabel || "Xem chi tiết")} \u2192</a>` : ""}
</div>
</article>`;
}

const breadcrumbNav = (items) =>
  `<nav class="breadcrumb" aria-label="breadcrumb">` +
  items.map((it, i) => (it.href ? `<a href="${it.href}">${esc(it.label)}</a>` : `<span>${esc(it.label)}</span>`) + (i < items.length - 1 ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;opacity:.6"><polyline points="9 18 15 12 9 6"/></svg>' : "")).join("") +
  `</nav>`;

const breadcrumbLd = (items) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: stripTags(it.label), ...(it.href ? { item: SITE_URL + it.href } : {}) })),
});

/* o (tùy chọn): moTa, nut, url thay cho câu mời và nút mặc định */
const ctaBand = (msg, o = {}) => `
<section class="section section--paper" style="padding-block:clamp(40px,6vw,72px)">
  <div class="container">
    <div class="cta-band"><div class="inner">
      <div><span class="eyebrow gold">PaceLand đồng hành</span><h2 class="mt-1">${msg}</h2>
      <p>${o.moTa ? esc(o.moTa) : "Tư vấn miễn phí, bảo mật, dựa trên dữ liệu — không áp lực."}</p></div>
      <div class="flex" style="flex-direction:column;gap:.8rem">
        <a class="btn btn--light btn--lg" href="${esc(o.url || "/lien-he.html")}">${esc(o.nut || "Nhận tư vấn riêng")} <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></a>
        <a class="btn btn--gold btn--lg" href="tel:${SITE.hotlineRaw}">Gọi ${SITE.hotline}</a>
      </div>
    </div></div>
  </div>
</section>`;

/* ---------- 2. Trang tĩnh từng BÀI VIẾT ---------- */
fs.mkdirSync(path.join(ROOT, "bai-viet"), { recursive: true });
let postPages = 0;
for (const post of POSTS) {
  const url = `/bai-viet/${post.id}.html`;
  const canonical = SITE_URL + url;
  const cover = absUrl(resolveImg(post.cover, 1400));
  const related = POSTS.filter((x) => x.id !== post.id).slice(0, 3);
  const crumbs = [{ label: "Trang chủ", href: "/index.html" }, { label: "Góc nhìn", href: "/goc-nhin.html" }, { label: post.title }];

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: stripTags(post.title),
    description: stripTags(post.excerpt),
    image: cover,
    datePublished: isoDate(post.date),
    dateModified: isoDate(post.date),
    inLanguage: "vi-VN",
    author: { "@type": "Organization", name: "PaceLand", url: SITE_URL + "/" },
    publisher: { "@type": "Organization", name: "PaceLand", logo: { "@type": "ImageObject", url: SITE_URL + "/assets/img/logo.png" } },
    mainEntityOfPage: canonical,
  };

  const bodyMain = `
<article class="section section--ivory" style="padding-top:calc(var(--header-h) + clamp(24px,4vw,48px))">
  <div class="container" style="max-width:860px">
    ${breadcrumbNav(crumbs)}
    <span class="eyebrow">${esc(post.category)}</span>
    <h1 class="mt-1" style="font-size:clamp(1.8rem,4vw,2.8rem);line-height:1.15;text-wrap:balance">${esc(post.title)}</h1>
    <div class="mt-2" style="font-size:.85rem;color:var(--muted)">${esc(post.date)} · ${esc(post.readtime)} · PaceLand</div>
    <figure class="mt-3" style="border-radius:12px;overflow:hidden;box-shadow:var(--shadow)"><img src="${esc(resolveImg(post.cover, 1400)).startsWith("http") ? esc(resolveImg(post.cover, 1400)) : "/" + esc(resolveImg(post.cover, 1400))}" alt="${esc(post.title)}" style="width:100%"></figure>
    <div class="post-body mt-3" style="font-size:1.02rem;line-height:1.85">
      ${absolutize(post.body.map(renderBlock).join("\n"))}
    </div>
  </div>
</article>
<section class="section section--tight section--ivory" style="padding-top:0">
  <div class="container">
    <div class="facet-rule" style="margin-bottom:clamp(20px,3vw,32px)">Bài viết liên quan</div>
    <div class="grid cols-3">${absolutize(related.map((p) => renderPostCard(p, false)).join(""))}</div>
  </div>
</section>
${ctaBand("Muốn đi trước thị trường một bước?")}`;

  const html = pageShell({
    title: `${post.title} — PaceLand`,
    desc: stripTags(post.excerpt),
    canonical,
    ogImage: cover,
    ogType: "article",
    ldTags: [ldTag("pl-ld-org", ORG_LD), ldTag("pl-ld-article", articleLd), ldTag("pl-ld-breadcrumb", breadcrumbLd(crumbs))],
    bodyMain,
  });
  fs.writeFileSync(path.join(ROOT, "bai-viet", `${post.id}.html`), html);
  postPages++;
}

/* ---------- 3. Trang tĩnh từng DỰ ÁN ---------- */
/* Trang thông tin FULL: đọc assets/data/du-an-chi-tiet/<id>.json (nếu có) và
   render ~12 section chuyên sâu (thông số, đợt mở bán, tiến độ, vị trí, giá,
   mặt bằng, loại căn, pháp lý, CĐT, FAQ). Dữ liệu chuyển từ kho dự án của
   anh Khải (vutrongkhai-website), đã đổi sang giọng PaceLand. */
function loadDetail(id) {
  const f = path.join(ROOT, "assets", "data", "du-an-chi-tiet", `${id}.json`);
  if (!fs.existsSync(f)) return null;
  try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; }
}
/* Ảnh trong trang dự án: đường dẫn trong repo thêm "/", link https giữ nguyên (ảnh đặt ở repo paceland-3d) */
const srcGoc = (s) => (/^https:\/\//.test(String(s)) ? "" : "/") + esc(s);
/* **đậm** và [chữ](link). Chỉ nhận link nội bộ (/ hoặc #) và https:// để
   không cho javascript: lọt qua; chuỗi đã escape trước nên href an toàn. Link ngoài mở tab mới. */
const mdB = (s) => esc(s)
  .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
  .replace(/\[([^\]]+)\]\(((?:\/|#|https:\/\/)[^\s)]*)\)/g, (m, text, href) =>
    `<a href="${href}" style="color:var(--red);font-weight:600"${href.startsWith("https:") ? ' target="_blank" rel="noopener"' : ""}>${text}</a>`);
const dSec = (title, cap, id) => `<h2${id ? ` id="${esc(id)}"` : ""} class="mt-4" style="font-size:1.35rem${id ? ";scroll-margin-top:calc(var(--header-h) + 16px)" : ""}">${esc(title)}${cap ? ` <span class="pill" style="margin-left:.5rem;vertical-align:middle;font-size:.68rem">${esc(cap)}</span>` : ""}</h2>`;
const dIntro = (s) => s ? `<p class="mt-2" style="max-width:78ch;line-height:1.8;color:var(--ink-soft)">${mdB(s)}</p>` : "";
const dNote = (s, mau = "var(--muted)") => s ? `<p class="mt-2" style="font-size:.88rem;color:${mau};max-width:78ch">${mdB(s)}</p>` : "";
/* Ảnh: chuỗi đường dẫn, hoặc {src, w, h, alt, note, srcNho, wNho, hNho}; srcNho là bản khổ đứng cho màn hình hẹp, note là chú thích dưới ảnh */
const dImg = (anh, alt) => {
  const o = typeof anh === "string" ? { src: anh } : anh;
  if (!o || !o.src) return "";
  const co = (w, h) => (w && h ? ` width="${+w}" height="${+h}"` : "");
  const img = `<img src="${srcGoc(o.src)}"${co(o.w, o.h)} alt="${esc(o.alt || alt)}" loading="lazy" style="width:100%">`;
  return `<figure class="mt-3" style="border-radius:12px;overflow:hidden;border:1px solid var(--line-soft)">` +
    (o.srcNho ? `<picture><source media="(max-width:640px)" srcset="${srcGoc(o.srcNho)}"${co(o.wNho, o.hNho)}>${img}</picture>` : img) +
    (o.note ? `<figcaption style="padding:.65rem 1rem;font-size:.82rem;line-height:1.6;color:var(--muted);background:var(--white);border-top:1px solid var(--line-soft)">${mdB(o.note)}</figcaption>` : "") + `</figure>`;
};
/* Bảng label/value(/note) — dùng cho thông số, khoảng cách, mốc tiến độ, chính sách */
function dTable(rows, mau = "var(--muted)") {
  if (!(rows || []).length) return "";
  return `<div class="mt-3" style="border:1px solid var(--line);border-radius:10px;overflow:hidden">${rows.map((r, i) =>
    `<div style="display:flex;gap:1rem;flex-wrap:wrap;justify-content:space-between;padding:.7rem 1rem;background:${i % 2 ? "var(--paper)" : "var(--white)"}">` +
    `<div style="font-weight:600;font-family:var(--head);font-size:.92rem">${esc(r.label || "")}</div>` +
    `<div style="margin-left:auto;text-align:right;font-size:.92rem">${mdB(r.value || "")}${r.note ? `<div style="font-size:.78rem;color:${mau}">${esc(r.note)}</div>` : ""}</div></div>`
  ).join("")}</div>`;
}
const dCards = (items, rong = 260) => `<div class="mt-3" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(${+rong}px,1fr));gap:.8rem">${(items || []).map((it) =>
  `<div style="background:var(--white);border:1px solid var(--line-soft);border-radius:12px;padding:1rem 1.1rem"><b style="font-family:var(--head)">${esc(it.title || "")}</b><p style="margin-top:.4rem;font-size:.9rem;line-height:1.7;color:var(--ink-soft)">${mdB(it.text || "")}</p></div>`).join("")}</div>`;
const dGems = (items) => `<ul class="mt-3" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:.55rem 1.4rem;list-style:none">${(items || []).map((a) => `<li style="display:flex;gap:.55rem;align-items:baseline"><span class="gem gem--sm" style="flex:none"></span><span>${mdB(String(a))}</span></li>`).join("")}</ul>`;

/* Hàng nút nhảy tới từng mục (detail.mucLuc: [{ten, id}]) */
const dMucLuc = (ds) => (ds || []).length ? `<nav class="chip-row mt-3" aria-label="Các mục trong trang">${ds.map((m) =>
  `<a class="chip" href="#${esc(m.id)}" style="font-size:.86rem;padding:.72rem 1.1rem">${esc(m.ten)}</a>`).join("")}</nav>` : "";

/* Form nhận tin ngay trên trang dự án (detail.keuGoi.form), thay cho khối kêu gọi. initForms() trong main.js gửi đi như mọi form.
   data-thankyou="off": trang cảm ơn chung nói về giỏ hàng, giá theo căn, không hợp dự án chưa mở bán. */
const formNhanTin = (p, k) => `
<section class="section section--tight section--paper" id="nhan-tin" style="scroll-margin-top:var(--header-h)">
  <div class="container">
    <div style="max-width:640px;margin-inline:auto;background:var(--white);border:1px solid var(--line-soft);border-radius:14px;padding:clamp(1.4rem,3vw,2.2rem)">
      <h2 style="font-size:clamp(1.3rem,2.6vw,1.8rem);line-height:1.25;text-wrap:balance">${esc(k.tieuDe)}</h2>
      <p class="mt-2" style="color:var(--ink-soft);font-size:.95rem">${esc(k.moTa)}</p>
      <form data-pace-form data-thankyou="off" data-lead-source="ho-so-${esc(p.id)}" class="mt-3">
        <input type="hidden" name="du_an" value="${esc(p.name)}">
        <div class="field-row two">
          <div class="form-field"><label for="nt-ten">Họ và tên</label><input id="nt-ten" name="name" autocomplete="name" maxlength="80" required></div>
          <div class="form-field"><label for="nt-so">Số điện thoại</label><input id="nt-so" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" pattern="[ ]*([+]?84|0)([ .\\-]?[0-9]){9,10}[ ]*" title="Số điện thoại 10 số, ví dụ ${esc(SITE.hotline)}" required></div>
        </div>
        <div class="field-row" style="margin-top:.9rem">
          <div class="form-field"><label for="nt-nhu">Nhu cầu</label>
            <div class="select-wrap"><select id="nt-nhu" name="nhu_cau" style="-webkit-appearance:none;appearance:none;width:100%;height:50px;border:1px solid var(--line);border-radius:6px;padding:0 1rem;background:var(--white)">${(k.form.nhuCau || []).map((x) => `<option>${esc(x)}</option>`).join("")}</select></div>
          </div>
        </div>
        <button class="btn btn--block mt-2" type="submit">${esc(k.nut || "Nhận tin")} <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></button>
        <div class="form-success mt-2" role="status">${esc(k.form.camOn)}</div>
        <p class="mt-2" style="font-size:.86rem;line-height:1.7;color:var(--ink-soft)">${esc(k.form.note)} Thông tin được dùng theo <a href="/chinh-sach-bao-mat.html" target="_blank" rel="noopener">Chính sách bảo mật</a>. Cần hỏi ngay, anh/chị gọi <a href="tel:${esc(SITE.hotlineRaw)}" style="font-weight:700;white-space:nowrap">${esc(SITE.hotline)}</a> hoặc <a href="${esc(SITE.zalo)}" target="_blank" rel="noopener" style="font-weight:700;white-space:nowrap">nhắn Zalo</a>.</p>
      </form>
    </div>
  </div>
</section>`;

function renderProjectDetail(p, d) {
  let h = "";
  const ten = d.tenHien || p.name;   // tenHien: tên ở tiêu đề, dùng khi cần dấu cách không ngắt dòng
  const neo = (id) => ((d.mucLuc || []).some((m) => m.id === id) ? id : "");   // chỉ đặt id khi mục lục có trỏ tới
  const tq = d.tongQuan || {};
  if ((tq.thongSo || []).length || tq.intro) {
    h += dSec("Thông số " + ten, d.capNhat ? "Cập nhật " + d.capNhat.split("-").reverse().join("/") : "");
    h += dIntro(tq.intro);
    if ((tq.chiSo || []).length) h += `<div class="grid mt-3" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:10px;overflow:hidden">${tq.chiSo.map((c) => `<div style="background:var(--white);padding:1rem 1.15rem"><div style="font-size:.72rem;color:var(--muted)">${esc(c.label)}</div><div style="font-family:var(--head);font-weight:800;font-size:1.15rem;margin-top:2px">${esc(c.value)}</div>${c.note ? `<div style="font-size:.74rem;color:var(--muted);margin-top:2px">${esc(c.note)}</div>` : ""}</div>`).join("")}</div>`;
    h += dTable(tq.thongSo);
  }
  const mb = d.dotMoBan;
  if (mb && mb.title) {
    h += dSec("Đợt mở bán hiện tại", mb.capNhat);
    h += `<h3 class="mt-2" style="font-size:1.1rem">${esc(mb.title)}</h3>`;
    h += dIntro(mb.subtitle);
    if ((mb.gioHang || []).length) h += dGems(mb.gioHang);
    if ((mb.lyDo || []).length) h += dCards(mb.lyDo);
    if ((mb.chinhSach || []).length) h += dTable(mb.chinhSach);
  }
  const td = d.tienDo;
  if (td && ((td.moc || []).length || td.intro)) {
    h += dSec("Tiến độ xây dựng", td.capNhat, neo("tien-do"));
    h += dIntro(td.intro);
    h += dTable(td.moc);
    h += dImg(td.image, `Tiến độ ${p.name}`);
    h += dNote(td.note);
  }
  const vt = d.viTri;
  if (vt && (vt.intro || (vt.khoangCach || []).length)) {
    h += dSec("Vị trí & kết nối", "", neo("vi-tri"));
    h += dIntro(vt.intro);
    h += dImg(vt.image, `Bản đồ vị trí ${p.name}`);
    h += dTable(vt.khoangCach);
    h += dNote(vt.note);
    if ((vt.diem || []).length) h += dCards(vt.diem);
  }
  const ti = d.tienIch;
  if (ti && (ti.items || []).length) {
    h += dSec(ti.tieuDe || "Tiện ích theo công bố của chủ đầu tư");
    h += dIntro(ti.intro);
    h += dGems(ti.items);
  }
  const gb = d.giaBan;
  if (gb && (gb.loai || []).length) {
    h += dSec("Giá bán tham khảo", gb.capNhat);
    h += dIntro(gb.intro);
    h += `<div class="mt-3" style="overflow-x:auto;border:1px solid var(--line);border-radius:10px"><table style="width:100%;border-collapse:collapse;min-width:560px"><thead><tr>${["Loại căn", "Diện tích", "Giá tham khảo", "Thanh toán"].map((x) => `<th style="text-align:left;padding:.7rem 1rem;background:var(--paper);font-family:var(--head);font-size:.85rem">${x}</th>`).join("")}</tr></thead><tbody>${gb.loai.map((l) => `<tr>${[l.name, l.dienTich, l.gia, l.thanhToan].map((x) => `<td style="padding:.65rem 1rem;border-top:1px solid var(--line-soft);font-size:.92rem">${mdB(x || "—")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    h += dNote(gb.note);
  }
  const mbg = d.matBang;
  if (mbg && (mbg.intro || mbg.image)) {
    h += dSec(mbg.tieuDe || "Mặt bằng dự án", "", neo("mat-bang"));
    h += dIntro(mbg.intro);
    h += dImg(mbg.image, `Mặt bằng ${p.name}`);
    if ((mbg.diem || []).length) h += dGems(mbg.diem);
  }
  if ((d.loaiCan || []).length) {
    h += dSec("Các loại căn");
    h += `<div class="mt-3" style="display:grid;gap:.8rem">${d.loaiCan.map((l) => `<div style="background:var(--white);border:1px solid var(--line-soft);border-radius:12px;padding:1rem 1.15rem"><div style="display:flex;gap:.6rem;align-items:center;flex-wrap:wrap"><b style="font-family:var(--head)">${esc(l.name || "")}</b>${l.dienTich ? `<span class="pill">${esc(l.dienTich)}</span>` : ""}</div>${l.text ? `<p style="margin-top:.45rem;font-size:.92rem;line-height:1.7;color:var(--ink-soft)">${mdB(l.text)}</p>` : ""}</div>`).join("")}</div>`;
  }
  /* Mục riêng của từng dự án (giá, điều kiện mua, cách nộp hồ sơ…). id để đặt link nhảy: [giá](#gia) */
  for (const m of d.mucRieng || []) {
    h += dSec(m.title, m.nhan, m.id);
    h += dIntro(m.intro);
    h += dTable(m.bang, "var(--ink-soft)");
    if ((m.the || []).length) h += dCards(m.the, m.rongThe);   // rongThe: bề rộng tối thiểu của thẻ (px), 300 thì máy tính xếp 3 cột
    if ((m.diem || []).length) h += dGems(m.diem);
    h += dNote(m.note, "var(--ink-soft)");
  }
  if (d.diemNoiBat && (d.diemNoiBat.items || []).length) {
    h += dSec("Điểm đáng cân nhắc");
    h += dIntro(d.diemNoiBat.intro);
    h += dCards(d.diemNoiBat.items);
  }
  if (d.songODay && (d.songODay.items || []).length) {
    h += dSec("Sống ở đây thế nào?");
    h += dIntro(d.songODay.intro);
    h += dCards(d.songODay.items);
  }
  const pl = d.phapLy;
  if (pl && (pl.items || []).length) {
    h += dSec("Pháp lý dự án", "", neo("phap-ly"));
    h += dIntro(pl.intro);
    h += `<ul class="mt-3" style="list-style:none;display:grid;gap:.5rem">${pl.items.map((x) => `<li style="display:flex;gap:.55rem;align-items:baseline"><span style="color:#1E7A3C;font-weight:800;flex:none">✓</span><span style="font-size:.94rem">${mdB(String(x))}</span></li>`).join("")}</ul>`;
    h += pl.note ? `<div class="mt-3" style="border:1px solid rgba(199,0,24,.2);background:rgba(199,0,24,.04);border-radius:10px;padding:.85rem 1.05rem;font-size:.9rem;max-width:78ch">${mdB(pl.note)}</div>` : "";
  }
  const cdt = d.chuDauTu;
  if (cdt && (cdt.text || cdt.ten)) {
    h += dSec("Về chủ đầu tư");
    if (cdt.ten) h += `<h3 class="mt-2" style="font-size:1.05rem">${esc(cdt.ten)}</h3>`;
    h += dIntro(cdt.text);
    if ((cdt.daBanGiao || []).length) h += `<div class="mt-2" style="display:flex;gap:.45rem;flex-wrap:wrap">${cdt.daBanGiao.map((x) => `<span class="pill">Đã bàn giao: ${esc(x)}</span>`).join("")}</div>`;
  }
  if ((d.faq || []).length) {
    h += dSec("Hỏi nhanh về " + ten, "", neo("hoi-nhanh"));
    h += `<div class="mt-3" style="display:grid;gap:.6rem;max-width:82ch">${d.faq.map((f) => `<details style="background:var(--white);border:1px solid var(--line-soft);border-radius:12px;padding:.85rem 1.1rem"><summary style="font-family:var(--head);font-weight:700;cursor:pointer">${esc(f.q)}</summary><p style="margin-top:.55rem;line-height:1.75;color:var(--ink-soft);font-size:.94rem">${mdB(f.a)}</p></details>`).join("")}</div>`;
  }
  if ((d.nguon || []).length) {
    h += `<p class="mt-3" style="font-size:.88rem;line-height:1.8;color:var(--ink-soft);max-width:90ch">Nguồn: ${d.nguon.map((n) => (/^https:\/\//.test(n.url || "")
      ? `<a href="${esc(n.url)}" target="_blank" rel="noopener" style="text-decoration:underline;text-underline-offset:3px">${esc(n.ten)}</a>` : esc(n.ten))).join("; ")}.</p>`;
  }
  return h;
}
fs.mkdirSync(path.join(ROOT, "du-an"), { recursive: true });
let projectPages = 0;
for (const p of PROJECTS) {
  const url = `/du-an/${p.id}.html`;
  const canonical = SITE_URL + url;
  const cover = absUrl(resolveImg(p.cover, 1400));
  const crumbs = [{ label: "Trang chủ", href: "/index.html" }, { label: "Dự án", href: "/du-an.html" }, { label: p.name }];
  const detail = loadDetail(p.id);
  const thongTin = laDuAnThongTin(p);
  const lienQuan = (detail && detail.lienQuan) || {};   // {tieuDe, ids}: chọn tay dự án ở cuối trang
  const chonTay = (lienQuan.ids || []).map((id) => PROJECTS.find((x) => x.id === id)).filter(Boolean);
  const related = chonTay.length ? chonTay : PROJECTS.filter((x) => x.id !== p.id && x.area === p.area).slice(0, 3);
  const relatedFinal = related.length ? related : PROJECTS.filter((x) => x.id !== p.id).slice(0, 3);
  const detailHtml = detail ? renderProjectDetail(p, detail) : "";
  /* Nút "Xem bản đồ 3D" ở đầu trang: bật khi <id>.json có banDo3D.url (chỉ nhận đường dẫn nội bộ /…).
     Bản 3D nặng nằm ở repo paceland-3d (GitHub Pages); trang /3d/<slug>.html trên site chỉ nhúng lại. */
  const map3d = detail && detail.banDo3D && /^\/[^/]/.test(detail.banDo3D.url || "") ? detail.banDo3D : null;
  const faqLd = detail && (detail.faq || []).length ? {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: detail.faq.map((f) => ({ "@type": "Question", name: stripTags(f.q), acceptedAnswer: { "@type": "Answer", text: mdPlain(f.a) } })),
  } : null;

  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: stripTags(p.short),
    image: (p.gallery || [p.cover]).map((g) => absUrl(resolveImg(g, 1200))),
    brand: { "@type": "Organization", name: p.developer },
    category: `Căn hộ ${p.segment} · ${p.location}`,
    url: canonical,
    ...(p.priceValue
      ? { offers: { "@type": "AggregateOffer", priceCurrency: "VND", lowPrice: Math.round(p.priceValue * 1e9), availability: "https://schema.org/InStock", seller: { "@id": SITE_URL + "/#organization" } } }
      : {}),
  };

  /* Dự án chỉ đưa thông tin: mô tả là một địa điểm, không phải món hàng PaceLand bán (Product có seller) */
  const dd = (detail && detail.diaDiem) || {};
  const placeLd = {
    "@context": "https://schema.org",
    "@type": "ApartmentComplex",
    name: dd.ten || p.name,
    ...((dd.tenKhac || []).length ? { alternateName: dd.tenKhac } : {}),
    description: stripTags(p.short),
    image: cover,
    url: canonical,
    ...(map3d ? { hasMap: SITE_URL + map3d.url } : {}),
    ...(dd.soCan ? { numberOfAccommodationUnits: { "@type": "QuantitativeValue", value: dd.soCan } } : {}),
    ...(dd.lat && dd.lon ? { geo: { "@type": "GeoCoordinates", latitude: dd.lat, longitude: dd.lon } } : {}),
    address: { "@type": "PostalAddress", ...(dd.duong ? { streetAddress: dd.duong } : {}), addressLocality: "TP. Hồ Chí Minh", addressCountry: "VN" },
  };
  const seo = (detail && detail.seo) || {};
  /* Mô tả viết tay dùng {gia} thay cho con số: giá lấy từ priceText, nên đổi giá ở data.js (hay trong admin) là mô tả đổi theo */
  const giaGon = p.priceText.replace(/\s*\([^)]*\)/g, "").replace(/[~≈]\s*/g, "khoảng ").replace("tr/m²", "triệu/m²").replace(/^Từ/, "từ");
  /* Ảnh khi gửi link (Zalo, Facebook): anhChiaSe là ảnh 1200×630 có tên dự án, không có thì dùng ảnh bìa */
  const anhGui = seo.anhChiaSe ? { url: seo.anhChiaSe, alt: seo.altChiaSe || "", co: [1200, 630] } : null;
  const keuGoi = (detail && detail.keuGoi) || (thongTin ? { tieuDe: `Theo dõi thông tin ${p.name}`, moTa: "PaceLand cập nhật khi chủ đầu tư công bố thông tin mới." } : null);
  const coForm = !!(keuGoi && keuGoi.form);

  const specs = [
    ["Vị trí", p.location], ["Chủ đầu tư", p.developer], ["Loại hình", p.type + " · " + p.segment],
    ["Giá", p.priceText], ["Diện tích", p.size], [thongTin ? "Sản phẩm" : "Phòng ngủ", p.beds], ["Bàn giao", p.handover], ["Trạng thái", p.status],
  ];

  const bodyMain = `
<article class="section section--ivory" style="padding-top:calc(var(--header-h) + clamp(24px,4vw,48px))">
  <div class="container">
    ${breadcrumbNav(crumbs)}
    <span class="eyebrow">${esc(p.status)}${p.badge ? " · " + esc(p.badge) : ""}</span>
    <h1 class="mt-1" style="font-size:clamp(2rem,4.5vw,3.2rem);line-height:1.1">${esc((detail && detail.tenHien) || p.name)}</h1>
    <p class="lead mt-2" style="max-width:64ch">${esc(p.short)}</p>
    ${map3d ? `<div class="mt-3"${coForm ? ' style="display:flex;flex-wrap:wrap;gap:.7rem"' : ""}><a class="btn" href="${esc(map3d.url)}">${esc(map3d.label || "Xem bản đồ 3D")} <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></a>${coForm ? ` <a class="btn btn--ghost" href="#nhan-tin">${esc(keuGoi.nut || "Nhận tin")}</a>` : ""}</div>` : ""}
    <figure class="mt-3" style="border-radius:12px;overflow:hidden;box-shadow:var(--shadow)"><img src="${srcGoc(resolveImg(p.cover, 1600))}" alt="${esc(seo.anhAlt || p.name)}" style="width:100%"></figure>
${detail && detail.mucLuc ? "    " + dMucLuc(detail.mucLuc) + "\n" : ""}
    <div class="grid mt-4" style="grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:10px;overflow:hidden">
      ${specs.map(([l, v]) => `<div style="background:var(--paper);padding:1rem 1.15rem"><div style="font-size:.72rem;color:var(--muted)">${esc(l)}</div><div style="font-family:var(--head);font-weight:700;margin-top:2px">${esc(v)}</div></div>`).join("")}
    </div>

    <div class="mt-4" style="max-width:78ch;font-size:1.02rem;line-height:1.85">
      ${(p.description || []).map((d) => `<p style="margin-bottom:1rem">${esc(d)}</p>`).join("")}
    </div>

    ${!(detail && detail.tienIch) ? `<h2 class="mt-4" style="font-size:1.3rem">Tiện ích nổi bật</h2>
    <ul class="mt-2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:.6rem 1.4rem;list-style:none">
      ${(p.amenities || []).map((a) => `<li style="display:flex;gap:.55rem;align-items:center"><span class="gem gem--sm"></span>${esc(a)}</li>`).join("")}
    </ul>` : ""}

    ${(p.zones || []).length ? `<h2 class="mt-4" style="font-size:1.3rem">Các phân khu ${esc(p.name)}</h2>
    <div class="zone-grid mt-2">${p.zones.map((z) => zoneCard(z, p.name, p.id)).join("")}</div>
    ${p.zonesNote ? `<p class="zone-note">${esc(p.zonesNote)}</p>` : ""}` : ""}

    ${(p.gallery || []).length > 1 ? `<div class="grid cols-3 mt-4">${p.gallery.slice(0, 3).map((g) => `<img src="${srcGoc(resolveImg(g, 900))}" alt="${esc(p.name)}" loading="lazy" style="border-radius:10px;aspect-ratio:4/3;object-fit:cover;width:100%">`).join("")}</div>` : ""}
    ${detailHtml}
  </div>
</article>
${coForm ? formNhanTin(p, keuGoi) : keuGoi ? ctaBand(esc(keuGoi.tieuDe), keuGoi) : ctaBand(`Quan tâm ${esc(p.name)}? Nhận giỏ hàng & chính sách hôm nay`)}
<section class="section section--tight section--paper">
  <div class="container">
    <div class="facet-rule" style="margin-bottom:clamp(20px,3vw,32px)">${esc(lienQuan.tieuDe || "Dự án cùng khu vực")}</div>
    <div class="card-grid">${absolutize(relatedFinal.map(renderProjectCard).join(""))}</div>
  </div>
</section>`;

  const html = pageShell({
    title: seo.title || `${p.name} — ${p.location} | ${p.priceText} | PaceLand`,
    desc: (seo.desc || "").replace("{gia}", giaGon) || stripTags(p.short) + ` ${p.type} ${p.segment.toLowerCase()}, ${p.size}, ${p.beds}, bàn giao ${p.handover}. Giá ${p.priceText.toLowerCase()}.`,
    canonical,
    robots: "index, follow, max-image-preview:large",
    ogImage: anhGui ? anhGui.url : cover,
    ogType: "website",
    ldTags: [ldTag("pl-ld-org", ORG_LD), thongTin ? ldTag("pl-ld-place", placeLd) : ldTag("pl-ld-product", productLd), ldTag("pl-ld-breadcrumb", breadcrumbLd(crumbs)), ...(faqLd ? [ldTag("pl-ld-faq", faqLd)] : [])],
    bodyMain,
    ogImageAlt: anhGui ? anhGui.alt : seo.anhAlt || "",
    ogImageSize: anhGui ? anhGui.co : seo.anhCo || null,
  });
  fs.writeFileSync(path.join(ROOT, "du-an", `${p.id}.html`), html);
  projectPages++;
}

/* ---------- 3b. Trang thương hiệu cá nhân CHUYÊN VIÊN ---------- */
fs.mkdirSync(path.join(ROOT, "chuyen-vien"), { recursive: true });
const activePartners = (PARTNERS || []).filter((p) => p.status === "active" && p.id);
let profilePages = 0;
for (const cv of activePartners) {
  const url = `/chuyen-vien/${cv.id}.html`;
  const canonical = SITE_URL + url;
  const photoSrc = cv.photo || "assets/img/media/avatar-chuyen-vien.svg";
  const photoIsVector = /\.svg$/i.test(photoSrc);
  const photo = photoIsVector ? absUrl("assets/img/og-image.jpg") : absUrl(resolveImg(photoSrc, 800));
  const crumbs = [{ label: "Trang chủ", href: "/index.html" }, { label: "Chứng nhận Đối tác", href: "/chung-nhan-doi-tac.html" }, { label: cv.name }];
  const sameAs = [cv.website, cv.facebook, cv.linkedin].filter(Boolean);
  const tel = cv.phone || SITE.hotline;
  const telRaw = String(tel).replace(/[^0-9+]/g, "");

  const personLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: cv.name,
    jobTitle: cv.role,
    identifier: cv.code,
    url: canonical,
    worksFor: { "@type": "RealEstateAgent", name: "PaceLand", "@id": SITE_URL + "/#organization" },
    ...(cv.photo && !photoIsVector ? { image: photo } : {}),
    ...(cv.bio ? { description: stripTags(cv.bio) } : {}),
    ...(cv.phone ? { telephone: cv.phone } : {}),
    ...(cv.area ? { areaServed: cv.area } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };

  const featured = PROJECTS.slice(0, 3);
  const bodyMain = `
<article class="section section--ivory" style="padding-top:calc(var(--header-h) + clamp(24px,4vw,48px))">
  <div class="container">
    ${breadcrumbNav(crumbs)}
    <div class="mt-2" style="display:grid;grid-template-columns:minmax(180px,260px) 1fr;gap:clamp(1.2rem,3vw,2.4rem);align-items:start">
      <figure style="border-radius:14px;overflow:hidden;box-shadow:var(--shadow);aspect-ratio:3/4"><img src="/${esc(resolveImg(photoSrc, 700))}" alt="${esc(cv.name)} — ${esc(cv.role)} PaceLand" style="width:100%;height:100%;object-fit:cover"></figure>
      <div>
        <span class="eyebrow">${esc(cv.level || "Chuyên viên PaceLand")}</span>
        <h1 class="mt-1" style="font-size:clamp(1.9rem,4vw,2.8rem);line-height:1.12">${esc(cv.name)}</h1>
        <p class="lead" style="margin-top:.35rem">${esc(cv.role || "")}</p>
        <div class="mt-2" style="display:flex;flex-wrap:wrap;gap:.5rem">
          <a class="pill" href="/chung-nhan-doi-tac.html" title="Tra cứu chứng nhận">✓ Chứng nhận ${esc(cv.code)}</a>
          ${cv.since ? `<span class="pill">Đồng hành từ ${esc(cv.since)}</span>` : ""}
          ${cv.area ? `<span class="pill pill--gold">${esc(cv.area)}</span>` : ""}
        </div>
        ${cv.bio ? `<p class="mt-3" style="max-width:62ch;line-height:1.85">${esc(cv.bio)}</p>` : ""}
        ${(cv.achievements || []).length ? `<ul class="mt-2" style="list-style:none;display:grid;gap:.45rem">${cv.achievements.map((a) => `<li style="display:flex;gap:.5rem;align-items:baseline"><span class="gem gem--sm"></span>${esc(a)}</li>`).join("")}</ul>` : ""}
        <div class="mt-3" style="display:flex;flex-wrap:wrap;gap:.7rem">
          <a class="btn" href="tel:${esc(telRaw)}">Gọi ${esc(tel)}</a>
          <a class="btn btn--ghost" href="${esc(cv.zalo || SITE.zalo)}" target="_blank" rel="noopener">Nhắn Zalo</a>
          ${cv.website ? `<a class="btn btn--ghost" href="${esc(cv.website)}" target="_blank" rel="noopener">Website cá nhân ↗</a>` : ""}
          <a class="btn btn--ghost" href="/lien-he.html">Đặt lịch tư vấn</a>
        </div>
        <p class="mt-2" style="font-size:.82rem;color:var(--muted)">Xác minh người thật: nhập mã <b>${esc(cv.code)}</b> tại trang <a href="/chung-nhan-doi-tac.html" style="color:var(--red)">Chứng nhận Đối tác</a> — cơ chế chống mạo danh của PaceLand.</p>
        <p class="mt-1" style="font-size:.82rem;color:var(--muted)">Muốn trở thành chuyên viên được chứng nhận? <a href="/tuyen-dung.html" style="color:var(--red)">Xem vị trí PaceLand đang tuyển</a>.</p>
      </div>
    </div>
  </div>
</article>
${ctaBand(`Cần ${esc(cv.name)} tư vấn danh mục phù hợp? Kết nối ngay hôm nay`)}
<section class="section section--tight section--paper">
  <div class="container">
    <div class="facet-rule" style="margin-bottom:clamp(20px,3vw,32px)">Giỏ hàng PaceLand đang phân phối</div>
    <div class="card-grid">${absolutize(featured.map(renderProjectCard).join(""))}</div>
  </div>
</section>`;

  const html = pageShell({
    title: `${cv.name} — ${cv.role} | Chuyên viên PaceLand`,
    desc: (cv.bio ? stripTags(cv.bio) + " " : "") + `${cv.name} — ${cv.role} tại PaceLand, mã chứng nhận ${cv.code}. Tư vấn bất động sản cao cấp TP.HCM.`,
    canonical,
    ogImage: photo,
    ogType: "profile",
    ldTags: [ldTag("pl-ld-org", ORG_LD), ldTag("pl-ld-person", personLd), ldTag("pl-ld-breadcrumb", breadcrumbLd(crumbs))],
    bodyMain,
  });
  fs.writeFileSync(path.join(ROOT, "chuyen-vien", `${cv.id}.html`), html);
  profilePages++;
}

/* ---------- 4. Bơm nội dung tĩnh vào các trang danh sách ---------- */
function patchFile(rel, fn) {
  const f = path.join(ROOT, rel);
  let html = fs.readFileSync(f, "utf8");
  html = fn(html);
  fs.writeFileSync(f, html);
  console.log(`  ✓ ${rel}`);
}

console.log("Bơm nội dung tĩnh:");

patchFile("index.html", (h) => {
  let feat = PROJECTS.filter((p) => p.offmarket || p.badge === "Biên lợi nhuận cao").slice(0, 6);
  if (feat.length < 6) feat = PROJECTS.slice(0, 6);

  /* Hero: đồng bộ slide tĩnh với HERO_SLIDES thật — tránh nháy ảnh cũ trước khi JS thay slide */
  const HS = W.HERO_SLIDES || [];
  if (HS.length) {
    const su = (u) => esc(String(u).replace(/'/g, "%27"));
    h = h.replace(/<!-- Background slides -->[\s\S]*?<!-- Content overlay -->/,
      `<!-- Background slides -->\n    <div class="hs-slides" aria-hidden="true">\n` +
      HS.map((s, i) => `      <div class="hs-slide${i === 0 ? " active" : ""}" style="background-image:url('${su(s.img)}')"></div>`).join("\n") +
      `\n    </div>\n\n    <!-- Content overlay -->`);
    h = h.replace(/(<div class="hs-captions"[^>]*>)[\s\S]*?(<\/div>)/,
      `$1\n` + HS.map((s, i) => `          <span class="hs-cap${i === 0 ? " active" : ""}">${esc(s.caption || "")}</span>`).join("\n") + `\n        $2`);
    h = h.replace(/(<div class="hs-progress"[^>]*>)[\s\S]*?(<\/div>)/,
      `$1\n` + HS.map((_, i) => `          <button class="hs-prog${i === 0 ? " active" : ""}" role="tab" aria-label="Slide ${i + 1}"></button>`).join("\n") + `\n        $2`);
    /* Preload slide đầu — hero hiện tức thì */
    const preloadTag = `<link rel="preload" as="image" href="${su(HS[0].img)}" id="pl-hero-preload">`;
    h = h.includes('id="pl-hero-preload"')
      ? h.replace(/<link rel="preload" as="image"[^>]*id="pl-hero-preload">/, preloadTag)
      : h.replace("</head>", `${preloadTag}\n</head>`);
    /* Xuất hero-slides.json — runtime fetch có dữ liệu thật thay vì 404 */
    fs.mkdirSync(path.join(ROOT, "assets", "data"), { recursive: true });
    fs.writeFileSync(path.join(ROOT, "assets", "data", "hero-slides.json"), JSON.stringify(HS, null, 2));
  }

  h = upsertLd(h, "pl-ld-org", ldTag("pl-ld-org", ORG_LD));
  h = upsertLd(h, "pl-ld-website", ldTag("pl-ld-website", WEBSITE_LD));
  h = inject(h, "featured", '<div class="card-grid" id="featuredProjects"></div>', absolutize(feat.map(renderProjectCard).join("")));
  h = inject(h, "latest", '<div class="grid cols-3" id="latestPosts"></div>', absolutize(POSTS.slice(0, 3).map((p) => renderPostCard(p, false)).join("")));
  return h;
});

patchFile("du-an.html", (h) => {
  h = upsertLd(h, "pl-ld-org", ldTag("pl-ld-org", ORG_LD));
  const listLd = { "@context": "https://schema.org", "@type": "ItemList", name: "Dự án căn hộ cao cấp TP.HCM — PaceLand", itemListElement: PROJECTS.filter((p) => !laDuAnThongTin(p)).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: `${SITE_URL}/du-an/${p.id}.html` })) };
  h = upsertLd(h, "pl-ld-projects", ldTag("pl-ld-projects", listLd));
  h = inject(h, "projects", '<div class="card-grid" id="projectGrid"></div>', absolutize(PROJECTS.map(renderProjectCard).join("")));
  return h;
});

patchFile("goc-nhin.html", (h) => {
  h = upsertLd(h, "pl-ld-org", ldTag("pl-ld-org", ORG_LD));
  h = inject(h, "postfeat", '<div id="postFeatured" class="reveal" style="margin-bottom:clamp(28px,4vw,48px)"></div>', absolutize(renderPostCard(POSTS[0], true)));
  h = inject(h, "postgrid", '<div class="grid cols-3" id="postGrid"></div>', absolutize(POSTS.slice(1).map((p) => renderPostCard(p, false)).join("")));
  return h;
});

patchFile("faq.html", (h) => {
  h = upsertLd(h, "pl-ld-org", ldTag("pl-ld-org", ORG_LD));
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.flatMap((g) => g.items.map((it) => ({ "@type": "Question", name: stripTags(it.q), acceptedAnswer: { "@type": "Answer", text: stripTags(it.a) } }))),
  };
  h = upsertLd(h, "pl-ld-faq", ldTag("pl-ld-faq", faqLd));
  const faqHtml = FAQS.map((g) =>
    `<div class="faq-group-title">${g.group}</div>` +
    g.items.map((it) =>
      `<div class="faq-item"><button class="faq-q" type="button"><span>${it.q}</span><span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></span></button><div class="faq-a"><div class="faq-a-inner">${it.a}</div></div></div>`
    ).join("")
  ).join("");
  h = inject(h, "faq", '<div class="faq-list reveal" id="faqList"></div>', faqHtml);
  return h;
});

patchFile("chung-nhan-doi-tac.html", (h) => {
  const active = (PARTNERS || []).filter((p) => p.status === "active");
  h = upsertLd(h, "pl-ld-org", ldTag("pl-ld-org", ORG_LD));
  const peopleLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Đối tác & Cố vấn được chứng nhận — PaceLand",
    itemListElement: active.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Person",
        name: p.name,
        jobTitle: p.role,
        identifier: p.code,
        ...(p.id ? { url: `${SITE_URL}/chuyen-vien/${p.id}.html` } : {}),
        worksFor: { "@id": SITE_URL + "/#organization" },
        ...(p.photo && !/.svg$/i.test(p.photo) ? { image: absUrl(resolveImg(p.photo, 400)) } : {}),
        ...(p.bio ? { description: stripTags(p.bio) } : {}),
      },
    })),
  };
  h = upsertLd(h, "pl-ld-partners", ldTag("pl-ld-partners", peopleLd));
  /* 2 nhóm: Ban lãnh đạo (grid) · còn lại (slider) — phải khớp logic partners.js */
  const isBod = (p) => String(p.level || "").trim().toLowerCase() === "ban lãnh đạo";
  const bod = active.filter(isBod);
  const agents = active.filter((p) => !isBod(p));
  const emptyMsg = '<p style="color:var(--muted);grid-column:1/-1">Danh sách đối tác đang được cập nhật.</p>';
  h = inject(h, "partners-bod", '<div class="partner-grid" id="partnerGridBod"></div>',
    bod.length ? absolutize(bod.map(renderPartnerCard).join("")) : emptyMsg);
  h = inject(h, "partners-agents", '<div class="partner-slider" id="partnerSlider"></div>',
    agents.length ? absolutize(agents.map(renderPartnerCard).join("")) : emptyMsg);
  return h;
});

/* ---------- 3b-bis. TRANG PHÂN KHU: /du-an/<projectId>/<zoneSlug>.html ----------
   Nội dung lấy từ assets/data/phan-khu/<slug>.json (chỉ prerender đọc, không tải về trình duyệt). */
const loadZoneData = (slug) => {
  const f = path.join(ROOT, "assets/data/phan-khu", slug + ".json");
  if (!fs.existsSync(f)) return null;
  try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { console.warn("  ! JSON phân khu lỗi:", slug, e.message); return null; }
};

function zoneForm(p, z) {
  return `<section class="section section--tight section--paper" id="dang-ky" style="margin-top:clamp(28px,4vw,48px);border-radius:14px">
  <div class="container" style="padding-inline:0">
    <div style="max-width:640px;margin-inline:auto;background:var(--white);border:1px solid var(--line-soft);border-radius:14px;padding:clamp(1.4rem,3vw,2.2rem)">
      <span class="eyebrow">Nhận thông tin ${esc(z.name)}</span>
      <h2 class="mt-1" style="font-size:clamp(1.3rem,2.6vw,1.8rem);line-height:1.25">Bảng hàng, giá theo căn và chính sách đang áp dụng</h2>
      <p class="mt-2" style="color:var(--ink-soft);font-size:.95rem">Cố vấn PaceLand gửi bảng hàng cập nhật của ${esc(z.name)} kèm sơ đồ vị trí căn, và đọc cùng anh/chị điều khoản trong hợp đồng trước khi đặt cọc.</p>
      <form data-pace-form data-lead-source="phan-khu-${esc(z.slug || "")}" class="mt-3">
        <input type="hidden" name="du_an" value="${esc(p.name + " — " + z.name)}">
        <div class="field-row two">
          <div class="form-field"><label>Họ và tên *</label><input name="name" required placeholder="Nguyễn Văn A"></div>
          <div class="form-field"><label>Số điện thoại *</label><input name="phone" type="tel" required placeholder="09xx xxx xxx"></div>
        </div>
        <div class="field-row" style="margin-top:.9rem">
          <div class="form-field"><label>Nhu cầu</label>
            <div class="select-wrap"><select name="nhu_cau" style="width:100%;height:50px;border:1px solid var(--line);border-radius:6px;padding:0 1rem;background:var(--white)">
              <option>Mua để ở / nghỉ dưỡng</option>
              <option>Đầu tư khai thác cho thuê</option>
              <option>Đầu tư chờ tăng giá</option>
              <option>Chưa xác định</option>
            </select></div>
          </div>
        </div>
        <button class="btn btn--block mt-2" type="submit">Nhận bảng hàng &amp; giá
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
        </button>
        <div class="form-success mt-2">Cảm ơn anh/chị! Cố vấn PaceLand sẽ gửi bảng hàng và gọi lại. Cần ngay? Gọi <strong>${esc(SITE.hotline)}</strong>.</div>
        <p class="form-note mt-2">Bằng việc gửi, anh/chị đồng ý để PaceLand liên hệ tư vấn theo <a href="/chinh-sach-bao-mat.html" target="_blank" rel="noopener">Chính sách bảo mật</a>.</p>
      </form>
    </div>
  </div>
</section>`;
}

function zoneFaq(items) {
  if (!(items || []).length) return "";
  return dSec("Câu hỏi thường gặp") + `<div class="pl-faq mt-2">${items.map((f) => `<details><summary>${esc(f.q)}</summary><div>${mdB(f.a)}</div></details>`).join("")}</div>`;
}

function renderZoneBody(p, z, zd, others) {
  const crumbs = [{ label: "Trang chủ", href: "/" }, { label: "Dự án", href: "/du-an.html" }, { label: p.name, href: `/du-an/${p.id}.html` }, { label: z.name }];
  const hero = zd.hero || {};
  const heroImg = hero.image || z.image || p.cover;
  const specs = (zd.specs || []).length ? zd.specs : [
    { label: "Loại hình", value: z.type }, { label: "Quy mô", value: z.size }, { label: "Giá tham khảo", value: z.price },
  ].filter((x) => x.value);
  let h = "";
  const tq = zd.tongQuan;
  if (tq && (tq.intro || (tq.diem || []).length)) {
    h += dSec("Tổng quan " + z.name, zd.capNhat ? "Cập nhật " + String(zd.capNhat).split("-").reverse().join("/") : "");
    h += dIntro(tq.intro);
    if ((tq.diem || []).length) h += dGems(tq.diem);
  }
  const tk = zd.thietKe;
  if (tk && (tk.intro || (tk.items || []).length)) {
    h += dSec(tk.title || "Thiết kế & bàn giao");
    h += dIntro(tk.intro);
    if ((tk.items || []).length) h += dCards(tk.items);
    h += dImg(tk.image, `${z.name} — ${p.name}`);
  }
  const vt = zd.viTri;
  if (vt && (vt.intro || vt.image || (vt.diem || []).length)) {
    h += dSec("Vị trí trong " + p.name);
    h += dIntro(vt.intro);
    h += dImg(vt.image, `Vị trí ${z.name} trong ${p.name}`);
    if ((vt.diem || []).length) h += dGems(vt.diem);
  }
  const ti = zd.tienIch;
  if (ti && (ti.items || []).length) {
    h += dSec(ti.title || "Tiện ích");
    h += dIntro(ti.intro);
    h += dGems(ti.items);
    h += dImg(ti.image, `Tiện ích ${z.name}`);
  }
  const gb = zd.bangGia;
  if (gb && (gb.loai || []).length) {
    h += dSec("Giá tham khảo", gb.capNhat);
    h += dIntro(gb.intro);
    h += `<div class="mt-3" style="overflow-x:auto;border:1px solid var(--line);border-radius:10px"><table style="width:100%;border-collapse:collapse;min-width:560px"><thead><tr>${["Loại sản phẩm", "Diện tích", "Giá tham khảo", "Ghi chú"].map((x) => `<th style="text-align:left;padding:.7rem 1rem;background:var(--paper);font-family:var(--head);font-size:.85rem">${x}</th>`).join("")}</tr></thead><tbody>${gb.loai.map((l) => `<tr>${[l.name, l.dienTich, l.gia, l.thanhToan].map((x) => `<td style="padding:.65rem 1rem;border-top:1px solid var(--line-soft);font-size:.92rem">${mdB(x || "—")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    h += dNote(gb.note);
  }
  const cs = zd.chinhSach;
  if (cs && (cs.items || []).length) {
    h += dSec("Chính sách bán hàng công bố", cs.capNhat);
    h += dIntro(cs.intro);
    h += dTable(cs.items);
    h += dNote(cs.note);
  }
  const td = zd.tienDo;
  if (td && (td.intro || (td.moc || []).length)) {
    h += dSec("Tiến độ", td.capNhat);
    h += dIntro(td.intro);
    h += dTable(td.moc);
    h += dNote(td.note);
  }
  if ((zd.gallery || []).length) {
    h += `<div class="grid cols-3 mt-4">${zd.gallery.map((g) => `<img src="/${esc(resolveImg(g, 900))}" alt="${esc(z.name)} — ${esc(p.name)}" loading="lazy" style="border-radius:10px;aspect-ratio:4/3;object-fit:cover;width:100%">`).join("")}</div>`;
  }
  h += zoneFaq(zd.faq);
  h += dNote(zd.luuY);

  return `<article class="section section--ivory" style="padding-top:calc(var(--header-h) + clamp(24px,4vw,48px))">
  <div class="container">
    ${breadcrumbNav(crumbs)}
    <span class="eyebrow">Phân khu ${esc(p.name)}${z.status ? " · " + esc(z.status) : ""}</span>
    <h1 class="mt-1" style="font-size:clamp(1.9rem,4.2vw,3rem);line-height:1.12">${esc(hero.title || z.name)}</h1>
    <p class="lead mt-2" style="max-width:66ch">${esc(hero.sub || z.note || "")}</p>
    ${heroImg ? `<figure class="mt-3" style="border-radius:12px;overflow:hidden;box-shadow:var(--shadow)"><img src="/${esc(resolveImg(heroImg, 1600))}" alt="${esc(z.name)} — ${esc(p.name)}" style="width:100%" fetchpriority="high"></figure>` : ""}
    ${specs.length ? `<div class="grid mt-4" style="grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:10px;overflow:hidden">${specs.map((sp) => `<div style="background:var(--paper);padding:1rem 1.15rem"><div style="font-size:.72rem;color:var(--muted)">${esc(sp.label)}</div><div style="font-family:var(--head);font-weight:700;margin-top:2px">${esc(sp.value)}</div></div>`).join("")}</div>` : ""}
    ${h}
    ${zoneForm(p, z)}
    ${others.length ? `<h2 class="mt-4" style="font-size:1.3rem">Phân khu khác tại ${esc(p.name)}</h2>
    <div class="zone-grid mt-2">${others.map((o) => zoneCard(o, p.name, p.id)).join("")}</div>` : ""}
    <p class="mt-3"><a href="/du-an/${esc(p.id)}.html" style="color:var(--red);font-weight:700">\u2190 Về tổng quan ${esc(p.name)}</a></p>
  </div>
</article>
${ctaBand(`Quan tâm ${esc(z.name)}? Nhận bảng hàng &amp; chính sách hôm nay`)}`;
}

let zonePages = 0;
for (const p of PROJECTS) {
  const zones = (p.zones || []).filter((z) => z.slug);
  if (!zones.length) continue;
  fs.mkdirSync(path.join(ROOT, "du-an", p.id), { recursive: true });
  for (const z of zones) {
    const zd = loadZoneData(z.slug);
    if (!zd) { console.warn(`  ! Thiếu dữ liệu phân khu: assets/data/phan-khu/${z.slug}.json`); continue; }
    const url = `${SITE_URL}/du-an/${p.id}/${z.slug}.html`;
    const others = (p.zones || []).filter((x) => x !== z);
    const ogImg = zd.ogImage || (zd.hero && zd.hero.image) || z.image || p.cover;
    const title = (zd.seo && zd.seo.title) || `${z.name} — ${p.name} | PaceLand`;
    const desc = (zd.seo && zd.seo.description) || stripTags(z.note || p.short);
    const crumbs = [{ label: "Trang chủ", href: "/" }, { label: "Dự án", href: "/du-an.html" }, { label: p.name, href: `/du-an/${p.id}.html` }, { label: z.name }];
    const ld = [ldTag("pl-ld-org", ORG_LD), ldTag("pl-ld-breadcrumb", breadcrumbLd(crumbs)), ldTag("pl-ld-zone", {
      "@context": "https://schema.org", "@type": "ApartmentComplex",
      name: `${z.name} — ${p.name}`, url, image: absUrl(resolveImg(ogImg, 1200)),
      description: stripTags(desc),
      address: { "@type": "PostalAddress", streetAddress: p.location, addressRegion: "TP. Hồ Chí Minh", addressCountry: "VN" },
      containedInPlace: { "@type": "Place", name: p.name, url: `${SITE_URL}/du-an/${p.id}.html` },
      broker: { "@type": "RealEstateAgent", "@id": SITE_URL + "/#organization" },
    })];
    if ((zd.faq || []).length) ld.push(ldTag("pl-ld-faq", { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: zd.faq.map((f) => ({ "@type": "Question", name: stripTags(f.q), acceptedAnswer: { "@type": "Answer", text: mdPlain(f.a) } })) }));
    fs.writeFileSync(path.join(ROOT, "du-an", p.id, `${z.slug}.html`), pageShell({
      title, desc, canonical: url, ogImage: absUrl(resolveImg(ogImg, 1200)),
      ogImageAlt: `${z.name} — ${p.name}`, ogType: "website", ldTags: ld,
      bodyMain: renderZoneBody(p, z, zd, others),
    }));
    zonePages++;
  }
}
console.log(`  ✓ ${zonePages} trang phân khu -> /du-an/<dự án>/`);

/* ---------- 3b-ter. GIỎ HÀNG DỰ ÁN: /gio-hang/<slug>.html ----------
   Nội dung lấy từ assets/data/gio-hang/<slug>.json (chỉ prerender đọc — rổ căn được
   nhúng thẳng vào trang dưới dạng <script type="application/json"> nên trình duyệt
   không phải tải thêm file nào). */
const INVENTORIES = loadInventories(ROOT);
/* Dự án sẽ mở bảng hàng sau — hiện dạng thẻ mờ trên SaleHub để đội ngũ biết lộ trình */
const GH_SOON = ["Beacon Tower — Blanca City", "Căn hộ Blanca — Blanca City"];
const GH_HEAD = `<link rel="stylesheet" href="/assets/css/gio-hang.css?v=${assetHash("assets/css/gio-hang.css")}">
`;
const GH_JS = `<script src="/assets/js/gio-hang.js?v=${assetHash("assets/js/gio-hang.js")}"></script>
`;
if (INVENTORIES.length) fs.mkdirSync(path.join(ROOT, "gio-hang"), { recursive: true });
for (const gh of INVENTORIES) {
  const url = `${SITE_URL}/gio-hang/${gh.slug}.html`;
  const ogImg = absUrl(resolveImg(gh.ogImage || gh.anh, 1200));
  const gia = khoangGia(gh.can);
  const dt = khoangDt(gh.can);
  const crumbs = [{ label: "Trang chủ", href: "/" }, { label: "SaleHub", href: "/salehub.html" }, { label: `Giỏ hàng ${gh.ten}` }];
  const ld = [ldTag("pl-ld-org", ORG_LD), ldTag("pl-ld-breadcrumb", breadcrumbLd(crumbs))];
  /* ItemList các căn đã công bố — giúp AI search trích đúng mã căn, diện tích, giá */
  if ((gh.can || []).length) {
    ld.push(ldTag("pl-ld-units", {
      "@context": "https://schema.org", "@type": "ItemList",
      name: `Bảng hàng ${gh.ten}`, numberOfItems: gh.can.length, itemListOrder: "https://schema.org/ItemListOrderAscending",
      itemListElement: gh.can.map((c, i) => ({
        "@type": "ListItem", position: i + 1,
        item: {
          "@type": "Apartment", name: `${gh.ten} — căn ${c.ma}`, identifier: c.ma,
          floorSize: { "@type": "QuantitativeValue", value: c.dt, unitCode: "MTK" },
          numberOfRooms: /studio/i.test(c.loai || "") ? 0 : parseInt(c.loai, 10) || undefined,
          containedInPlace: { "@type": "ApartmentComplex", name: gh.duAn || gh.ten },
        },
      })),
    }));
  }
  if (gia) {
    ld.push(ldTag("pl-ld-offer", {
      "@context": "https://schema.org", "@type": "AggregateOffer", url,
      priceCurrency: "VND", lowPrice: Math.round(gia.min * 1e9), highPrice: Math.round(gia.max * 1e9),
      offerCount: (gh.can || []).length,
      itemOffered: { "@type": "ApartmentComplex", name: `${gh.ten} — ${gh.duAn || ""}`.trim(), url: absUrl(gh.trangDuAn || "/") },
      seller: { "@type": "RealEstateAgent", "@id": SITE_URL + "/#organization" },
    }));
  }
  if ((gh.faq || []).length) {
    ld.push(ldTag("pl-ld-faq", { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: gh.faq.map((f) => ({ "@type": "Question", name: stripTags(f.q), acceptedAnswer: { "@type": "Answer", text: mdPlain(f.a) } })) }));
  }
  const desc = (gh.seo && gh.seo.description) || stripTags(gh.tomTat);
  fs.writeFileSync(path.join(ROOT, "gio-hang", `${gh.slug}.html`), pageShell({
    title: (gh.seo && gh.seo.title) || `Giỏ hàng ${gh.ten} — bảng hàng & giá căn | PaceLand`,
    desc, canonical: url, ogImage: ogImg, ogImageAlt: `Giỏ hàng ${gh.ten}`, ogType: "website", ldTags: ld,
    extraHead: GH_HEAD, extraScripts: GH_JS, bodyClass: "gio-hang",
    bodyMain: renderInventoryBody(gh, { resolveImg, breadcrumbNav, ctaBand }),
  }));
}
console.log(`  ✓ ${INVENTORIES.length} trang giỏ hàng -> /gio-hang/`);

/* ---------- 3c. RECRUITMENT SYSTEM: /tuyen-dung.html + /tuyen-dung/<slug>.html ----------
   Nội dung: JOBS + CAREERS (data.js) · Component: tools/careers-render.mjs
   Vị trí status "closed": vẫn sinh trang (tránh soft-404) nhưng noindex, bỏ JobPosting, rời sitemap. */
fs.mkdirSync(path.join(ROOT, "tuyen-dung"), { recursive: true });
const CR_HEAD = `<link rel="stylesheet" href="/assets/css/careers.css?v=${assetHash("assets/css/careers.css")}">\n`;
const CR_JS = `<script src="/assets/js/careers.js?v=${assetHash("assets/js/careers.js")}"></script>\n`;
const crCtx = buildContext({ SITE, PROJECTS, POSTS, PARTNERS, JOBS, CAREERS });
const crOpen = openJobs(JOBS);
let jobPages = 0;
/* Trang mồ côi: file còn trong /tuyen-dung/ nhưng vị trí đã bị xoá khỏi JOBS -> sinh lại dạng "đã ngừng tuyển"
   (giữ URL, noindex, bỏ JobPosting) thay vì để nguyên bản cũ còn schema tuyển dụng */
const crIds = new Set(JOBS.map((j) => j.id));
const crOrphans = fs.readdirSync(path.join(ROOT, "tuyen-dung"))
  .filter((f) => f.endsWith(".html") && f !== "index.html" && !crIds.has(f.slice(0, -5)))
  .map((f) => {
    const old = fs.readFileSync(path.join(ROOT, "tuyen-dung", f), "utf8");
    const t = (/data-job-title="([^"]+)"/.exec(old) || [])[1] || f.slice(0, -5).replace(/-/g, " ");
    const title = t.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
    return { id: f.slice(0, -5), title, shortTitle: title, status: "closed" };
  });
for (const j of [...JOBS, ...crOrphans]) {
  const page = renderJobPage({ j, C: CAREERS, ctx: crCtx, JOBS, PROJECTS, SITE_URL, root: ROOT });
  const crumbs = [{ label: "Trang chủ", href: "/" }, { label: "Tuyển dụng", href: "/tuyen-dung.html" }, { label: j.shortTitle || j.title }];
  const ld = [ldTag("pl-ld-org", ORG_LD), ldTag("pl-ld-breadcrumb", breadcrumbLd(crumbs))];
  if (!page.closed) {
    ld.push(ldTag("pl-ld-job", jobPostingLd(j, { SITE_URL, ORG_LD, ctx: crCtx })));
    if ((j.faq || []).length) ld.push(ldTag("pl-ld-faq", faqLd(j.faq, crCtx)));
  }
  const hasOg = !!(j.ogImage && fs.existsSync(path.join(ROOT, j.ogImage)));
  const html = pageShell({
    title: page.title, desc: page.desc, canonical: page.url,
    ogImage: absUrl(hasOg ? j.ogImage : (j.poster || "assets/img/og-image.jpg")),
    ogImageSize: hasOg ? [1200, 630] : null,
    ogImageAlt: page.closed ? `PaceLand Careers — ${j.title}` : `PaceLand Careers — tuyển ${j.count} ${j.title}, ${j.location}`,
    ogType: "website", ldTags: ld, bodyMain: page.body,
    bodyClass: "careers no-chat", extraHead: CR_HEAD, extraScripts: CR_JS,
    robots: page.closed ? "noindex, follow" : "index, follow",
  });
  fs.writeFileSync(path.join(ROOT, "tuyen-dung", `${j.id}.html`), html);
  jobPages++;
}
{
  const hub = renderCareersHub({ C: CAREERS, ctx: crCtx, JOBS, PROJECTS, root: ROOT });
  const crumbs = [{ label: "Trang chủ", href: "/" }, { label: "Tuyển dụng" }];
  const ld = [ldTag("pl-ld-org", ORG_LD), ldTag("pl-ld-breadcrumb", breadcrumbLd(crumbs))];
  if (crOpen.length) ld.push(ldTag("pl-ld-jobs", itemListLd(crOpen, SITE_URL)));
  if ((CAREERS.faq || []).length) ld.push(ldTag("pl-ld-faq", faqLd(CAREERS.faq, crCtx)));
  const hubOg = !!(CAREERS.ogImage && fs.existsSync(path.join(ROOT, CAREERS.ogImage)));
  const og = hubOg ? CAREERS.ogImage : "assets/img/tuyen-dung/tong-hop.jpg";
  fs.writeFileSync(path.join(ROOT, "tuyen-dung.html"), pageShell({
    title: hub.title, desc: hub.desc, canonical: SITE_URL + "/tuyen-dung.html",
    ogImage: absUrl(og), ogImageSize: hubOg ? [1200, 630] : null, ogImageAlt: "PaceLand Careers — Xây sự nghiệp. Không chỉ tìm việc.",
    ogType: "website", ldTags: ld, bodyMain: hub.body,
    bodyClass: "careers no-chat", extraHead: CR_HEAD, extraScripts: CR_JS,
  }));
  console.log(`  ✓ tuyen-dung.html (hub) + ${jobPages} trang vị trí${crOrphans.length ? ` (${crOrphans.length} trang mồ côi -> "đã ngừng tuyển")` : ""}`);
}
/* llms.txt: khối "Tuyển dụng" sinh từ JOBS để AI luôn đọc đúng số liệu tuyển dụng hiện hành */
{
  const f = path.join(ROOT, "llms.txt");
  const txt = fs.readFileSync(f, "utf8");
  const a = txt.indexOf("## Tuyển dụng (PaceLand Careers)");
  const b = a >= 0 ? txt.indexOf("\n## ", a + 5) : -1;
  if (a >= 0 && b > a) {
    const agent = crOpen.find((j) => j.pathStage === "sales");
    const others = crOpen.filter((j) => j !== agent).map((j) => `${j.shortTitle || j.title}: ${j.salary}`).join("; ");
    const block = [
      "## Tuyển dụng (PaceLand Careers)",
      "",
      `- PaceLand tuyển ${crCtx.openings} vị trí cho ${crCtx.roles} vai trò, làm việc tại văn phòng Quận 2 cũ (P. Bình Trưng, TP.HCM): ${crOpen.map((j) => `${j.count} ${j.title}`).join(", ")}`,
      agent ? `- Thu nhập ${agent.shortTitle}: ${agent.salary}; ${others}` : `- Thu nhập: ${others}`,
      `- Lộ trình nghề nghiệp ${(CAREERS.path.stages || []).length} bậc: ${(CAREERS.path.stages || []).map((s) => s.title).join(" → ")}, lũy tiến theo năng lực và kết quả`,
      `- Hệ thống hỗ trợ: ${(CAREERS.ecosystem.modules || []).map((m) => m.title).join(", ")}; mỗi thành viên có mã chứng nhận PL-xxxx tra cứu công khai và trang hồ sơ riêng`,
      "- Người chưa có kinh nghiệm bất động sản vẫn ứng tuyển Agent được (ưu tiên người từng làm sales)",
      `- Quy trình: ${(CAREERS.process.steps || []).map((s) => s.title.toLowerCase()).join(" → ")}`,
      `- Ứng tuyển: form trên trang (họ tên, số điện thoại, vị trí), email ${SITE.email}, Zalo ${SITE.hotline} hoặc inbox fanpage PaceLand`,
      `- Trang từng vị trí: ${crOpen.map((j) => `[${j.shortTitle || j.title}](${SITE_URL}/tuyen-dung/${j.id}.html)`).join(" · ")}`,
      "",
    ].join("\n");
    fs.writeFileSync(f, txt.slice(0, a) + block + txt.slice(b));
    console.log("  ✓ llms.txt (khối Tuyển dụng đồng bộ JOBS)");
  }
}

patchFile("salehub.html", (h) => {
  h = upsertLd(h, "pl-ld-org", ldTag("pl-ld-org", ORG_LD));
  h = inject(h, "salehub", '<div class="card-grid" id="salehubGrid"></div>', absolutize(PROJECTS.filter((p) => !laDuAnThongTin(p)).map(renderProjectCard).join("")));
  h = inject(h, "giohang", '<div id="giohangRoot"></div>', inventoryHubCards(INVENTORIES, { resolveImg, soon: GH_SOON }));
  return h;
});

/* Org schema cho các trang còn lại */
for (const page of ["gioi-thieu.html", "doi-tac.html", "lien-he.html", "cong-cu.html", "gladia-heights.html", "beachtro-blanca-city.html", "solina-signature.html", "masteri-ct2.html", "bai-viet.html", "du-an-chi-tiet.html", "cam-on.html", "chinh-sach-bao-mat.html", "dieu-khoan-su-dung.html"]) {
  patchFile(page, (h) => upsertLd(h, "pl-ld-org", ldTag("pl-ld-org", ORG_LD)));
}

/* ---------- 5. sitemap.xml ---------- */
const urls = [
  { loc: "/", pri: "1.0", mod: today },
  { loc: "/du-an.html", pri: "0.9", mod: today },
  { loc: "/goc-nhin.html", pri: "0.9", mod: today },
  { loc: "/faq.html", pri: "0.9", mod: today },
  { loc: "/cong-cu.html", pri: "0.9", mod: today },
  { loc: "/gladia-heights.html", pri: "0.9", mod: today },
  { loc: "/beachtro-blanca-city.html", pri: "0.9", mod: today },
  { loc: "/solina-signature.html", pri: "0.9", mod: today },
  { loc: "/masteri-ct2.html", pri: "0.9", mod: today },
  { loc: "/3d/tp-hcm.html", pri: "0.8", mod: today },
  { loc: "/3d/the-global-city.html", pri: "0.8", mod: today },
  { loc: "/3d/palm-river.html", pri: "0.8", mod: today },
  { loc: "/3d/noxh-vinhomes-ba-diem.html", pri: "0.8", mod: today },
  { loc: "/3d/solina-signature.html", pri: "0.8", mod: today },
  /* Bản tiếng Anh: chỉ các trang khách nước ngoài thật sự cần */
  ...CAP_NGON_NGU.map((c) => ({ loc: c.en, pri: c.en === "/en/index.html" ? "0.8" : "0.7", mod: today })),
  { loc: "/chung-nhan-doi-tac.html", pri: "0.8", mod: today },
  /* Ngày của hai trang pháp lý là ngày áp dụng ghi trên trang, không phải ngày chạy prerender */
  ...["chinh-sach-bao-mat.html", "dieu-khoan-su-dung.html"].map((f) => ({ loc: "/" + f, pri: "0.3", mod: (/<time datetime="(\d{4}-\d{2}-\d{2})">/.exec(fs.readFileSync(path.join(ROOT, f), "utf8")) || [])[1] || today })),
  { loc: "/gioi-thieu.html", pri: "0.7", mod: today },
  { loc: "/doi-tac.html", pri: "0.7", mod: today },
  { loc: "/tuyen-dung.html", pri: "0.6", mod: crOpen.map((j) => j.updated || j.datePosted || "").sort().pop() || today },
  { loc: "/lien-he.html", pri: "0.8", mod: today },
  { loc: "/salehub.html", pri: "0.6", mod: today },
  ...PROJECTS.map((p) => ({ loc: `/du-an/${p.id}.html`, pri: "0.8", mod: today })),
  ...POSTS.map((p) => ({ loc: `/bai-viet/${p.id}.html`, pri: "0.7", mod: isoDate(p.date) })),
  ...activePartners.map((cv) => ({ loc: `/chuyen-vien/${cv.id}.html`, pri: "0.6", mod: today })),
  ...crOpen.map((j) => ({ loc: `/tuyen-dung/${j.id}.html`, pri: "0.7", mod: j.updated || j.datePosted || today })),
  ...PROJECTS.flatMap((p) => (p.zones || []).filter((z) => z.slug && fs.existsSync(path.join(ROOT, "du-an", p.id, z.slug + ".html"))).map((z) => ({ loc: `/du-an/${p.id}/${z.slug}.html`, pri: "0.8", mod: today }))),
  ...INVENTORIES.map((gh) => ({ loc: `/gio-hang/${gh.slug}.html`, pri: "0.8", mod: gh.capNhat || today })),
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE_URL}${encodeURI(u.loc)}</loc><lastmod>${u.mod}</lastmod><changefreq>weekly</changefreq><priority>${u.pri}</priority></url>`).join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, "sitemap.xml"), sitemap);

/* ---------- 5b. Gom kiểu lặp lại của hồ sơ dự án về assets/css/ho-so.css ----------
   renderProjectDetail() và trang phân khu viết style="…" ngay trong HTML, nên 20 trang từng chở thêm hơn 400 KB chữ lặp,
   mà gói web nặng quá 21 MB là máy chủ Tinh Gọn dựng trượt. Ở đây mỗi chuỗi style dùng từ 5 lần trở lên thành một lớp
   h<băm>; viết trang mới cứ dùng style="…" như cũ. Bộ chọn nhắc lớp ba lần để vẫn thắng các luật CSS khác như style="…". */
{
  const goc = path.join(ROOT, "du-an");
  const tep = fs.readdirSync(goc, { recursive: true }).map((f) => path.join(goc, String(f))).filter((f) => f.endsWith(".html")).sort();
  const trang = tep.map((f) => [f, fs.readFileSync(f, "utf8")]);
  const dem = new Map();
  for (const [, h] of trang) for (const m of h.matchAll(/ style="([^"]+)"/g)) dem.set(m[1], (dem.get(m[1]) || 0) + 1);
  const lop = new Map(), daDung = new Set();
  for (const kieu of [...dem.keys()].filter((k) => dem.get(k) >= 5 && !k.includes("url(")).sort()) {
    const bam = createHash("md5").update(kieu).digest("hex");
    let n = 3; while (daDung.has(bam.slice(0, n))) n++;
    daDung.add(bam.slice(0, n)); lop.set(kieu, "h" + bam.slice(0, n));
  }
  for (const [f, h] of trang) {
    const moi = h.replace(/<[a-zA-Z][^<>]* style="([^"]+)"[^<>]*>/g, (the, kieu) => {
      const l = lop.get(kieu); if (!l) return the;
      return / class="/.test(the) ? the.replace(` style="${kieu}"`, "").replace(/ class="([^"]*)"/, (m, c) => ` class="${c} ${l}"`) : the.replace(` style="${kieu}"`, ` class="${l}"`);
    }).replace(/(<link rel="stylesheet" href="\/assets\/css\/styles\.css\?v=[^"]*">\n)/, '$1<link rel="stylesheet" href="/assets/css/ho-so.css?v=0">\n');
    if (moi !== h) fs.writeFileSync(f, moi);
  }
  const css = "/* File SINH RA bởi tools/prerender.mjs (bước 5b) từ các style lặp lại trong du-an/*.html. Đừng sửa tay. */\n" + [...lop].map(([kieu, l]) => `.${l}.${l}.${l}{${kieu}}`).join("\n") + "\n";
  const fCss = path.join(ROOT, "assets/css/ho-so.css");
  if (!fs.existsSync(fCss) || fs.readFileSync(fCss, "utf8") !== css) fs.writeFileSync(fCss, css);
  console.log(`  ✓ gom kiểu hồ sơ dự án: ${lop.size} kiểu, ${trang.length} trang`);
}

/* ---------- 6. Footer tĩnh + ?v= theo băm nội dung trên MỌI trang HTML ---------- */
{
  const hashCache = {};
  const hashOf = (rel) => (hashCache[rel] = hashCache[rel] || (fs.existsSync(path.join(ROOT, rel)) ? assetHash(rel) : null));
  const reAsset = /((?:src|href)=")(\/?)(assets\/(?:js|css)\/[A-Za-z0-9_.-]+\.(?:js|css))\?v=[^"]*"/g;
  const dirs = ["", "bai-viet", "du-an", "chuyen-vien", "tuyen-dung", "gio-hang", ...PROJECTS.filter((p) => (p.zones || []).some((z) => z.slug)).map((p) => "du-an/" + p.id)];
  let touched = 0;
  for (const d of dirs) {
    const dir = path.join(ROOT, d);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith(".html")) continue;
      const file = path.join(dir, f);
      const before = fs.readFileSync(file, "utf8");
      let h = before.replace(reAsset, (m, attr, slash, rel) => { const v = hashOf(rel); return v ? `${attr}${slash}${rel}?v=${v}"` : m; });
      if (d === "" && f !== "admin.html" && FOOTER_HTML && h.includes('id="footer-root"')) h = inject(h, "footer", '<div id="footer-root"></div>', FOOTER_HTML);
      if (h !== before) { fs.writeFileSync(file, h); touched++; }
    }
  }
  console.log(`  ✓ footer tĩnh + băm asset (${touched} file cập nhật)`);
}

/* ---------- 6b. Trang bản đồ 3D (/3d/*.html): mã GA4 + nút gọi/Zalo + nơi nhận khách theo data.js ----------
   Các trang này chỉ nhúng bản 3D (repo paceland-3d), không nạp data.js/main.js/styles.css, nên gắn thẳng
   trong trang: mã GA4 ở <script data-ga4="...">, nút gọi/Zalo nổi dựng bằng buildFloatContact() của
   components.js (bỏ nút lên đầu trang) vào <div class="float-contact">, địa chỉ nhận yêu cầu "Check căn còn
   không?" (SITE.formEndpoint) ở <script data-form="...">. Admin đổi mã GA4 (xoá = tắt đo), hotline, Zalo
   hoặc địa chỉ nhận khách thì các trang 3D đổi theo ở lần prerender kế tiếp. */
{
  const dir3d = path.join(ROOT, "3d");
  const ga4 = String((SITE.tracking && SITE.tracking.ga4) || "").trim();
  const ga4Ok = /^(G-[A-Z0-9]+)?$/.test(ga4);
  if (!ga4Ok) console.log(`  ! bỏ qua mã GA4 trang 3D: "${ga4}" không phải dạng G-XXXXXXX`);
  const form = String(SITE.formEndpoint || "").trim();
  const formOk = /^(https:\/\/[^\s"<>]+)?$/.test(form);
  if (!formOk) console.log(`  ! bỏ qua formEndpoint trang 3D: "${form}" không phải địa chỉ https`);
  const floatHtml = typeof sandbox.buildFloatContact === "function"
    ? sandbox.buildFloatContact().replace(/<button class="fc-top"[\s\S]*?<\/button>/, "")
    : "";
  let n3d = 0;
  if (fs.existsSync(dir3d)) {
    for (const f of fs.readdirSync(dir3d)) {
      if (!f.endsWith(".html")) continue;
      const file = path.join(dir3d, f);
      const before = fs.readFileSync(file, "utf8");
      let h = before;
      if (ga4Ok) h = h.replace(/(<script data-ga4=")[^"]*(">)/, (m, a, b) => a + ga4 + b);
      if (formOk) h = h.replace(/(<script data-form=")[^"]*(">)/, (m, a, b) => a + form + b);
      if (floatHtml && h.includes('<div class="float-contact">')) h = inject(h, "lien-he", '<div class="float-contact"></div>', floatHtml);
      if (h !== before) { fs.writeFileSync(file, h); n3d++; }
    }
  }
  console.log(`  ✓ trang 3D: mã GA4 + nút gọi/Zalo + nơi nhận khách (${n3d} file cập nhật)`);
}

/* ---------- 6. trang tiếng Anh ---------- */
const en = buildEn(ROOT);

/* Gắn hreflang vào các trang tiếng Việt CÓ bản tiếng Anh đối ứng.
   Không gắn cho trang chỉ có một bản: khai báo hreflang trỏ tới trang
   không tồn tại bản dịch sẽ bị Google bỏ qua cả cụm. x-default trỏ về
   bản tiếng Việt vì đó là bản đầy đủ của site. */
let nHref = 0;
for (const cap of CAP_NGON_NGU) {
  if (!cap.vi) continue;
  const file = path.join(ROOT, cap.vi.replace(/^\//, ""));
  if (!fs.existsSync(file)) continue;
  let h = fs.readFileSync(file, "utf8");
  const before = h;
  h = h.replace(/\n?[ \t]*<link rel="alternate" hreflang="[^"]*"[^>]*>/g, "");
  const khoi =
    `\n<link rel="alternate" hreflang="vi" href="${SITE_URL}${cap.vi}">` +
    `\n<link rel="alternate" hreflang="en" href="${SITE_URL}${cap.en}">` +
    `\n<link rel="alternate" hreflang="x-default" href="${SITE_URL}${cap.vi}">`;
  if (/<link rel="canonical"[^>]*>/.test(h)) {
    h = h.replace(/(<link rel="canonical"[^>]*>)/, "$1" + khoi);
  } else {
    h = h.replace(/(<\/title>)/, "$1" + khoi);
  }
  if (h !== before) { fs.writeFileSync(file, h); nHref++; }
}
/* Nút chuyển ngôn ngữ ở header tiếng Việt đọc bản đồ CAP_EN trong
   components.js. Sinh lại từ CAP_NGON_NGU để hai nơi không lệch nhau:
   chép tay thì thêm trang tiếng Anh mới là quên, và trang Việt sẽ mất
   nút EN mà không ai thấy. CI chạy prerender nên sẽ bắt được lệch. */
{
  const fileCp = path.join(ROOT, "assets/js/components.js");
  let cp = fs.readFileSync(fileCp, "utf8");
  const dong = ['  "/": "/en/index.html"'];
  for (const cap of CAP_NGON_NGU) {
    if (cap.vi) dong.push(`  "${cap.vi}": "${cap.en}"`);
  }
  const khoiMoi = "var CAP_EN = {\n" + dong.join(",\n") + "\n};";
  const cpMoi = cp.replace(/var CAP_EN = \{[\s\S]*?\n\};/, khoiMoi);
  if (cpMoi !== cp) {
    fs.writeFileSync(fileCp, cpMoi);
    console.log(`  ✓ CAP_EN trong components.js (${dong.length} cặp trang)`);
  } else {
    console.log(`  ✓ CAP_EN trong components.js đã khớp (${dong.length} cặp trang)`);
  }
}

console.log(`  ✓ hreflang trên trang tiếng Việt (${nHref} file cập nhật)`);
console.log(`  ✓ /en/: ${en.tong} trang tiếng Anh (${en.capNhat} file cập nhật)`);

console.log(`\nHoàn tất:
  • ${postPages} trang bài viết  -> /bai-viet/
  • ${projectPages} trang dự án    -> /du-an/
  • ${profilePages} trang chuyên viên -> /chuyen-vien/
  • 4 trang danh sách đã có nội dung tĩnh + schema
  • ${en.tong} trang tiếng Anh -> /en/
  • sitemap.xml: ${urls.length} URL`);
