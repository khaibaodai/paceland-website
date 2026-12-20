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
    assert.ok(exists(url.replace(/^\//, "")), `${f}: banDo3D.url ${url} không có file`);
    assert.ok(read(page).includes(`href="${url}"`), `${page}: chưa có nút bản đồ 3D`);
  }
  assert.ok(n >= 1, "chưa dự án nào có banDo3D");
});
