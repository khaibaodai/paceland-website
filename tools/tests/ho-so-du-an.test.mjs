/* Hồ sơ dự án: mục lục đầu trang phải trỏ tới mục có thật trên chính trang đó, không mục nào in ra chữ lỗi, tiêu đề và mô tả trên Google vừa độ dài, ảnh chia sẻ có đủ thẻ. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const HO_SO = "assets/data/du-an-chi-tiet/", TRANG = fs.readdirSync("du-an").filter((t) => t.endsWith(".html")).length;

test("Mục lục trên trang dự án trỏ tới mục có thật", () => {
  let dem = 0;
  for (const f of fs.readdirSync(HO_SO).filter((t) => t.endsWith(".json"))) {
    const d = JSON.parse(fs.readFileSync(HO_SO + f, "utf8"));
    if (!(d.mucLuc || []).length) continue;
    const trang = fs.readFileSync(`du-an/${f.replace(".json", ".html")}`, "utf8");
    for (const m of d.mucLuc) {
      assert.ok(trang.includes(`id="${m.id}"`), `${f}: mục lục “${m.ten}” trỏ tới #${m.id} nhưng trang không có mục này`);
      dem++;
    }
  }
  assert.ok(dem > 0, "không có hồ sơ nào có mục lục để kiểm");
});

test("Trang dự án không in ra chữ lỗi khi hồ sơ ghi sai kiểu dữ liệu", () => {
  for (const f of fs.readdirSync("du-an").filter((t) => t.endsWith(".html"))) {
    const chu = fs.readFileSync(`du-an/${f}`, "utf8").replace(/<(script|style)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, " ");
    const loi = chu.match(/.{0,40}(\[object Object\]|\bundefined\b|\bNaN\b).{0,40}/);
    assert.ok(!loi, `du-an/${f} in ra chữ lỗi: “${loi && loi[0].trim()}”`);
  }
});

test("Tiêu đề và mô tả viết tay: trang dự án nào cũng có, vừa độ dài, không trùng, không chép cứng giá, không chữ cấm, số liệu khớp hồ sơ", () => {
  const bo = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'"), tieu = new Set(), mo = new Set();
  for (const f of fs.readdirSync(HO_SO).filter((t) => t.endsWith(".json"))) {
    const d = JSON.parse(fs.readFileSync(HO_SO + f, "utf8")), id = f.replace(".json", ""), seo = d.seo;
    assert.ok(seo && seo.title && seo.desc, `${id}: chưa có tiêu đề, mô tả viết tay (khối seo), Google và Zalo sẽ hiện câu ghép tự động quá dài`);
    const trang = fs.readFileSync(`du-an/${id}.html`, "utf8"), lay = (r) => bo((trang.match(r) || [])[1] || "");
    const t = lay(/<title>(.*?)<\/title>/), m = lay(/<meta name="description" content="(.*?)">/);
    assert.ok(t === seo.title && t.length <= 70, `${id}: tiêu đề ${t.length} ký tự`);
    assert.ok(m.length >= 120 && m.length <= 160, `${id}: mô tả ${m.length} ký tự`);
    assert.ok(!/[{}]/.test(m), `${id}: mô tả còn chỗ trống chưa điền: ${m}`);
    assert.ok(!/\d\s*(tỉ|tỷ|triệu|tr\/m²)/.test(seo.title + seo.desc), `${id}: ghi {gia} thay cho con số, để đổi giá ở data.js là mô tả đổi theo`);
    const cam = (seo.title + seo.desc + (seo.altChiaSe || "")).toLowerCase().match(id === "solina-vung-tau" ? /giá|mở bán|đặt cọc|giữ chỗ|booking|chiết khấu|cam kết|tp\.? ?vũng tàu|bà rịa/ : /còn hàng|giá chỉ từ|cam kết|độc quyền|suất ngoại giao|chiết khấu|đặt cọc|giữ chỗ|booking/);      // Solina theo quy định chữ của chủ đầu tư
    assert.ok(!cam, `${id}: tiêu đề hoặc mô tả có chữ không được dùng: “${cam && cam[0]}”`);
    assert.ok(!tieu.has(t) && !mo.has(m), `${id}: trùng tiêu đề hoặc mô tả với trang khác`); tieu.add(t); mo.add(m);
    const { seo: _, ...con } = d, than = JSON.stringify(con) + trang.slice(trang.indexOf("<main>"));
    for (const so of (seo.desc + " " + (seo.altChiaSe || "")).match(/\d[\d.,/]*\d|\d/g) || []) assert.ok(than.includes(so), `${id}: số ${so} trong mô tả hoặc ảnh chia sẻ không có trong hồ sơ`);
  }
  assert.equal(mo.size, TRANG, "có trang dự án chưa có hồ sơ nên chưa có mô tả viết tay");
});

test("Ảnh chia sẻ riêng: trang dự án nào cũng có, đúng ảnh, đủ kích thước và lời mô tả ảnh", () => {
  const anh = new Set();
  for (const f of fs.readdirSync(HO_SO).filter((t) => t.endsWith(".json"))) {
    const seo = JSON.parse(fs.readFileSync(HO_SO + f, "utf8")).seo;
    assert.ok(seo && seo.anhChiaSe, `${f}: chưa có ảnh chia sẻ 1200×630, Zalo và Facebook sẽ cắt ảnh bìa`);
    const trang = fs.readFileSync(`du-an/${f.replace(".json", ".html")}`, "utf8");
    assert.match(seo.anhChiaSe, /^https:\/\/khaibaodai\.github\.io\/paceland-3d\/[\w/-]+-chia-se\.jpg(\?v=\w+)?$/, `${f}: ảnh chia sẻ để ở repo paceland-3d, gói website không chứa thêm được`);
    for (const the of [`property="og:image" content="${seo.anhChiaSe}"`, `name="twitter:image" content="${seo.anhChiaSe}"`, 'property="og:image:width" content="1200"', 'property="og:image:height" content="630"']) assert.ok(trang.includes(the), `${f}: thiếu ${the}`);
    assert.ok(seo.altChiaSe && trang.includes('property="og:image:alt"'), `${f}: thiếu lời mô tả ảnh chia sẻ`);
    anh.add(seo.anhChiaSe);
  }
  assert.equal(anh.size, TRANG, "có trang dự án chưa có ảnh chia sẻ riêng hoặc dùng chung ảnh với trang khác");
});
