/* Chính sách bảo mật, điều khoản sử dụng và quyền sở hữu: hai trang tiếng Việt, hai trang tiếng Anh, link ở chân mọi trang,
   câu đồng ý cạnh mọi form, nút tắt đo lường. Trang nói gì thì website phải làm đúng vậy. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ROOT, loadData, read, exists, visibleText } from "./_load.mjs";

const SITE = loadData().SITE || {};
const BM = "chinh-sach-bao-mat.html", DK = "dieu-khoan-su-dung.html";
const quet = (dir, sau = true) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
  const rel = dir ? dir + "/" + e.name : e.name;
  return e.isDirectory() ? (sau ? quet(rel) : []) : e.name.endsWith(".html") ? [rel] : [];
});
const TRANG = [...quet("", false).filter((f) => f !== "admin.html"), ...["bai-viet", "du-an", "chuyen-vien", "tuyen-dung", "gio-hang", "3d", "en"].flatMap((d) => quet(d))];

test("hai trang pháp lý có đủ thẻ, mục lục khớp, nằm trong sitemap với đúng ngày áp dụng", () => {
  const sm = read("sitemap.xml");
  for (const rel of [BM, DK]) {
    const h = read(rel), url = "https://paceland.vn/" + rel;
    assert.ok(h.includes(`<link rel="canonical" href="${url}">`), `${rel}: canonical sai`);
    assert.match(h, /<meta name="robots" content="index, follow">/);
    assert.equal((h.match(/<h1[\s>]/g) || []).length, 1, `${rel}: phải có đúng một thẻ h1`);
    for (const m of h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => JSON.parse(m[1]), `${rel}: JSON-LD hỏng`);
    for (const m of h.matchAll(/href="#([a-z-]+)"/g)) assert.ok(h.includes(`id="${m[1]}"`), `${rel}: mục #${m[1]} không có`);
    const ngay = /<time datetime="([\d-]+)">/.exec(h)[1];
    assert.ok(sm.includes(`<loc>${url}</loc><lastmod>${ngay}</lastmod>`), `${rel}: sitemap thiếu hoặc lệch ngày áp dụng`);
  }
  for (const rel of ["en/privacy.html", "en/terms.html"]) assert.ok(exists(rel) && sm.includes(`/${rel}</loc>`), `${rel}: thiếu trang hoặc thiếu trong sitemap`);
});

test("chân mọi trang có link tới chính sách bảo mật và điều khoản", () => {
  assert.ok(TRANG.length > 80, `chỉ thấy ${TRANG.length} trang`);
  for (const rel of TRANG) {
    const h = read(rel), chan = h.slice(h.lastIndexOf("<footer"));
    if (!h.includes("<footer")) continue; /* trang chuyển hướng, không có chân trang */
    const [a, b] = rel.startsWith("en/") ? ["/en/privacy.html", "/en/terms.html"] : ["/" + BM, "/" + DK];
    assert.ok(chan.includes(`href="${a}"`) && chan.includes(`href="${b}"`), `${rel}: chân trang thiếu link pháp lý`);
    assert.match(visibleText(chan), /thuộc quyền sở hữu của PaceLand|owned by PaceLand/, `${rel}: chân trang thiếu câu về quyền sở hữu`);
  }
});

test("mọi form lấy số điện thoại hoặc email đều dẫn tới chính sách bảo mật", () => {
  let n = 0;
  for (const rel of TRANG) {
    for (const m of read(rel).matchAll(/<form([^>]*)>([\s\S]*?)<\/form>/g)) {
      if (!/name="(phone|email)"/.test(m[2])) continue;
      n++;
      assert.ok(/href="\/(chinh-sach-bao-mat|en\/privacy)\.html"/.test(m[2]), `${rel}: form${m[1]} chưa có câu đồng ý kèm link`);
      assert.ok(!/không chia sẻ thông tin|bảo mật tuyệt đối/.test(m[2]), `${rel}: form còn câu hứa cũ`);
    }
  }
  assert.ok(n >= 30, `chỉ thấy ${n} form`);
  assert.match(read("assets/js/components.js"), /plcSend[\s\S]{0,260}chinh-sach-bao-mat\.html/, "hộp chat thiếu link chính sách bảo mật");
});

test("chính sách kể đủ những bên website đang gửi dữ liệu", () => {
  const T = SITE.tracking || {}, cap = [[/formspree/i.test(SITE.formEndpoint + SITE.careersEndpoint), "Formspree"], [T.ga4 || T.adsId, "Google"], [T.metaPixel, "Meta"], [T.tiktokPixel, "TikTok"], [SITE.leadEndpoint, "Apps Script"]];
  for (const rel of [BM, "en/privacy.html"]) {
    const chu = visibleText(read(rel));
    for (const [co, ten] of cap) if (co) assert.ok(chu.includes(ten), `${rel}: website đang dùng ${ten} mà chính sách chưa nhắc tới, bổ sung ở mục Ai được xem`);
  }
});

test("bản chính sách ghi kèm form khớp ngày áp dụng trên trang", () => {
  const ngay = /Áp dụng từ <time datetime="[\d-]+">([\d/]+)<\/time>/.exec(read(BM))[1];
  assert.ok(read("assets/js/main.js").includes(`BAN_CHINH_SACH = "${ngay}"`), "main.js: BAN_CHINH_SACH lệch ngày áp dụng");
  for (const rel of quet("3d")) assert.ok(read(rel).includes(`dong_y: "Chính sách bảo mật, bản ${ngay}"`), `${rel}: bản chính sách lệch ngày áp dụng`);
});

test("khách tắt đo lường thì trang thường lẫn trang 3D đều không nạp mã đo", () => {
  const js = read("assets/js/main.js");
  assert.match(js, /function initTracking\(\) \{\s*if \(daTatDo\(\)\) return;/, "main.js: initTracking phải dừng khi khách đã tắt");
  assert.match(js, /function captureUtm\(\) \{\s*if \(daTatDo\(\)\) return;/, "main.js: captureUtm phải dừng khi khách đã tắt");
  for (const rel of quet("3d")) assert.match(read(rel), /if \(!id\) return;\s*try \{ if \(localStorage\.getItem\("pl_tat_do"\) === "1"\) return; \}/, `${rel}: GA4 chưa tôn trọng lựa chọn tắt đo lường`);
  for (const rel of [BM, "en/privacy.html"]) assert.ok(read(rel).includes("data-tat-do") && read(rel).includes("data-tat-bao"), `${rel}: thiếu nút tắt đo lường`);
});
