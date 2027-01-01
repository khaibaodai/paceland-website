/* Trang bản đồ 3D (/3d/*.html) và nút "Xem bản đồ 3D" trên trang dự án.
   Bản 3D nặng nằm ở repo paceland-3d (GitHub Pages); trang trên site chỉ nhúng lại. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ROOT, loadData, read, exists } from "./_load.mjs";

const SITE = loadData().SITE || {};
const dir3d = path.join(ROOT, "3d");
const pages3d = fs.existsSync(dir3d) ? fs.readdirSync(dir3d).filter((f) => f.endsWith(".html")).map((f) => "3d/" + f) : [];

test("trang 3D có mã GA4 khớp SITE.tracking.ga4", () => {
  assert.ok(pages3d.length >= 1, "chưa có trang nào trong 3d/");
  const ga4 = String((SITE.tracking && SITE.tracking.ga4) || "").trim();
  for (const rel of pages3d) {
    const m = /<script data-ga4="([^"]*)">/.exec(read(rel));
    assert.ok(m, `${rel}: thiếu <script data-ga4="...">`);
    assert.equal(m[1], ga4, `${rel}: mã GA4 lệch data.js, chạy lại node tools/prerender.mjs`);
  }
});

test("trang 3D có nút gọi/Zalo khớp data.js", () => {
  for (const rel of pages3d) {
    const m = /<div class="float-contact"><!--pr:lien-he-->([\s\S]*?)<!--\/pr:lien-he--><\/div>/.exec(read(rel));
    assert.ok(m, `${rel}: thiếu khối nút gọi/Zalo, chạy node tools/prerender.mjs`);
    assert.ok(m[1].includes(`href="tel:${SITE.hotlineRaw}"`), `${rel}: số gọi lệch SITE.hotlineRaw`);
    assert.ok(m[1].includes(`href="${SITE.zalo}"`), `${rel}: link Zalo lệch SITE.zalo`);
    assert.ok(!m[1].includes("fc-top"), `${rel}: trang 3D không cần nút lên đầu trang`);
  }
});

test("trang 3D gửi yêu cầu khách về đúng SITE.formEndpoint", () => {
  for (const rel of pages3d) {
    const m = /<script data-form="([^"]*)">/.exec(read(rel));
    assert.ok(m, `${rel}: thiếu <script data-form="...">`);
    assert.equal(m[1], String(SITE.formEndpoint || "").trim(), `${rel}: nơi nhận khách lệch data.js, chạy lại node tools/prerender.mjs`);
  }
});

test("trang 3D đủ mô tả, ảnh chia sẻ và dữ liệu cấu trúc khớp chữ trên trang", () => {
  const thuong = (s) => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
  for (const rel of pages3d) {
    const h = read(rel), url = "https://paceland.vn/" + rel;
    const meta = (re) => (re.exec(h) || [])[1] || "";
    const moTa = meta(/<meta name="description" content="([^"]+)">/);
    assert.ok(moTa.length >= 110 && moTa.length <= 170, `${rel}: mô tả dài ${moTa.length} ký tự`);
    assert.equal(meta(/<link rel="canonical" href="([^"]+)">/), url, `${rel}: canonical sai`);
    assert.match(meta(/<meta property="og:image" content="([^"]+)">/), /^https:\/\/.+\.jpg(\?v=\w+)?$/, `${rel}: thiếu ảnh chia sẻ`);
    assert.equal((h.match(/<h1[\s>]/g) || []).length, 1, `${rel}: phải có đúng một thẻ h1`);
    const ld = [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const loai = (t) => ld.find((x) => x["@type"] === t);
    for (const t of ["WebPage", "BreadcrumbList", "FAQPage"]) assert.ok(loai(t), `${rel}: thiếu JSON-LD ${t}`);
    assert.equal(loai("WebPage").url, url);
    const chu = thuong(h.replace(/<script[\s\S]*?<\/script>/g, " "));
    for (const q of loai("FAQPage").mainEntity) {
      assert.ok(chu.includes(thuong(q.name)), `${rel}: câu hỏi "${q.name}" không có trên trang`);
      assert.ok(chu.includes(thuong(q.acceptedAnswer.text)), `${rel}: câu trả lời của "${q.name}" lệch với chữ trên trang`);
    }
  }
});

test("mỗi trang 3D có trong sitemap.xml", () => {
  const sm = read("sitemap.xml");
  for (const rel of pages3d) assert.ok(sm.includes(`/${rel}</loc>`), `${rel} chưa có trong sitemap (thêm vào danh sách ở tools/prerender.mjs mục 5)`);
});

test("nút bản đồ 3D trên trang dự án trỏ tới trang 3D có thật", () => {
  const dir = path.join(ROOT, "assets/data/du-an-chi-tiet");
  let n = 0;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    const url = d.banDo3D && d.banDo3D.url;
    if (!url) continue;
    n++;
    const page = "du-an/" + f.replace(/\.json$/, ".html");
    const [tep, diem] = url.replace(/^\//, "").split("#");   // /3d/tp-hcm.html#<id>: mở bản đồ TP.HCM ngay tại dự án
    assert.ok(exists(tep), `${f}: banDo3D.url ${url} không có file`);
    if (diem) assert.ok(read(tep).includes(`data-toi="${diem}"`), `${f}: ${tep} chưa có dự án ${diem}`);
    assert.ok(read(page).includes(`href="${url}"`), `${page}: chưa có nút bản đồ 3D`);
  }
  assert.ok(n >= 1, "chưa dự án nào có banDo3D");
});
