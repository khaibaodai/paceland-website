/* ============================================================
   PACELAND — Components dùng chung (header, footer, cards, icons)
   ============================================================ */

const ICONS = {
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
  arrowUpRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  bed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>',
  ruler: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.3 8.7 8.7 21.3a1 1 0 0 1-1.4 0l-4.6-4.6a1 1 0 0 1 0-1.4L15.3 2.7a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4z"/><path d="m7.5 10.5 2 2"/><path d="m10.5 7.5 2 2"/><path d="m13.5 4.5 2 2"/></svg>',
  building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>',
  gem: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12l4 6-10 13L2 9z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  handshake: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  chevronRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
  chevronLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.2 3.6z"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 5.8a4.3 4.3 0 0 1-1-2.8h-3.3v13.4a2.4 2.4 0 1 1-2.4-2.4c.25 0 .5.04.73.11V8.7a5.7 5.7 0 1 0 4.97 5.65V8.9a7.6 7.6 0 0 0 4.4 1.4V7a4.3 4.3 0 0 1-3.4-1.2z"/></svg>',
  zalo: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 5.94 2 10.8c0 2.78 1.46 5.25 3.74 6.86-.13.94-.5 2.2-1.32 3.06-.2.21-.06.55.23.5 1.74-.27 3.2-1.02 4.04-1.56.74.16 1.52.24 2.31.24 5.52 0 10-3.94 10-8.8S17.52 2 12 2z"/></svg>',
};

/* Nhận diện giá trị ảnh: data URL / http(s) / đường dẫn nội bộ / mã Unsplash */
function resolveImg(v, w) {
  if (!v) return "";
  v = String(v);
  if (/^(data:|https?:|\/\/)/.test(v)) return v;
  if (v.indexOf("/") !== -1 || /\.(jpe?g|png|webp|gif|avif|svg)$/i.test(v)) return v;
  return ph(v, w || 1200);
}
function unsplashImg(id, w, alt, cls) {
  var url = resolveImg(id, w || 1200);
  var fb = "https://picsum.photos/seed/pl" + String(id || "x").replace(/[^0-9a-z]/gi, "") + "/" + (w || 1200) + "/800";
  return '<img src="' + url + '" alt="' + (alt || "") + '" loading="lazy"' + (cls ? ' class="' + cls + '"' : "") +
    ' onerror="this.onerror=null;this.src=\'' + fb + '\'">';
}

/* Nhà ở xã hội: PaceLand chỉ cập nhật thông tin, không phân phối. Trang dự án không mời "nhận giỏ hàng",
   và dự án không nằm trong SaleHub hay số dự án đang phân phối. */
function laDuAnThongTin(p) { return !!p && p.segment === "Nhà ở xã hội"; }

function statusPill(p) {
  if (p.status === "Giao dịch kín") return '<span class="pill pill--red">' + ICONS.lock + ' Giao dịch kín</span>';
  if (p.status === "Sắp ra mắt") return '<span class="pill pill--gold">Sắp ra mắt</span>';
  return '<span class="pill pill--ghost">' + p.status + "</span>";
}

function renderProjectCard(p) {
  return '' +
  '<article class="pcard reveal">' +
    '<a class="pcard__media" href="/du-an/' + p.id + '.html" aria-label="' + p.name + '">' +
      unsplashImg(p.anhThe || p.cover, 800, p.name) +
      '<div class="pcard__tags">' + statusPill(p) + (p.badge ? '<span class="pill pill--ghost">' + p.badge + "</span>" : "") + "</div>" +
      '<button class="pcard__fav" aria-label="Lưu dự án" data-fav>' + ICONS.heart + "</button>" +
      '<div class="pcard__price"><b>' + p.priceText + "</b><span>" + p.size + "</span></div>" +
    "</a>" +
    '<div class="pcard__body">' +
      '<div class="pcard__loc">' + ICONS.pin + "<span>" + p.location + "</span></div>" +
      '<h3><a href="/du-an/' + p.id + '.html">' + p.name + "</a></h3>" +
      '<div class="pcard__dev">Chủ đầu tư · ' + p.developer + "</div>" +
      '<div class="pcard__specs">' +
        '<span class="s">' + ICONS.bed + p.beds + "</span>" +
        '<span class="s">' + ICONS.ruler + p.size + "</span>" +
        '<span class="s">' + ICONS.building + p.type + "</span>" +
      "</div>" +
    "</div>" +
  "</article>";
}

function renderPostCard(post, big) {
  if (big) {
    return '' +
    '<a class="ifeature reveal" href="/bai-viet/' + post.id + '.html">' +
      '<div class="ifeature__media">' + unsplashImg(post.cover, 1000, post.title) + "</div>" +
      '<div class="ifeature__body">' +
        '<span class="cat" style="color:var(--red);font-family:var(--head);font-weight:700;font-size:.7rem;letter-spacing:.12em;text-transform:uppercase">' + post.category + "</span>" +
        '<h3 style="font-size:clamp(1.4rem,2.6vw,2rem);margin:.7rem 0 .8rem;line-height:1.18">' + post.title + "</h3>" +
        '<p style="color:var(--ink-soft);margin-bottom:1rem">' + post.excerpt + "</p>" +
        '<div class="meta" style="font-size:.78rem;color:var(--muted);display:flex;gap:.7rem;align-items:center"><span>' + post.date + '</span><span class="dot" style="width:3px;height:3px;border-radius:50%;background:var(--muted-2)"></span><span>' + post.readtime + "</span></div>" +
      "</div>" +
    "</a>";
  }
  return '' +
  '<a class="icard reveal" href="/bai-viet/' + post.id + '.html">' +
    '<div class="icard__media">' + unsplashImg(post.cover, 700, post.title) + "</div>" +
    '<span class="cat">' + post.category + "</span>" +
    "<h3>" + post.title + "</h3>" +
    '<div class="meta"><span>' + post.date + '</span><span class="dot"></span><span>' + post.readtime + "</span></div>" +
  "</a>";
}

/* ---------- Partner card (chung-nhan-doi-tac.html) ---------- */
function escHtml(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function partnerInitials(name) {
  return (name || "").split(/\s+/).filter(Boolean).slice(-2).map(function (w) { return w[0]; }).join("").toUpperCase();
}
function partnerPhotoHtml(p) {
  if (!p.photo) return '<div class="pc-photo noimg">' + partnerInitials(p.name) + "</div>";
  var src = resolveImg(p.photo, 160);
  return '<img class="pc-photo" src="' + escHtml(src) + '" alt="' + escHtml(p.name) + '" loading="lazy" onerror="this.outerHTML=\'<div class=&quot;pc-photo noimg&quot;>' + partnerInitials(p.name) + '</div>\'">';
}
function partnerStatusPill(status) {
  return status === "active"
    ? '<span class="pill" style="background:rgba(30,122,60,.1);color:#1E7A3C;border-color:rgba(30,122,60,.25)">Đang hợp tác</span>'
    : '<span class="pill pill--ghost">Đã ngừng hợp tác</span>';
}
function renderPartnerCard(p) {
  var ach = (p.achievements || []).filter(Boolean);
  return '<div role="button" tabindex="0" class="partner-card" data-code="' + escHtml(p.code) + '" title="Bấm để tra cứu mã ' + escHtml(p.code) + '">' +
    '<div class="pc-top">' + partnerPhotoHtml(p) +
    "<div><h3>" + escHtml(p.name) + '</h3><div class="pc-role">' + escHtml(p.role) + "</div></div></div>" +
    '<div class="pc-meta">' + (p.level ? '<span class="pill pill--level">' + escHtml(p.level) + "</span>" : "") + partnerStatusPill(p.status) + "</div>" +
    (p.bio ? '<div class="pc-bio">' + escHtml(p.bio) + "</div>" : "") +
    (ach.length ? '<div class="pc-ach">' + ach.map(function (a) { return "<span>" + escHtml(a) + "</span>"; }).join("") + "</div>" : "") +
    '<div class="pc-code">Mã chứng nhận ' + escHtml(p.code) + (p.since ? " · Hợp tác từ " + escHtml(p.since) : "") + "</div>" +
    '<div class="pc-links" style="display:flex;flex-wrap:wrap;gap:.45rem;margin-top:.8rem">' +
      (p.id ? '<a href="/chuyen-vien/' + escHtml(p.id) + '.html" onclick="event.stopPropagation()" style="font-size:.8rem;font-weight:700;color:var(--red);border:1px solid var(--line-soft);border-radius:99px;padding:.3rem .75rem;background:var(--white)">Hồ sơ chuyên viên</a>' : "") +
      (p.website ? '<a href="' + escHtml(p.website) + '" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="font-size:.8rem;font-weight:700;color:var(--ink-soft);border:1px solid var(--line-soft);border-radius:99px;padding:.3rem .75rem;background:var(--white)">Website cá nhân ↗</a>' : "") +
    "</div>" +
    "</div>";
}

/* ---------- Header / Footer ---------- */
function currentPage() {
  var p = location.pathname.split("/").pop();
  return p && p.length ? p : "index.html";
}

function buildHeader() {
  var cur = currentPage();
  /* Trang vị trí /tuyen-dung/<slug>.html vẫn sáng mục "Tuyển dụng" */
  var inCareers = /^\/tuyen-dung(\/|\.html|$)/.test(location.pathname);
  var links = NAV.map(function (n) {
    var active = (n.href === cur || (inCareers && n.href === "tuyen-dung.html")) ? " active" : "";
    return '<a class="' + active.trim() + '" href="/' + n.href + '">' + n.label + "</a>";
  }).join("");
  var mlinks = NAV.map(function (n) {
    return '<a href="/' + n.href + '">' + n.label + " <span>" + ICONS.arrowUpRight + "</span></a>";
  }).join("");

  return '' +
  '<header class="site-header" id="siteHeader">' +
    '<div class="container">' +
      '<a class="brand" href="/index.html"><img src="/assets/img/logo.png" alt="PaceLand — Kiến tạo giá trị thịnh vượng"></a>' +
      '<nav class="nav" aria-label="Điều hướng chính">' + links + "</nav>" +
      '<div class="header-cta">' +
        nutNgonNgu() +
        '<a class="header-phone" href="tel:' + SITE.hotlineRaw + '">' + ICONS.phone + SITE.hotline + "</a>" +
        headerCta() +
      "</div>" +
      '<button class="burger" id="burger" aria-label="Mở menu" aria-expanded="false"><span></span><span></span><span></span></button>' +
    "</div>" +
  "</header>" +
  '<div class="mobile-nav" id="mobileNav">' + mlinks +
    '<div class="m-foot"><a href="tel:' + SITE.hotlineRaw + '" style="color:var(--red);font-weight:700">' + SITE.hotline + "</a><br>" + SITE.email + "</div>" +
  "</div>";
}

/* Nút chuyển ngôn ngữ.
   Bản tiếng Anh chỉ có các trang khách nước ngoài cần, nên trang nào
   có bản đối ứng thì trỏ thẳng sang trang đó, còn lại trỏ về trang chủ
   tiếng Anh — tốt hơn là dẫn khách tới một URL không tồn tại.
   Danh sách cặp này phải khớp CAP_NGON_NGU trong tools/build-en.mjs. */
var CAP_EN = {
  "/": "/en/index.html",
  "/index.html": "/en/index.html",
  "/du-an.html": "/en/projects.html",
  "/masteri-ct2.html": "/en/masteri-ct2.html",
  "/du-an/the-global-city.html": "/en/the-global-city.html",
  "/lien-he.html": "/en/contact.html",
  "/chinh-sach-bao-mat.html": "/en/privacy.html",
  "/dieu-khoan-su-dung.html": "/en/terms.html",
  "/du-an/the-berkley.html": "/en/the-berkley.html",
  "/du-an/eaton-park.html": "/en/eaton-park.html",
  "/du-an/gladia-heights.html": "/en/gladia-heights.html",
  "/du-an/the-prive.html": "/en/the-prive.html",
  "/du-an/vinhomes-grand-park.html": "/en/vinhomes-grand-park.html"
};

function nutNgonNgu() {
  var doi = CAP_EN[location.pathname] || "/en/index.html";
  var nhan = CAP_EN[location.pathname] ? "Read this page in English" : "Go to the English section";
  return '<div class="lang-switch lang-switch--vi" role="group" aria-label="Ngôn ngữ">' +
    '<span class="cur" aria-current="true">VI</span>' +
    '<a href="' + doi + '" hreflang="en" lang="en" title="' + nhan + '">EN</a>' +
  "</div>";
}

/* Nút CTA header: trang tuyển dụng dẫn thẳng vào form ứng tuyển, các trang khác giữ "Tư vấn riêng" */
function headerCta() {
  var careers = document.body && document.body.classList.contains("careers");
  if (!careers) return '<a class="btn" href="/lien-he.html">Tư vấn riêng ' + ICONS.arrow + "</a>";
  var href = document.getElementById("form-ung-tuyen") ? "#form-ung-tuyen" : "/tuyen-dung.html#form-ung-tuyen";
  return '<a class="btn" href="' + href + '" data-apply data-cta="header">Ứng tuyển ' + ICONS.arrow + "</a>";
}

function buildFooter() {
  var nav = NAV.map(function (n) { return '<li><a href="/' + n.href + '">' + n.label + "</a></li>"; }).join("");
  return '' +
  '<footer class="site-footer">' +
    '<div class="container">' +
      '<div class="footer-top">' +
        '<div class="footer-brand">' +
          '<img src="/assets/img/logo-white.png" alt="PaceLand">' +
          "<p>" + SITE.legalName + " — mạng lưới bất động sản kín, kết nối khách hàng tinh hoa với những cơ hội tài sản tốt nhất bằng dữ liệu và tốc độ.</p>" +
          '<div class="footer-soc">' +
            '<a href="' + SITE.facebook + '" aria-label="Facebook">' + ICONS.facebook + "</a>" +
            '<a href="' + SITE.youtube + '" aria-label="YouTube">' + ICONS.youtube + "</a>" +
            '<a href="' + SITE.tiktok + '" aria-label="TikTok">' + ICONS.tiktok + "</a>" +
            /* Hàng này là các kênh chính thức của công ty nên trỏ về Zalo OA,
               còn nút "Chat Zalo" nổi vẫn là số cố vấn 0903 983 737 */
            '<a href="' + (SITE.zaloOA || SITE.zalo) + '" target="_blank" rel="noopener" aria-label="Zalo OA PaceLand">' + ICONS.zalo + "</a>" +
          "</div>" +
        "</div>" +
        '<div class="footer-col"><h4>Khám phá</h4><ul>' + nav + '<li><a href="/faq.html">Câu hỏi thường gặp</a></li><li><a href="/chung-nhan-doi-tac.html">Chứng nhận Đối tác</a></li></ul></div>' +
        '<div class="footer-col"><h4>Phân khúc</h4><ul>' +
          '<li><a href="/du-an.html">Căn hộ hạng sang</a></li>' +
          '<li><a href="/du-an.html">Biệt thự &amp; nhà phố</a></li>' +
          '<li><a href="/du-an.html">Bất động sản nghỉ dưỡng</a></li>' +
          '<li><a href="/du-an.html">Sản phẩm giao dịch kín</a></li>' +
        "</ul></div>" +
        '<div class="footer-col footer-contact"><h4>Liên hệ</h4><ul>' +
          "<li>" + ICONS.pin + "<span>" + SITE.address + "</span></li>" +
          '<li>' + ICONS.phone + '<a href="tel:' + SITE.hotlineRaw + '">' + SITE.hotline + "</a></li>" +
          '<li>' + ICONS.mail + '<a href="mailto:' + SITE.email + '">' + SITE.email + "</a></li>" +
        "</ul></div>" +
      "</div>" +
      '<div class="footer-phap-ly">' +
        '<a href="/chinh-sach-bao-mat.html">Chính sách bảo mật</a>' +
        '<a href="/dieu-khoan-su-dung.html">Điều khoản sử dụng và quyền sở hữu</a>' +
        "<p>Nội dung, bản đồ 3D và giao diện website thuộc quyền sở hữu của PaceLand. Tên, hình ảnh dự án thuộc chủ đầu tư.</p>" +
      "</div>" +
      '<div class="footer-bottom">' +
        "<span>© " + new Date().getFullYear() + " " + SITE.legalName + ". Bảo lưu mọi quyền.</span>" +
        '<span>Kiến tạo giá trị thịnh vượng · <a href="/admin.html" style="opacity:.65">Quản trị</a></span>' +
      "</div>" +
    "</div>" +
  "</footer>";
}

function buildFloatContact() {
  return '' +
    '<a class="fc-zalo pulse" href="' + SITE.zalo + '" target="_blank" rel="noopener" aria-label="Chat Zalo"><span class="float-label">Chat Zalo</span>' + ICONS.zalo + "</a>" +
    '<a class="fc-phone" href="tel:' + SITE.hotlineRaw + '" aria-label="Gọi điện thoại"><span class="float-label">Gọi ' + SITE.hotline + "</span>" + ICONS.phone + "</a>" +
    '<button class="fc-top" id="fcTop" aria-label="Lên đầu trang"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg></button>';
}

function mountChrome() {
  var h = document.getElementById("header-root");
  var f = document.getElementById("footer-root");
  if (h) h.innerHTML = buildHeader();
  if (f) f.innerHTML = buildFooter();
  if (!document.querySelector(".float-contact")) {
    var fc = document.createElement("div");
    fc.className = "float-contact";
    fc.innerHTML = buildFloatContact();
    document.body.appendChild(fc);
  }
  mountChat();
}

/* ============================================================
   TRỢ LÝ CHAT PACELAND
   - Trả lời từ kho FAQ (khớp từ khoá, không cần server/API key)
   - Luồng thu lead 3 bước: nhu cầu -> ngân sách -> tên + SĐT
   - Lead gửi qua window.__plSubmitLead (main.js) -> Sheet/email
   ============================================================ */

function plNorm(s) {
  s = String(s || "").toLowerCase();
  try { s = s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d"); } catch (e) {}
  return s.replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

/* Lối tắt: từ khoá -> trả lời nhanh + link công cụ/trang */
var CHAT_SHORTCUTS = [
  { k: "lai suat|vay|tra gop|ngan hang|tra no", a: "Lãi vay mua nhà tham khảo 2026: khoảng <b>6–8%/năm ưu đãi</b> 1–2 năm đầu, sau đó thả nổi 10–12%/năm. Anh/chị có thể tự tính số tiền trả mỗi tháng bằng <a href='/cong-cu.html#lai-vay'>công cụ tính lãi vay</a> của PaceLand." },
  { k: "phong thuy|huong nha|kim lau|hoang oc|tam tai|menh gi|hop tuoi", a: "PaceLand có <a href='/cong-cu.html#phong-thuy'>công cụ phong thuỷ miễn phí</a>: nhập năm sinh là ra mệnh, hướng nhà hợp – kỵ và các năm đẹp mua nhà (tránh Kim Lâu – Hoang Ốc – Tam Tai)." },
  { k: "dong tien|cho thue|loi suat thue|thue can ho", a: "Lợi suất cho thuê căn hộ TP.HCM phổ biến <b>3–5%/năm</b>. Muốn biết một căn cụ thể dòng tiền dương hay âm, dùng thử <a href='/cong-cu.html#dong-tien'>công cụ dòng tiền cho thuê</a> nhé." },
  { k: "dinh gia|gia tri can|ban duoc bao nhieu", a: "Anh/chị có thể ước tính nhanh bằng <a href='/cong-cu.html#dinh-gia'>công cụ định giá</a> (chọn khu vực + diện tích là ra khoảng giá), hoặc để lại SĐT để chuyên gia PaceLand thẩm định miễn phí theo giao dịch thực tế." },
  { k: "gia thu thiem", a: "Giá căn hộ Thủ Thiêm tham khảo 2026: <b>120–220 triệu/m²</b>; căn 1PN từ ~8,5 tỉ. Xem đầy đủ 7 khu vực trong <a href='/bai-viet/bang-gia-can-ho-cao-cap-tphcm-theo-khu-vuc.html'>bảng giá theo khu vực</a>." },
  { k: "bang gia|gia theo khu|bao nhieu 1m2|bao nhieu mot met|gia can ho", a: "Đơn giá căn hộ cao cấp TP.HCM 2026 trải từ <b>30–350 triệu/m²</b> tuỳ khu vực (Quận 1 cao nhất, vùng ven mềm nhất). Xem <a href='/bai-viet/bang-gia-can-ho-cao-cap-tphcm-theo-khu-vuc.html'>bảng giá 7 khu vực</a> hoặc cho em biết khu anh/chị quan tâm nhé." },
  { k: "du an nao|nen mua|goi y|de xuat|top du an", a: "Tuỳ mục tiêu: ở sang trọng → <a href='/du-an/the-prive.html'>The Privé</a>, <a href='/du-an/eaton-park.html'>Eaton Park</a>; ngân sách ~5 tỉ đón hạ tầng → <a href='/du-an/gladia-heights.html'>Gladia Heights</a>; dòng tiền thuê → <a href='/du-an/vinhomes-grand-park.html'>Vinhomes Grand Park</a>. Xem <a href='/bai-viet/top-du-an-can-ho-cao-cap-tphcm-2026.html'>bảng so sánh đầy đủ</a>." },
  { k: "gladia", a: "<b>Gladia Heights</b> — căn hộ cao cấp cửa ngõ Đông Bắc TP.HCM: từ 4,4 tỉ, 1–3PN, 48–110m², bàn giao 2027, đón Vành đai 3 + metro mở rộng. Xem chi tiết tại <a href='/du-an/gladia-heights.html'>trang dự án</a> hoặc để lại SĐT nhận bảng giá." },
  { k: "prive", a: "<b>The Privé</b> — căn hộ hạng sang Thủ Thiêm, từ 8,5 tỉ, 50–121m², bàn giao 2027. PaceLand giữ một số căn vị trí đẹp giá ưu tiên. Chi tiết: <a href='/du-an/the-prive.html'>trang dự án</a>." },
  { k: "eaton", a: "<b>Eaton Park</b> (Gamuda Land) — mặt tiền Mai Chí Thọ, An Phú: từ 9,2 tỉ, 1–4PN, bàn giao 2027, chuẩn resort. Chi tiết: <a href='/du-an/eaton-park.html'>trang dự án</a>." },
  { k: "phap ly|dat coc|so hong|hop dong|giay to", a: "Trước khi đặt cọc cần soi 7 loại giấy tờ (quy hoạch 1/500, văn bản đủ điều kiện bán, bảo lãnh ngân hàng…). Xem <a href='/bai-viet/7-diem-phap-ly-mua-can-ho-khu-dong.html'>danh sách 7 điểm pháp lý</a> — PaceLand thẩm định miễn phí thay anh/chị." },
  { k: "lien he|hotline|so dien thoai|goi dien|tu van vien|gap nguoi", a: "Anh/chị gọi ngay <a href='tel:0903983737'><b>0903 983 737</b></a> hoặc <a href='https://zalo.me/0903983737' target='_blank' rel='noopener'>chat Zalo</a> — cố vấn PaceLand trực máy. Hoặc bấm <i>Nhận tư vấn</i> bên dưới để em xin thông tin, PaceLand gọi lại ngay." }
];

var plChat = { open: false, step: null, lead: {} };

function plChatFindAnswer(text) {
  var q = plNorm(text);
  if (!q) return null;
  for (var i = 0; i < CHAT_SHORTCUTS.length; i++) {
    var keys = CHAT_SHORTCUTS[i].k.split("|");
    for (var j = 0; j < keys.length; j++) {
      if (q.indexOf(keys[j]) !== -1) return { a: CHAT_SHORTCUTS[i].a };
    }
  }
  /* Khớp với kho FAQ: chấm điểm theo số từ trùng */
  var qWords = q.split(" ").filter(function (w) { return w.length > 2; });
  var best = null, bestScore = 0;
  (window.FAQS || []).forEach(function (g) {
    (g.items || []).forEach(function (it) {
      var t = plNorm(it.q + " " + it.a);
      var score = 0;
      qWords.forEach(function (w) { if (t.indexOf(w) !== -1) score++; });
      if (score > bestScore) { bestScore = score; best = it; }
    });
  });
  if (best && bestScore >= 2) return { a: best.a };
  return null;
}

function plChatMsg(html, who) {
  var box = document.getElementById("plcMsgs");
  if (!box) return;
  var d = document.createElement("div");
  d.className = "plc-msg " + (who === "me" ? "me" : "bot");
  d.innerHTML = html;
  box.appendChild(d);
  box.scrollTop = box.scrollHeight;
}

function plChatChips(list) {
  var box = document.getElementById("plcMsgs");
  if (!box) return;
  var d = document.createElement("div");
  d.className = "plc-chips";
  d.innerHTML = list.map(function (c) { return '<button type="button" data-chip="' + c.v + '">' + c.t + "</button>"; }).join("");
  box.appendChild(d);
  box.scrollTop = box.scrollHeight;
}

function plChatGreet() {
  plChatMsg("Chào anh/chị 👋 Em là trợ lý PaceLand. Em có thể giúp gì hôm nay?");
  plChatChips([
    { t: "🏙 Tìm căn hộ phù hợp", v: "lead" },
    { t: "💰 Giá theo khu vực", v: "q:bảng giá căn hộ" },
    { t: "🏦 Tính lãi vay", v: "q:lãi suất vay" },
    { t: "🧭 Phong thuỷ theo tuổi", v: "q:phong thuỷ hướng nhà" },
    { t: "📞 Nhận tư vấn ngay", v: "lead" }
  ]);
}

function plChatLeadFlow(stage, value) {
  if (stage === "start") {
    plChat.step = "need";
    plChatMsg("Tuyệt! Để cố vấn tư vấn đúng, anh/chị đang quan tâm điều gì nhất?");
    plChatChips([
      { t: "Mua để ở", v: "need:Mua để ở" },
      { t: "Đầu tư", v: "need:Đầu tư" },
      { t: "Cho thuê / dòng tiền", v: "need:Dòng tiền cho thuê" },
      { t: "Bán / định giá căn đang có", v: "need:Bán - định giá" }
    ]);
  } else if (stage === "need") {
    plChat.lead.need = value;
    plChat.step = "budget";
    plChatMsg("<b>" + value + "</b> — ghi nhận ạ. Ngân sách dự kiến của anh/chị?");
    plChatChips([
      { t: "Dưới 5 tỉ", v: "budget:Dưới 5 tỉ" },
      { t: "5 – 10 tỉ", v: "budget:5-10 tỉ" },
      { t: "10 – 30 tỉ", v: "budget:10-30 tỉ" },
      { t: "Trên 30 tỉ", v: "budget:Trên 30 tỉ" }
    ]);
  } else if (stage === "budget") {
    plChat.lead.budget = value;
    plChat.step = "contact";
    plChatMsg("Cảm ơn anh/chị. Cho em xin <b>tên + số điện thoại</b> để cố vấn gọi lại trong ít phút (miễn phí, bảo mật):");
    var box = document.getElementById("plcMsgs");
    var f = document.createElement("div");
    f.className = "plc-leadform";
    f.innerHTML = '<input id="plcName" placeholder="Tên của anh/chị">' +
      '<input id="plcPhone" inputmode="tel" placeholder="Số điện thoại *">' +
      '<button type="button" id="plcSend">Gửi — nhận tư vấn ngay</button>' +
      '<small>Gửi là anh/chị đồng ý để PaceLand liên hệ theo <a href="/chinh-sach-bao-mat.html" target="_blank" rel="noopener">Chính sách bảo mật</a>.</small>';
    box.appendChild(f);
    box.scrollTop = box.scrollHeight;
    document.getElementById("plcSend").addEventListener("click", function () {
      var name = document.getElementById("plcName").value.trim();
      var phone = document.getElementById("plcPhone").value.trim();
      var btn = this;
      if (!/^0\d{8,10}$/.test(phone.replace(/[\s.]/g, ""))) {
        plChatMsg("Số điện thoại chưa đúng — anh/chị kiểm tra giúp em (bắt đầu bằng 0, đủ 9–11 số) 🙏");
        return;
      }
      btn.disabled = true; btn.textContent = "Đang gửi…";
      var payload = { source: "chat", name: name || "Khách chat", phone: phone, need: plChat.lead.need || "", loai_can: plChat.lead.budget || "", ua: navigator.userAgent.slice(0, 80) };
      var send = window.__plSubmitLead ? window.__plSubmitLead(payload) : Promise.resolve(true);
      send.then(function () {
        f.remove();
        plChat.step = null;
        plChatMsg("Đã gửi thành công ✅ Cố vấn PaceLand sẽ gọi <b>" + phone + "</b> trong ít phút. Cần ngay bây giờ: <a href='tel:0903983737'><b>0903 983 737</b></a> · <a href='https://zalo.me/0903983737' target='_blank' rel='noopener'>Zalo</a>");
      });
    });
  }
}

function plChatHandle(text) {
  plChatMsg(String(text).replace(/</g, "&lt;"), "me");
  if (plChat.step === "contact") {
    plChatMsg("Anh/chị điền vào ô tên + SĐT phía trên giúp em nhé 👆");
    return;
  }
  var hit = plChatFindAnswer(text);
  if (hit) {
    plChatMsg(hit.a);
    plChatChips([{ t: "📞 Nhận tư vấn từ chuyên gia", v: "lead" }]);
  } else {
    plChatMsg("Câu này em xin phép chuyển cho cố vấn trả lời trực tiếp cho chuẩn ạ. Anh/chị để lại SĐT nhé — hoặc gọi ngay <a href='tel:0903983737'><b>0903 983 737</b></a>.");
    plChatChips([{ t: "Để lại SĐT — nhận tư vấn", v: "lead" }]);
  }
}

function mountChat() {
  if (document.getElementById("plChat") || document.body.classList.contains("no-chat")) return;
  var w = document.createElement("div");
  w.id = "plChat";
  w.innerHTML =
    '<button id="plcToggle" aria-label="Chat với PaceLand">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>' +
      "<span>Hỏi PaceLand</span>" +
    "</button>" +
    '<div id="plcPanel" role="dialog" aria-label="Trợ lý PaceLand">' +
      '<div class="plc-head"><div><b>Trợ lý PaceLand</b><span>Thường trả lời ngay</span></div><button id="plcClose" aria-label="Đóng">✕</button></div>' +
      '<div id="plcMsgs"></div>' +
      '<div class="plc-input"><input id="plcText" placeholder="Nhập câu hỏi…" maxlength="300"><button id="plcGo" aria-label="Gửi">➤</button></div>' +
      '<div class="plc-foot"><a href="tel:0903983737">Gọi 0903 983 737</a> · <a href="https://zalo.me/0903983737" target="_blank" rel="noopener">Zalo</a></div>' +
    "</div>";
  document.body.appendChild(w);

  var greeted = false;
  document.getElementById("plcToggle").addEventListener("click", function () {
    plChat.open = !plChat.open;
    w.classList.toggle("open", plChat.open);
    if (plChat.open && !greeted) { greeted = true; plChatGreet(); }
    if (plChat.open) setTimeout(function () { var t = document.getElementById("plcText"); if (t) t.focus(); }, 150);
  });
  document.getElementById("plcClose").addEventListener("click", function () {
    plChat.open = false; w.classList.remove("open");
  });
  document.getElementById("plcMsgs").addEventListener("click", function (e) {
    var chip = e.target.closest("[data-chip]");
    if (!chip) return;
    var v = chip.getAttribute("data-chip");
    chip.parentElement.remove();
    if (v === "lead") { plChatMsg("Nhận tư vấn ngay", "me"); plChatLeadFlow("start"); }
    else if (v.indexOf("need:") === 0) plChatLeadFlow("need", v.slice(5));
    else if (v.indexOf("budget:") === 0) plChatLeadFlow("budget", v.slice(7));
    else if (v.indexOf("q:") === 0) plChatHandle(v.slice(2));
  });
  function sendText() {
    var t = document.getElementById("plcText");
    var val = (t.value || "").trim();
    if (!val) return;
    t.value = "";
    plChatHandle(val);
  }
  document.getElementById("plcGo").addEventListener("click", sendText);
  document.getElementById("plcText").addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); sendText(); }
  });
}

if (typeof window !== "undefined") {
  window.ICONS = ICONS; window.unsplashImg = unsplashImg; window.resolveImg = resolveImg;
  window.laDuAnThongTin = laDuAnThongTin; window.renderProjectCard = renderProjectCard; window.renderPostCard = renderPostCard; window.renderPartnerCard = renderPartnerCard;
  window.mountChrome = mountChrome;
}
