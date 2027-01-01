/* ============================================================
   PACELAND — Tương tác (interactions & page modules)
   ============================================================ */
(function () {
  "use strict";

  /* ---------- Alias router (chống soft-404 của hosting) ----------
     Hosting trả nội dung trang chủ cho mọi URL không tồn tại. Nếu trang chủ đang hiển thị
     ở một đường dẫn không đuôi (vd /tuyen-dung hoặc /du-an/the-prive/), chuyển sang bản .html. */
  var REDIRECTING = (function () {
    try {
      var p = location.pathname;
      var isHome = !!document.querySelector('link[rel="canonical"][href="https://paceland.vn/"]');
      if (!isHome || p === "/" || /\.[a-z0-9]+$/i.test(p)) return false;
      var target = p.replace(/\/+$/, "") + ".html";
      if (target === "/.html") return false;
      location.replace(target + location.search + location.hash);
      return true;
    } catch (e) { return false; }
  })();

  /* ---------- Reveal on scroll ---------- */
  var revealObserver = null;
  function initReveal() {
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
      return;
    }
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); revealObserver.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    scanReveal();
  }
  function scanReveal() {
    if (!revealObserver) return;
    document.querySelectorAll(".reveal:not([data-seen])").forEach(function (el) {
      el.setAttribute("data-seen", "1"); revealObserver.observe(el);
    });
  }
  if (typeof window !== "undefined") window.__plScanReveal = scanReveal;

  /* ---------- Hero Slider ---------- */
  function initHeroSlider() {
    var slider = document.getElementById("heroSlider");
    if (!slider) return;

    function run() {
      /* Build slides from HERO_SLIDES data if available */
      if (window.HERO_SLIDES && window.HERO_SLIDES.length) {
        var slidesDiv = slider.querySelector(".hs-slides");
        var capsDiv   = slider.querySelector(".hs-captions");
        var progsDiv  = slider.querySelector(".hs-progress");
        if (slidesDiv) slidesDiv.innerHTML = window.HERO_SLIDES.map(function (s) {
          return '<div class="hs-slide" style="background-image:url(\'' + s.img.replace(/'/g, "%27") + '\')"></div>';
        }).join("");
        if (capsDiv) {
          capsDiv.innerHTML = window.HERO_SLIDES.map(function () { return '<span class="hs-cap"></span>'; }).join("");
          var capEls = capsDiv.querySelectorAll(".hs-cap");
          window.HERO_SLIDES.forEach(function (s, i) { if (capEls[i]) capEls[i].textContent = s.caption || ""; });
        }
        if (progsDiv) progsDiv.innerHTML = window.HERO_SLIDES.map(function (_, i) {
          return '<button class="hs-prog" role="tab" aria-label="Slide ' + (i + 1) + '"></button>';
        }).join("");
      }

      var slides = slider.querySelectorAll(".hs-slide");
      var progs  = slider.querySelectorAll(".hs-prog");
      var caps   = slider.querySelectorAll(".hs-cap");
      if (!slides.length) return;

      var current = 0;
      var total   = slides.length;
      var timer   = null;
      var DURATION = 5000;

      function activate(idx) {
        slides[idx].classList.add("active");
        caps[idx].classList.add("active");
        requestAnimationFrame(function () { progs[idx].classList.add("active"); });
      }
      function deactivate(idx) {
        slides[idx].classList.remove("active");
        progs[idx].classList.remove("active");
        caps[idx].classList.remove("active");
      }
      function goTo(idx) {
        deactivate(current);
        current = (idx + total) % total;
        activate(current);
        clearTimeout(timer);
        timer = setTimeout(function () { goTo(current + 1); }, DURATION);
      }

      slides.forEach(function (s) { s.classList.remove("active"); });
      progs.forEach(function (p)  { p.classList.remove("active"); });
      caps.forEach(function (c)   { c.classList.remove("active"); });
      activate(0);
      timer = setTimeout(function () { goTo(1); }, DURATION);

      progs.forEach(function (p, i) {
        p.addEventListener("click", function () {
          if (i === current) return;
          clearTimeout(timer);
          deactivate(current);
          current = i;
          activate(current);
          timer = setTimeout(function () { goTo(current + 1); }, DURATION);
        });
      });

      slider.addEventListener("mouseenter", function () { clearTimeout(timer); });
      slider.addEventListener("mouseleave", function () {
        timer = setTimeout(function () { goTo(current + 1); }, DURATION);
      });
    }

    /* Fetch fresh slides from GitHub if repo is configured in data.js */
    var repo = window.HERO_SLIDES_REPO;
    var branch = window.HERO_SLIDES_BRANCH || "main";
    if (repo) {
      var url = "https://raw.githubusercontent.com/" + repo + "/" + branch + "/assets/data/hero-slides.json?t=" + Date.now();
      fetch(url, { cache: "no-cache" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) { if (data && Array.isArray(data) && data.length) window.HERO_SLIDES = data; run(); })
        .catch(function () { run(); });
      return;
    }

    run();
  }

  /* ---------- Header scroll + auto-hide ---------- */
  function initHeaderScroll() {
    var header = document.getElementById("siteHeader");
    if (!header) return;
    var last = window.scrollY;
    var onScroll = function () {
      var y = window.scrollY;
      header.classList.toggle("scrolled", y > 24);
      header.classList.toggle("header--hidden", y > 120 && y > last);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Image fade on load ---------- */
  function initImageFade() {
    var sel = ".hero-visual img, .pcard__media img, .icard__media img, .ifeature__media img, .gallery img, .article img, .media-shot img";
    document.querySelectorAll(sel).forEach(function (img) {
      img.classList.add("img-fade");
      if (img.complete && img.naturalWidth > 0) {
        img.classList.add("loaded");
      } else {
        img.addEventListener("load", function () { img.classList.add("loaded"); });
      }
    });
  }

  /* ---------- Hero parallax ---------- */
  function initParallax() {
    if (window.innerWidth < 920) return;
    var img = document.querySelector(".hero-visual .frame img");
    if (!img) return;
    img.style.height = "110%";
    img.style.marginTop = "-5%";
    img.classList.add("parallax-img");
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (!ticking) {
        requestAnimationFrame(function () {
          var pct = Math.min(window.scrollY / window.innerHeight, 1);
          img.style.transform = "translateY(" + (pct * 8) + "%)";
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  /* ---------- Mobile menu ---------- */
  function initMobileMenu() {
    var burger = document.getElementById("burger");
    var nav = document.getElementById("mobileNav");
    if (!burger || !nav) return;
    var toggle = function (open) {
      burger.classList.toggle("open", open);
      nav.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.classList.toggle("no-scroll", open);
    };
    burger.addEventListener("click", function () { toggle(!nav.classList.contains("open")); });
    nav.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { toggle(false); }); });

    /* Esc đóng menu rồi trả con trỏ về nút mở, nếu không người dùng
       bàn phím bị kẹt lại giữa trang. */
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !nav.classList.contains("open")) return;
      toggle(false);
      burger.focus();
    });

    /* Xoay ngang máy tính bảng là nút mở menu biến mất theo CSS, mà
       body vẫn còn khoá cuộn và tấm menu vẫn phủ màn hình. Hỏi thẳng
       CSS xem nút còn hiện không, khỏi phải chép lại mốc bề rộng ở
       hai nơi (bản tiếng Việt 1120px, bản tiếng Anh 1023px). */
    window.addEventListener("resize", function () {
      if (nav.classList.contains("open") && getComputedStyle(burger).display === "none") toggle(false);
    });
  }

  /* ---------- Favorites ---------- */
  function getFavs() { try { return JSON.parse(localStorage.getItem("pl_favs") || "[]"); } catch (e) { return []; } }
  function initFavorites() {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-fav]");
      if (!btn) return;
      e.preventDefault();
      btn.classList.toggle("on");
    });
  }

  /* ---------- Count up ---------- */
  function initCounters() {
    var els = document.querySelectorAll("[data-count]");
    if (!els.length) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, target = parseFloat(el.getAttribute("data-count")), dec = (target % 1 !== 0) ? 1 : 0;
        var start = null, dur = 1400;
        function step(ts) {
          if (!start) start = ts;
          var pr = Math.min((ts - start) / dur, 1);
          var eased = 1 - Math.pow(1 - pr, 3);
          el.textContent = (target * eased).toFixed(dec).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
          if (pr < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        io.unobserve(el);
      });
    }, { threshold: 0.5 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ================================================================
     TRACKING & LEAD PIPELINE
     - UTM first-touch lưu localStorage (biết lead đến từ quảng cáo nào)
     - GA4 / Google Ads / Meta Pixel nạp khi có ID trong SITE.tracking
     - Lead gửi tới SITE.leadEndpoint (Google Apps Script -> Sheet + email)
       và/hoặc SITE.formEndpoint (Formspree); có honeypot + chặn gửi quá nhanh
     ================================================================ */

  var PAGE_LOADED_AT = Date.now();
  var BAN_CHINH_SACH = "01/01/2027"; /* ngày áp dụng ghi trên chinh-sach-bao-mat.html; sửa chính sách thì sửa cả hai, trang 3D cũng vậy */

  var ATTR_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid", "ttclid", "msclkid"];
  /* name: "localStorage" | "sessionStorage" — truy cập trong try vì trình duyệt chặn cookie sẽ ném lỗi ngay khi đọc window.localStorage */
  function readJSON(name, key) { try { return JSON.parse(window[name].getItem(key) || "null"); } catch (e) { return null; } }
  function writeJSON(name, key, v) { try { window[name].setItem(key, JSON.stringify(v)); } catch (e) {} }
  function hasKey(name, key) { try { return !!window[name].getItem(key); } catch (e) { return true; } }
  /* ---------- Khách tắt đo lường ----------
     Nút ở /chinh-sach-bao-mat.html#tat-do-luong và /en/privacy.html ghi khoá này. Đã tắt thì không nạp mã đo của Google, Meta,
     TikTok và không nhớ nguồn dẫn. Trang 3D (3d/*.html) không nạp main.js nên tự đọc cùng khoá "pl_tat_do". */
  var TAT_DO = "pl_tat_do";
  function daTatDo() { try { return window.localStorage.getItem(TAT_DO) === "1"; } catch (e) { return false; } }
  function xoaDauDo() {
    [["localStorage", "pl_utm"], ["localStorage", "pl_first"], ["sessionStorage", "pl_last"]].forEach(function (k) { try { window[k[0]].removeItem(k[1]); } catch (e) {} });
    try {
      var mien = ["", "; domain=" + location.hostname, "; domain=." + location.hostname.replace(/^www\./, "")];
      document.cookie.split(";").forEach(function (c) {
        var ten = c.split("=")[0].trim();
        if (/^(_ga|_gid|_gat|_gcl|_fbp|_fbc|_ttp)/.test(ten)) mien.forEach(function (m) { document.cookie = ten + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + m; });
      });
    } catch (e) {}
  }
  function initTatDo() {
    document.querySelectorAll("[data-tat-do]").forEach(function (nut) {
      var bao = document.querySelector("[data-tat-bao]");
      var en = document.documentElement.lang === "en";
      var CHU = en
        ? { tat: "Turn off measurement in this browser", bat: "Turn measurement back on", dangBat: "Measurement is on. Your choice is remembered in this browser.", daTat: "Measurement is off. Google and Meta codes no longer load in this browser.", loi: "This browser does not allow the choice to be saved. Please use its privacy settings instead." }
        : { tat: "Tắt đo lường trên trình duyệt này", bat: "Bật lại đo lường", dangBat: "Đang bật. Lựa chọn được nhớ trên trình duyệt này.", daTat: "Đã tắt. Mã đo của Google và Meta không còn chạy trên trình duyệt này.", loi: "Trình duyệt không cho lưu lựa chọn này. Anh/chị dùng phần cài đặt riêng tư của trình duyệt giúp PaceLand." };
      var ve = function () {
        var t = daTatDo();
        nut.textContent = t ? CHU.bat : CHU.tat;
        nut.setAttribute("aria-pressed", t ? "true" : "false");
        if (bao) bao.textContent = t ? CHU.daTat : CHU.dangBat;
      };
      nut.addEventListener("click", function () {
        var tat = !daTatDo();
        try { if (tat) window.localStorage.setItem(TAT_DO, "1"); else window.localStorage.removeItem(TAT_DO); } catch (e) {}
        if (daTatDo() !== tat) { if (bao) bao.textContent = CHU.loi; return; }
        if (TR.ga4) window["ga-disable-" + TR.ga4] = tat; /* trang đang mở đã nạp mã thì dừng gửi ngay */
        if (tat) { try { if (window.fbq) fbq("consent", "revoke"); } catch (e) {} xoaDauDo(); }
        ve();
      });
      ve();
    });
  }

  function captureUtm() {
    if (daTatDo()) return;
    try {
      var qs = new URLSearchParams(location.search);
      var found = {};
      var has = false;
      ATTR_KEYS.forEach(function (k) { var v = qs.get(k); if (v) { found[k] = String(v).slice(0, 150); has = true; } });
      var ref = document.referrer || "";
      var external = !!ref && ref.indexOf(location.host) === -1;
      var stamp = { landing: location.pathname, ts: new Date().toISOString() };
      if (external) stamp.referrer = ref.split("?")[0].slice(0, 200);
      var careers = location.pathname.indexOf("/tuyen-dung") === 0;
      /* pl_utm: first-touch có UTM cho lead mua nhà — KHÔNG ghi từ trang tuyển dụng
         để chiến dịch tuyển dụng không bị tính nhầm cho lead mua nhà sau này */
      if (has && !careers && !hasKey("localStorage", "pl_utm")) writeJSON("localStorage", "pl_utm", Object.assign({}, found, stamp));
      /* pl_first: lần đầu vào site (kể cả truy cập trực tiếp) */
      if (!hasKey("localStorage", "pl_first")) writeJSON("localStorage", "pl_first", Object.assign({}, found, stamp));
      /* pl_last: nguồn của phiên hiện tại (last-touch) */
      if (!hasKey("sessionStorage", "pl_last") || has) writeJSON("sessionStorage", "pl_last", Object.assign({}, found, stamp));
    } catch (e) {}
  }
  function getUtm() {
    return readJSON("localStorage", "pl_utm") || {};
  }
  /* Attribution đầy đủ cho form ứng tuyển: { first, last } — không chứa PII */
  function getAttribution() {
    var first = readJSON("localStorage", "pl_first") || {};
    var utm = readJSON("localStorage", "pl_utm") || {};
    if (!first.utm_source && utm.utm_source) first = Object.assign({}, first, utm);
    return { first: first, last: readJSON("sessionStorage", "pl_last") || {} };
  }
  if (typeof window !== "undefined") window.__plAttribution = getAttribution;

  var TR = (SITE.tracking || {});
  function pixelInScope(list) {
    if (!list || !list.length) return true;
    var p = String(location.pathname || "").replace(/\.html$/i, "").replace(/\/index$/i, "/");
    for (var i = 0; i < list.length; i++) {
      var s = String(list[i] || "").trim().replace(/\.html$/i, "");
      if (s && p.indexOf(s) === 0) return true;
    }
    return false;
  }
  function initTracking() {
    if (daTatDo()) return;
    /* Google Analytics 4 + Google Ads (chung gtag.js) */
    var gid = TR.ga4 || TR.adsId;
    if (gid) {
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(gid);
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { dataLayer.push(arguments); };
      gtag("js", new Date());
      if (TR.ga4) gtag("config", TR.ga4);
      if (TR.adsId) gtag("config", TR.adsId);
    }
    /* Meta Pixel — chỉ nạp trên nhóm trang được chọn (tracking.metaPixelScope).
       Danh sách rỗng = gắn cho toàn site. So khớp theo tiền tố đường dẫn, bỏ đuôi .html. */
    if (TR.metaPixel && pixelInScope(TR.metaPixelScope)) {
      !(function (f, b, e, v, n, t) {
        if (f.fbq) return;
        n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n;
        n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
        t = b.createElement(e); t.async = true; t.src = v;
        b.getElementsByTagName(e)[0].parentNode.insertBefore(t, b.getElementsByTagName(e)[0]);
      })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
      fbq("init", TR.metaPixel);
      fbq("track", "PageView");
    }
    /* TikTok Pixel */
    if (TR.tiktokPixel) {
      !(function (w, d, t) {
        w.TiktokAnalyticsObject = t; var ttq = w[t] = w[t] || [];
        ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie"];
        ttq.setAndDefer = function (o, m) { o[m] = function () { o.push([m].concat(Array.prototype.slice.call(arguments, 0))); }; };
        for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
        ttq.load = function (id) {
          var u = "https://analytics.tiktok.com/i18n/pixel/events.js";
          ttq._i = ttq._i || {}; ttq._i[id] = []; ttq._i[id]._u = u; ttq._t = ttq._t || {}; ttq._t[id] = +new Date();
          var s = d.createElement("script"); s.async = true; s.src = u + "?sdkid=" + id + "&lib=" + t;
          var f = d.getElementsByTagName("script")[0]; f.parentNode.insertBefore(s, f);
        };
        ttq.load(TR.tiktokPixel); ttq.page();
      })(window, document, "ttq");
    }
  }

  /* Sự kiện analytics — KHÔNG truyền tên/SĐT/email vào params.
     Luôn đẩy vào dataLayer (sẵn cho GTM); gửi GA4 / Meta nếu đã cấu hình ID. */
  function track(evt, params) {
    var p = Object.assign({}, params || {});
    try { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: evt }, p)); } catch (e) {}
    try { if (window.gtag) gtag("event", evt, p); } catch (e) {}
    try { if (window.fbq) fbq("trackCustom", evt, p); } catch (e) {}
  }
  if (typeof window !== "undefined") window.__plTrack = track;

  function trackLead(params) {
    /* Đẩy vào dataLayer để GTM/GA4 đo được ngay cả khi chưa gắn gtag trực tiếp */
    try { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: "generate_lead" }, params || {})); } catch (e) {}
    try {
      if (window.gtag) {
        gtag("event", "generate_lead", params || {});
        if (TR.adsId && TR.adsLabel) gtag("event", "conversion", { send_to: TR.adsId + "/" + TR.adsLabel });
      }
    } catch (e) {}
    try { if (window.fbq) fbq("track", "Lead", params || {}); } catch (e) {}
  }

  function initClickTracking() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest("a[href]") : null;
      if (!a) return;
      var href = a.getAttribute("href") || "";
      var ctx = Object.assign({ page: location.pathname }, window.__plTrackContext || {});
      if (href.indexOf("tel:") === 0) track("phone_click", ctx);
      else if (href.indexOf("zalo.me") !== -1) track("zalo_click", ctx);
    }, true);
  }

  /* Gửi lead về mọi kênh đã cấu hình. Trả Promise<boolean>. */
  function submitLead(payload, opts) {
    payload = payload || {};
    var isApplication = !!(opts && opts.kind === "application") || payload.kind === "application";
    var isNonBuyer = isApplication || !!(opts && opts.kind === "partner");
    payload.page = payload.page || location.pathname;
    payload.utm = getUtm();
    payload.sentAt = new Date().toISOString();
    payload.dong_y = "Chính sách bảo mật, bản " + BAN_CHINH_SACH; /* bằng chứng khách đồng ý với bản nào, kèm giờ gửi ở trên */
    var jobs = [];
    var lep = SITE.leadEndpoint || "";
    if (lep && /^https:\/\//.test(lep)) {
      jobs.push(fetch(lep, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" }, /* tránh preflight với Apps Script */
        body: JSON.stringify(payload)
      }).then(function (r) {
        if (!r.ok) return false;
        /* Apps Script trả 200 kèm {ok:false} khi lỗi — đọc JSON nếu có */
        return r.json().then(function (j) { return !(j && j.ok === false); }, function () { return true; });
      }).catch(function () { return false; }));
    }
    /* Hồ sơ ứng tuyển dùng form Formspree riêng nếu đã cấu hình (tách quota khỏi lead mua nhà) */
    var fep = (isApplication && SITE.careersEndpoint) ? SITE.careersEndpoint : (SITE.formEndpoint || "");
    if (fep && fep.indexOf("your-form-id") === -1) {
      var fd = new FormData();
      Object.keys(payload).forEach(function (k) {
        fd.append(k, typeof payload[k] === "object" ? JSON.stringify(payload[k]) : payload[k]);
      });
      jobs.push(fetch(fep, { method: "POST", body: fd, headers: { Accept: "application/json" } })
        .then(function (r) { return r.ok; }).catch(function () { return false; }));
    }
    /* deferTrack: form se chuyen sang trang cam on, de trang do ban su kien -> khong dem hai lan */
    if (!isNonBuyer && !(opts && opts.deferTrack)) trackLead({ source: payload.source || "form" });
    if (opts && opts.kind === "partner") track("partner_apply_submit", { page: location.pathname });
    if (!jobs.length) return Promise.resolve(true); /* demo mode — chưa cấu hình kênh nhận */
    return Promise.all(jobs).then(function (rs) {
      return rs.some(function (x) { return x; });
    });
  }
  if (typeof window !== "undefined") window.__plSubmitLead = submitLead;

  /* ---------- Trang cảm ơn sau khi gửi form ----------
     SITE.thankYouPage rỗng = tắt, form gửi xong vẫn báo thành công ngay tại chỗ.
     Form không muốn rời trang thì đặt data-thankyou="off". */
  var TY_KEY = "pl_ty";
  var TY_TTL = 30 * 60 * 1000; /* ngữ cảnh cũ hơn 30 phút coi như khách vào thẳng */

  function thankYouUrl(form) {
    var page = String(SITE.thankYouPage || "").trim();
    if (!page || page.charAt(0) !== "/") return "";
    if (!form) return page;
    if (form.getAttribute("data-thankyou") === "off") return "";
    /* Hồ sơ đối tác và hồ sơ ứng tuyển có luồng riêng, lời cảm ơn khác hẳn lead mua nhà */
    if (form.getAttribute("data-lead-kind")) return "";
    /* Đăng ký nhận tin (chỉ có email) không phải yêu cầu tư vấn, giữ nguyên tại chỗ */
    if (!form.querySelector("[name=phone]")) return "";
    var here = location.pathname.replace(/\.html$/i, "");
    if (here === page.replace(/\.html$/i, "")) return ""; /* đang ở chính trang cảm ơn */
    return page;
  }

  /* Ghi ngữ cảnh để trang cảm ơn xưng hô đúng và dẫn khách quay lại chỗ cũ.
     Chỉ giữ tên gọi để hiển thị; KHÔNG lưu số điện thoại, KHÔNG gửi vào analytics. */
  function rememberLead(payload) {
    try {
      var ten = String(payload.name || "").trim().split(/\s+/).pop() || "";
      sessionStorage.setItem(TY_KEY, JSON.stringify({
        source: payload.source || "form",
        du_an: payload.du_an || "",
        can: payload.can || "",
        ten: ten,
        from: location.pathname + location.search,
        t: Date.now()
      }));
    } catch (e) {}
  }

  function initThankYou() {
    var root = document.querySelector("[data-thank-you]");
    if (!root) return;
    var d = null;
    try { d = JSON.parse(sessionStorage.getItem(TY_KEY) || "null"); } catch (e) {}
    if (d && (!d.t || Date.now() - d.t > TY_TTL)) d = null;

    /* Bỏ ẩn cả phần bao ngoài, vì chỗ gắn data-* có thể nằm trong một khối đang hidden */
    var set = function (sel, txt) {
      var el = root.querySelector(sel);
      if (!el || !txt) return;
      el.textContent = txt;
      for (var n = el; n && n !== root; n = n.parentElement) n.hidden = false;
    };
    if (d) {
      if (d.ten) set("[data-ty-ten]", "Cảm ơn anh/chị " + d.ten + ". "); /* dấu cách cuối để đọc liền câu dẫn */
      /* Nhãn căn đã gồm tên toà nên không ghép thêm tên dự án, tránh lặp chữ */
      var ve = d.can || d.du_an || "";
      if (ve) set("[data-ty-ve]", ve);
      /* Nút quay lại: chỉ nhận đường dẫn nội bộ do chính site ghi ra */
      var back = root.querySelector("[data-ty-back]");
      if (back && /^\/[^\/]/.test(String(d.from || ""))) {
        back.setAttribute("href", d.from);
        back.hidden = false;
      }
      /* Đo chuyển đổi tại đây thay vì ở trang gửi, để đếm đúng một lần dù khách tải lại trang */
      if (!d.done) {
        trackLead({ source: d.source || "form" });
        d.done = 1;
        try { sessionStorage.setItem(TY_KEY, JSON.stringify(d)); } catch (e) {}
      }
    }
    track("thank_you_view", { source: (d && d.source) || "truc-tiep" });
  }

  function initForms() {
    document.querySelectorAll("form[data-pace-form]").forEach(function (form) {
      /* Honeypot chống bot: field ẩn, bot điền -> loại */
      if (!form.querySelector("[name=website]")) {
        var hp = document.createElement("input");
        hp.type = "text"; hp.name = "website"; hp.tabIndex = -1; hp.autocomplete = "off";
        hp.setAttribute("aria-hidden", "true");
        hp.style.cssText = "position:absolute;left:-5000px;opacity:0;height:0;width:0;pointer-events:none";
        form.appendChild(hp);
      }
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var hpv = form.querySelector("[name=website]");
        if ((hpv && hpv.value) || Date.now() - PAGE_LOADED_AT < 3000) return; /* bot */
        var btn = form.querySelector("[type=submit]");
        var ok = form.querySelector(".form-success");
        var err = form.querySelector(".form-error");
        if (err) err.hidden = true;
        var reset = function () { if (btn) { btn.disabled = false; btn.innerHTML = btn.getAttribute("data-label") || "Gửi"; } };
        var goTy = thankYouUrl(form);
        var taiCho = form.getAttribute("data-thankyou") === "off"; /* cảm ơn ngay tại form: gửi được mới tính là một khách */
        var done = function (sent) {
          reset();
          if (sent) {
            if (goTy) { rememberLead(payload); location.replace(goTy); return; } /* replace: bấm Back không quay lại form vừa gửi */
            if (taiCho && !kind) trackLead({ source: payload.source });
            if (ok) { ok.classList.add("show"); ok.scrollIntoView({ behavior: "smooth", block: "center" }); }
            form.reset();
            return;
          }
          /* Gửi thất bại: giữ nguyên dữ liệu, chỉ đường gọi / Zalo */
          if (!err) {
            err = document.createElement("p");
            err.className = "form-error";
            err.setAttribute("role", "alert");
            err.style.cssText = "margin-top:.8rem;padding:.75rem 1rem;border:1px solid rgba(176,0,22,.35);border-radius:4px;color:#B00016;font-weight:600;font-size:.92rem;background:rgba(176,0,22,.05)";
            (btn && btn.parentNode ? btn.parentNode : form).appendChild(err);
          }
          err.innerHTML = 'Chưa gửi được thông tin. Vui lòng thử lại hoặc gọi <a href="tel:' + SITE.hotlineRaw + '" style="color:inherit;text-decoration:underline">' + SITE.hotline + '</a> / nhắn <a href="' + SITE.zalo + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">Zalo</a>.';
          err.hidden = false;
        };
        if (btn) { btn.setAttribute("data-label", btn.innerHTML); btn.disabled = true; btn.textContent = "Đang gửi…"; }
        var payload = { source: form.getAttribute("data-lead-source") || "form" };
        new FormData(form).forEach(function (v, k) { if (k !== "website" && v) payload[k] = v; });
        var kind = form.getAttribute("data-lead-kind") || "";
        var sendOpts = { deferTrack: !!goTy || taiCho };
        if (kind) sendOpts.kind = kind;
        try { submitLead(payload, sendOpts).then(done, function () { done(false); }); }
        catch (x) { done(false); }
      });
    });
  }

  /* ---------- Lightbox ---------- */
  var lb = { items: [], idx: 0, el: null };

  /* Ba biểu tượng của lightbox để SẴN ở đây thay vì lấy từ ICONS.
     ICONS nằm trong components.js, mà trang tiếng Anh KHÔNG nạp file
     đó (components.js dựng header/chân trang bản tiếng Việt). Trước
     đây không lộ ra vì trang /en/ chưa có ảnh nào phóng to được, nên
     initLightbox thoát ngay ở dòng kiểm tra triggers rỗng phía trên.
     Từ lúc trang dự án tiếng Anh có ảnh (21/12/2026) thì hàm chạy
     tiếp và ném ReferenceError — hỏng cả lightbox LẪN scanReveal()
     đứng ngay sau nó trong khối khởi động.
     Vẫn ưu tiên ICONS khi có, để không lệch nét với phần còn lại. */
  function bieuTuongLb(ten, duPhong) {
    return (typeof ICONS !== "undefined" && ICONS && ICONS[ten]) || duPhong;
  }
  var SVG_LB = {
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    chevronLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
    chevronRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>'
  };

  function initLightbox() {
    var triggers = Array.prototype.slice.call(document.querySelectorAll("[data-lightbox]"));
    if (!triggers.length) return;
    lb.items = triggers.map(function (t) { return t.getAttribute("href") || t.getAttribute("data-src"); });
    /* Nhãn theo ngôn ngữ của trang: ba nút này là chữ duy nhất trong
       lightbox, để tiếng Việt trên trang /en/ thì trình đọc màn hình
       đọc sai thứ tiếng. */
    var en = (document.documentElement.getAttribute("lang") || "").toLowerCase().indexOf("en") === 0;
    var nhan = en
      ? { dong: "Close", truoc: "Previous image", sau: "Next image" }
      : { dong: "Đóng", truoc: "Trước", sau: "Sau" };
    var el = document.createElement("div");
    el.className = "lightbox";
    el.innerHTML =
      '<button class="lb-close" type="button" aria-label="' + nhan.dong + '">' + bieuTuongLb("x", SVG_LB.x) + "</button>" +
      '<button class="lb-nav lb-prev" type="button" aria-label="' + nhan.truoc + '">' + bieuTuongLb("chevronLeft", SVG_LB.chevronLeft) + "</button>" +
      '<img src="data:," alt="">' +
      '<button class="lb-nav lb-next" type="button" aria-label="' + nhan.sau + '">' + bieuTuongLb("chevronRight", SVG_LB.chevronRight) + "</button>";
    document.body.appendChild(el);
    lb.el = el;
    var img = el.querySelector("img");
    var show = function (i) { lb.idx = (i + lb.items.length) % lb.items.length; img.src = lb.items[lb.idx]; };
    triggers.forEach(function (t, i) {
      t.addEventListener("click", function (e) { e.preventDefault(); show(i); el.classList.add("open"); document.body.classList.add("no-scroll"); });
    });
    var close = function () { el.classList.remove("open"); document.body.classList.remove("no-scroll"); };
    el.querySelector(".lb-close").addEventListener("click", close);
    el.querySelector(".lb-prev").addEventListener("click", function () { show(lb.idx - 1); });
    el.querySelector(".lb-next").addEventListener("click", function () { show(lb.idx + 1); });
    el.addEventListener("click", function (e) { if (e.target === el) close(); });
    document.addEventListener("keydown", function (e) {
      if (!el.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") show(lb.idx + 1);
      if (e.key === "ArrowLeft") show(lb.idx - 1);
    });
  }

  /* ---------- Helpers ---------- */
  function qs(name) { return new URLSearchParams(location.search).get(name); }
  function fill(id, html) { var el = document.getElementById(id); if (el) el.innerHTML = html; }

  /* ---------- HOME: featured projects + latest posts + search ---------- */
  function renderFeatured() {
    var grid = document.getElementById("featuredProjects");
    if (!grid) return;
    var feat = PROJECTS.filter(function (p) { return p.offmarket || p.badge === "Biên lợi nhuận cao"; }).slice(0, 6);
    if (feat.length < 6) feat = PROJECTS.slice(0, 6);
    grid.innerHTML = feat.map(renderProjectCard).join("");
  }
  function renderLatestPosts() {
    var grid = document.getElementById("latestPosts");
    if (!grid) return;
    grid.innerHTML = POSTS.slice(0, 3).map(function (p) { return renderPostCard(p, false); }).join("");
  }
  function initHomeSearch() {
    var form = document.getElementById("homeSearch");
    if (!form) return;
    populateSelect(form.querySelector("[name=area]"), FILTERS.area);
    populateSelect(form.querySelector("[name=type]"), FILTERS.type);
    populateSelect(form.querySelector("[name=price]"), FILTERS.price);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var p = new URLSearchParams();
      ["area", "type", "price"].forEach(function (k) {
        var v = form.querySelector("[name=" + k + "]").value;
        if (v && v.indexOf("Tất cả") === -1 && v.indexOf("Mọi") === -1) p.set(k, v);
      });
      location.href = "du-an.html" + (p.toString() ? "?" + p.toString() : "");
    });
  }
  function populateSelect(sel, arr, val) {
    if (!sel) return;
    sel.innerHTML = arr.map(function (o) { return '<option' + (o === val ? " selected" : "") + ">" + o + "</option>"; }).join("");
  }

  /* ---------- PROJECT LISTING ---------- */
  function priceBucket(v) {
    if (!v) return ""; /* chưa công bố giá — không khớp bucket nào khi lọc */
    if (v < 10) return "Dưới 10 tỉ";
    if (v < 30) return "10 – 30 tỉ";
    if (v < 60) return "30 – 60 tỉ";
    return "Trên 60 tỉ";
  }
  function initProjectListing() {
    var root = document.getElementById("projectListing");
    if (!root) return;
    var grid = document.getElementById("projectGrid");
    var fArea = root.querySelector("[name=area]"), fSeg = root.querySelector("[name=segment]"),
        fType = root.querySelector("[name=type]"), fPrice = root.querySelector("[name=price]"),
        fSearch = root.querySelector("[name=q]"), countEl = document.getElementById("resultCount"),
        resetBtn = document.getElementById("resetFilters");
    populateSelect(fArea, FILTERS.area, qs("area") || undefined);
    populateSelect(fSeg, FILTERS.segment, qs("segment") || undefined);
    populateSelect(fType, FILTERS.type, qs("type") || undefined);
    populateSelect(fPrice, FILTERS.price, qs("price") || undefined);
    if (qs("q") && fSearch) fSearch.value = qs("q");

    function apply() {
      var a = fArea.value, s = fSeg.value, t = fType.value, pr = fPrice.value,
          q = (fSearch.value || "").trim().toLowerCase();
      var list = PROJECTS.filter(function (p) {
        if (a.indexOf("Tất cả") === -1 && p.area !== a) return false;
        if (s.indexOf("Mọi") === -1 && p.segment !== s) return false;
        if (t.indexOf("Mọi") === -1 && p.type !== t) return false;
        if (pr.indexOf("Mọi") === -1 && priceBucket(p.priceValue) !== pr) return false;
        if (q && (p.name + " " + p.location + " " + p.developer).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });
      grid.innerHTML = list.length ? list.map(renderProjectCard).join("")
        : '<div class="empty"><div class="gem"></div><h3>Không tìm thấy dự án phù hợp</h3><p>Hãy thử nới lỏng bộ lọc hoặc liên hệ để chúng tôi tư vấn riêng từ quỹ hàng giao dịch kín.</p></div>';
      if (countEl) countEl.innerHTML = "<em>" + list.length + "</em> dự án phù hợp";
      scanReveal();
    }
    [fArea, fSeg, fType, fPrice].forEach(function (el) { el && el.addEventListener("change", apply); });
    if (fSearch) fSearch.addEventListener("input", apply);
    if (resetBtn) resetBtn.addEventListener("click", function () {
      [fArea, fSeg, fType, fPrice].forEach(function (el) { if (el) el.selectedIndex = 0; });
      if (fSearch) fSearch.value = ""; apply();
    });
    apply();
  }

  /* ---------- PROJECT DETAIL ---------- */
  function initProjectDetail() {
    var root = document.getElementById("projectDetail");
    if (!root) return;
    var p = PROJECTS.filter(function (x) { return x.id === qs("id"); })[0] || PROJECTS[0];
    document.title = p.name + " — PaceLand";

    var g = p.gallery && p.gallery.length ? p.gallery : [p.cover];
    var R = window.resolveImg || ph;
    var galleryHtml =
      '<a class="main" href="' + R(g[0], 1600) + '" data-lightbox>' + unsplashImg(g[0], 1200, p.name) + "</a>" +
      '<a href="' + R(g[1] || g[0], 1600) + '" data-lightbox>' + unsplashImg(g[1] || g[0], 700, p.name) + "</a>" +
      '<a href="' + R(g[2] || g[0], 1600) + '" data-lightbox>' + unsplashImg(g[2] || g[0], 700, p.name) +
        (g.length > 3 ? '<span class="more">+' + (g.length - 2) + " ảnh</span>" : "") + "</a>";
    for (var i = 3; i < g.length; i++) {
      galleryHtml += '<a href="' + R(g[i], 1600) + '" data-lightbox hidden></a>';
    }
    fill("pdGallery", galleryHtml);

    fill("pdBreadcrumb", p.name);
    fill("pdTitle", p.name);
    fill("pdLoc", ICONS.pin + " " + p.location);
    fill("pdTags", statusPillEl(p) + (p.badge ? '<span class="pill pill--gold">' + p.badge + "</span>" : ""));
    fill("pdShort", p.short);
    fill("pdDesc", p.description.map(function (t) { return "<p>" + t + "</p>"; }).join(""));
    fill("pdSpecs",
      specCell("Mức giá", p.priceText) + specCell("Loại hình", p.type) +
      specCell("Quy mô", p.beds) + specCell("Diện tích", p.size) +
      specCell("Phân khúc", p.segment) + specCell("Bàn giao", p.handover) +
      specCell("Khu vực", p.area) + specCell("Chủ đầu tư", p.developer));
    fill("pdAmenities", p.amenities.map(function (a) { return "<li>" + ICONS.check + "<span>" + a + "</span></li>"; }).join(""));
    var zw = document.getElementById("pdZonesWrap");
    if (zw && p.zones && p.zones.length) {
      zw.hidden = false;
      fill("pdZones", p.zones.map(function (z) {
        var head = '<strong style="font-family:var(--head)">' + z.name + "</strong>" +
          (z.status ? ' <span class="pill" style="margin-left:.4rem">' + z.status + "</span>" : "");
        var body = (z.type ? z.type : "") + (z.note ? (z.type ? " — " : "") + z.note : "");
        var link = z.link ? ' <a href="' + z.link + '"' + (z.link.indexOf("http") === 0 ? ' target="_blank" rel="noopener"' : "") + ' style="color:var(--red);font-weight:600;white-space:nowrap">Xem chi tiết →</a>' : "";
        return '<div style="border:1px solid var(--line-soft);border-radius:10px;padding:.85rem 1rem;background:var(--white)">' +
          "<div>" + head + "</div>" +
          (body || link ? '<div style="margin-top:.3rem;color:var(--ink-soft);font-size:.92rem">' + body + link + "</div>" : "") +
          "</div>";
      }).join(""));
    }
    fill("pdPrice", p.priceText + "<small>" + p.size + " · " + p.beds + "</small>");
    var pf = document.getElementById("pdProjectField"); if (pf) pf.value = p.name;

    var related = PROJECTS.filter(function (x) { return x.id !== p.id && x.area === p.area; });
    if (related.length < 3) related = PROJECTS.filter(function (x) { return x.id !== p.id; });
    fill("pdRelated", related.slice(0, 3).map(renderProjectCard).join(""));
    scanReveal();
  }
  function specCell(k, v) { return '<div class="c"><div class="k">' + k + '</div><div class="val">' + v + "</div></div>"; }
  function statusPillEl(p) {
    if (p.status === "Giao dịch kín") return '<span class="pill pill--red">' + ICONS.lock + " Giao dịch kín</span>";
    if (p.status === "Sắp ra mắt") return '<span class="pill pill--gold">Sắp ra mắt</span>';
    return '<span class="pill">' + p.status + "</span>";
  }

  /* ---------- POST LISTING ---------- */
  function initPostListing() {
    var root = document.getElementById("postListing");
    if (!root) return;
    var feat = document.getElementById("postFeatured");
    var grid = document.getElementById("postGrid");
    var cats = ["Tất cả"].concat(POSTS.map(function (p) { return p.category; }).filter(function (v, i, a) { return a.indexOf(v) === i; }));
    var chipWrap = document.getElementById("postChips");
    var active = "Tất cả";
    if (chipWrap) chipWrap.innerHTML = cats.map(function (c) { return '<button class="chip' + (c === active ? " active" : "") + '" data-cat="' + c + '">' + c + "</button>"; }).join("");

    function draw() {
      var list = POSTS.filter(function (p) { return active === "Tất cả" || p.category === active; });
      if (feat) feat.innerHTML = (active === "Tất cả" && list[0]) ? renderPostCard(list[0], true) : "";
      var rest = (active === "Tất cả") ? list.slice(1) : list;
      if (grid) grid.innerHTML = rest.map(function (p) { return renderPostCard(p, false); }).join("");
      scanReveal();
    }
    if (chipWrap) chipWrap.addEventListener("click", function (e) {
      var c = e.target.closest("[data-cat]"); if (!c) return;
      active = c.getAttribute("data-cat");
      chipWrap.querySelectorAll(".chip").forEach(function (x) { x.classList.toggle("active", x === c); });
      draw();
    });
    draw();
  }

  /* ---------- POST DETAIL ---------- */
  function initPostDetail() {
    var root = document.getElementById("postDetail");
    if (!root) return;
    var post = POSTS.filter(function (x) { return x.id === qs("id"); })[0] || POSTS[0];
    document.title = post.title + " — PaceLand";
    fill("psBreadcrumb", post.title);
    fill("psCat", post.category);
    fill("psTitle", post.title);
    fill("psMeta", "<span>" + post.date + '</span><span class="dot"></span><span>' + post.readtime + "</span>");
    fill("psCover", unsplashImg(post.cover, 1400, post.title));
    fill("psBody", post.body.map(renderBlock).join(""));
    var rel = POSTS.filter(function (x) { return x.id !== post.id; }).slice(0, 3);
    fill("psRelated", rel.map(function (p) { return renderPostCard(p, false); }).join(""));
    scanReveal();
  }
  function renderBlock(b) {
    if (b.t === "p") return "<p>" + b.c + "</p>";
    if (b.t === "h") return "<h2>" + b.c + "</h2>";
    if (b.t === "q") return "<blockquote>" + b.c + "</blockquote>";
    if (b.t === "ul") return '<ul class="bullets">' + b.c.map(function (i) { return "<li>" + i + "</li>"; }).join("") + "</ul>";
    if (b.t === "table" && b.c && b.c.rows) {
      var thead = (b.c.head || []).map(function (h) { return "<th>" + h + "</th>"; }).join("");
      var trows = b.c.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("");
      return '<div class="post-table-wrap"><table class="post-table">' + (thead ? "<thead><tr>" + thead + "</tr></thead>" : "") + "<tbody>" + trows + "</tbody></table></div>";
    }
    return "";
  }
  if (typeof window !== "undefined") window.__plRenderBlock = renderBlock;

  /* ---------- CAREERS ---------- */
  /* ---------- FAQ accordion ---------- */
  function initFAQ() {
    var root = document.getElementById("faqList");
    if (!root || typeof FAQS === "undefined") return;
    root.innerHTML = FAQS.map(function (g) {
      return '<div class="faq-group-title">' + g.group + "</div>" +
        g.items.map(function (it) {
          return '<div class="faq-item">' +
            '<button class="faq-q" type="button"><span>' + it.q + '</span><span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></span></button>' +
            '<div class="faq-a"><div class="faq-a-inner">' + it.a + "</div></div>" +
          "</div>";
        }).join("");
    }).join("");
    root.addEventListener("click", function (e) {
      var q = e.target.closest(".faq-q");
      if (!q) return;
      var item = q.parentElement;
      var ans = item.querySelector(".faq-a");
      item.classList.toggle("open");
    });
    scanReveal();
  }

  /* ---------- Float back-to-top ---------- */
  function initFloatTop() {
    var btn = document.getElementById("fcTop");
    if (!btn) return;
    var onScroll = function () { btn.classList.toggle("show", window.scrollY > 600); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    btn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  }

  /* ---------- Apply editable page content (from CMS "Trang" tab) ---------- */
  function applyPageContent() {
    if (typeof PAGES === "undefined") return;
    var map = { "index.html": "home", "gioi-thieu.html": "about", "doi-tac.html": "partner", "faq.html": "faq", "lien-he.html": "contact" };
    var file = location.pathname.split("/").pop() || "index.html";
    var pg = map[file]; if (!pg || !PAGES[pg]) return;
    var vals = {}; PAGES[pg].fields.forEach(function (f) { vals[f.k] = f.value; });
    document.querySelectorAll("[data-edit]").forEach(function (el) {
      var k = el.getAttribute("data-edit");
      if (vals[k] != null) el.textContent = vals[k];
    });
  }

  /* ---------- Boot ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    if (REDIRECTING) return; /* đang chuyển sang bản .html — không đo, không ghi UTM hai lần */
    if (typeof mountChrome === "function") mountChrome();
    captureUtm();
    initTracking();
    initClickTracking();
    applyPageContent();
    initHeroSlider();
    initHeaderScroll();
    initMobileMenu();
    initReveal();
    initImageFade();
    initParallax();
    initFavorites();
    initForms();
    initThankYou();
    initTatDo();
    initCounters();
    renderFeatured();
    renderLatestPosts();
    initHomeSearch();
    initProjectListing();
    initProjectDetail();
    initPostListing();
    initPostDetail();
    initFAQ();
    initFloatTop();
    initLightbox();
    scanReveal();
  });
})();
