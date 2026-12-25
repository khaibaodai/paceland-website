/* Nhà ở xã hội: PaceLand chỉ cập nhật thông tin, không phân phối (laDuAnThongTin trong components.js).
   Trang dự án không được mời "giỏ hàng", không khai báo là hàng đang bán, không tính vào số dự án đang phân phối. */
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { read, exists, ldBlocks, meta, visibleText } from "./_load.mjs";
import { buildContext } from "../careers-render.mjs";

const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(read("assets/js/data.js") + "\n" + read("assets/js/components.js"), sandbox);
const W = sandbox.window;
const NOXH = W.PROJECTS.filter((p) => W.laDuAnThongTin(p));
const PHAN_PHOI = W.PROJECTS.filter((p) => !W.laDuAnThongTin(p));
const trang = (p) => `du-an/${p.id}.html`;
const thuong = (s) => visibleText(s).replace(/&#39;/g, "'").trim();

test("số dự án đang phân phối không tính nhà ở xã hội", () => {
  const ctx = buildContext({ SITE: W.SITE, PROJECTS: W.PROJECTS, POSTS: W.POSTS, PARTNERS: W.PARTNERS, JOBS: W.JOBS, CAREERS: W.CAREERS });
  assert.equal(ctx.projects, PHAN_PHOI.length, "careers-render.mjs và laDuAnThongTin() phân loại khác nhau");
});

test("nhà ở xã hội có bộ lọc riêng, có thẻ trên trang Dự án, không có trong SaleHub", () => {
  const duAn = read("du-an.html"), hub = read("salehub.html");
  const ds = ldBlocks(duAn).find((b) => b.id === "pl-ld-projects").data.itemListElement;
  assert.equal(ds.length, PHAN_PHOI.length, "danh sách dự án căn hộ cao cấp lẫn nhà ở xã hội");
  for (const p of NOXH) {
    assert.ok(W.FILTERS.segment.includes(p.segment), `bộ lọc phân khúc thiếu "${p.segment}"`);
    assert.ok(duAn.includes(`href="/${trang(p)}"`), `du-an.html: thiếu thẻ ${p.id}`);
    assert.ok(!hub.includes(`href="/${trang(p)}"`), `salehub.html: không được có ${p.id}`);
    assert.ok(!ds.some((x) => x.url.includes(p.id)), `du-an.html: ItemList không được có ${p.id}`);
  }
});

test("trang nhà ở xã hội không mời giỏ hàng, không khai báo là hàng đang bán", () => {
  for (const p of NOXH) {
    const rel = trang(p);
    assert.ok(exists(rel), `${rel}: chưa sinh trang, chạy node tools/prerender.mjs`);
    const h = read(rel), chu = thuong(/<main>([\s\S]*?)<\/main>/.exec(h)[1]);
    for (const cam of [/giỏ hàng/i, /còn hàng/i, /độc quyền/i, /bảng giá/i]) assert.ok(!cam.test(chu.split("Dự án Vinhomes khác")[0]), `${rel}: có chữ ${cam}`);
    assert.match(chu, /PaceLand[^.]*không nhận hồ sơ/, `${rel}: phải nói rõ PaceLand không nhận hồ sơ`);
    const ld = ldBlocks(h);
    assert.ok(!ld.some((b) => b.data["@type"] === "Product"), `${rel}: không được khai báo Product`);
    assert.ok(!/InStock|"offers"/.test(JSON.stringify(ld)), `${rel}: JSON-LD có thông tin chào bán`);
    assert.ok(ld.some((b) => b.data["@type"] === "ApartmentComplex"), `${rel}: thiếu JSON-LD địa điểm`);
    /* trang cảm ơn chung nói "rổ hàng đang có, bảng hàng, giá theo căn": form ở đây phải cảm ơn tại chỗ */
    const mau = /name="phone"[^>]*pattern="([^"]+)"/.exec(h);
    if (mau) {
      const so = new RegExp(`^(?:${mau[1]})$`, "v");
      for (const x of ["0903983737", "0903 983 737", "0903-983-737", "+84 903.983.737", "02838221234"]) assert.ok(so.test(x), `${rel}: form chặn nhầm số ${x}`);
      for (const x of ["090398373", "1234567890", "090398373712", "abc"]) assert.ok(!so.test(x), `${rel}: form nhận số sai ${x}`);
    }
    for (const f of h.matchAll(/<form data-pace-form[^>]*>/g)) assert.ok(f[0].includes('data-thankyou="off"') && f[0].includes(`data-lead-source="ho-so-${p.id}"`), `${rel}: form thiếu data-thankyou="off" hoặc sai nguồn khách`);
  }
});

test("trang nhà ở xã hội: tiêu đề, mô tả, link nhảy và câu hỏi khớp nhau", () => {
  for (const p of NOXH) {
    const rel = trang(p), h = read(rel);
    const tieuDe = /<title>([^<]+)<\/title>/.exec(h)[1], moTa = meta(h, "name", "description");
    assert.ok(tieuDe.length <= 65, `${rel}: tiêu đề dài ${tieuDe.length} ký tự`);
    assert.ok(moTa.length >= 110 && moTa.length <= 170, `${rel}: mô tả dài ${moTa.length} ký tự`);
    for (const m of h.matchAll(/href="#([^"]+)"/g)) assert.ok(h.includes(`id="${m[1]}"`), `${rel}: link #${m[1]} không có chỗ đến`);
    const faq = ldBlocks(h).find((b) => b.data["@type"] === "FAQPage");
    if (!faq) continue;
    const chu = thuong(h);
    for (const q of faq.data.mainEntity) {
      assert.ok(chu.includes(q.name), `${rel}: câu hỏi "${q.name}" không có trên trang`);
      assert.ok(chu.includes(q.acceptedAnswer.text), `${rel}: câu trả lời của "${q.name}" lệch với chữ trên trang`);
    }
  }
});
