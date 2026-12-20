/* Các trang tiếng Anh dưới /en/.

   Lý do có bộ test này: JSON-LD nằm trong <script>, nơi thực thể HTML
   KHÔNG được trình duyệt hay máy tìm kiếm giải mã. Viết tên dự án là
   "The Priv&eacute;" thì trên trang hiện đúng "The Privé", nhưng trong
   schema nó là chuỗi "The Priv&eacute;" — Google đọc ra tên sai mà nhìn
   trang thì không thấy gì bất thường. Lỗi này đã xảy ra thật, nên chặn
   luôn ở test thay vì trông vào việc nhớ. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ROOT, read } from "./_load.mjs";

const dirEn = path.join(ROOT, "en");
const trangEn = fs.existsSync(dirEn)
  ? fs.readdirSync(dirEn).filter((f) => f.endsWith(".html")).map((f) => "en/" + f)
  : [];

function cacKhoiLd(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
}

test("có trang tiếng Anh để kiểm", () => {
  assert.ok(trangEn.length >= 6, `/en/ chỉ có ${trangEn.length} trang, chạy node tools/prerender.mjs`);
});

test("JSON-LD trên trang tiếng Anh parse được", () => {
  for (const rel of trangEn) {
    const khoi = cacKhoiLd(read(rel));
    assert.ok(khoi.length >= 1, `${rel}: không có khối JSON-LD nào`);
    for (const k of khoi) {
      assert.doesNotThrow(() => JSON.parse(k), `${rel}: JSON-LD hỏng cú pháp`);
    }
  }
});

test("JSON-LD không chứa thực thể HTML chưa giải mã", () => {
  /* &amp; &lt; &gt; là chuyện khác: chúng hợp lệ khi chính nội dung có
     dấu đó. Ở đây bắt các thực thể ký tự như &eacute; &sup2; &ndash;,
     thứ lẽ ra phải là ký tự Unicode thật. */
  const xau = /&(?!amp;|lt;|gt;)[a-zA-Z][a-zA-Z0-9]{1,9};/;
  for (const rel of trangEn) {
    for (const k of cacKhoiLd(read(rel))) {
      const m = xau.exec(k);
      assert.equal(
        m,
        null,
        `${rel}: JSON-LD còn thực thể HTML "${m && m[0]}" — trong <script> nó không được giải mã, hãy dùng ký tự thật`
      );
    }
  }
});

test("mỗi trang tiếng Anh khai canonical và hreflang en", () => {
  for (const rel of trangEn) {
    const h = read(rel);
    assert.match(h, /<link rel="canonical" href="https:\/\/paceland\.vn\/en\//, `${rel}: thiếu canonical`);
    assert.match(h, /<link rel="alternate" hreflang="en"/, `${rel}: thiếu hreflang en`);
    assert.match(h, /<html lang="en">/, `${rel}: thiếu lang="en"`);
  }
});

test("trang tiếng Anh nào trỏ sang bản tiếng Việt thì trang đó phải có thật", () => {
  for (const rel of trangEn) {
    const h = read(rel);
    const m = /<link rel="alternate" hreflang="vi" href="https:\/\/paceland\.vn([^"]+)"/.exec(h);
    if (!m) continue;
    const viFile = path.join(ROOT, m[1].replace(/^\//, ""));
    assert.ok(fs.existsSync(viFile), `${rel}: hreflang vi trỏ tới ${m[1]} nhưng file không tồn tại`);
  }
});
