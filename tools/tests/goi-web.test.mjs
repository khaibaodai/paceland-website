/* Gói web nặng quá 21 MB thì máy chủ dựng trượt im lặng (GitHub vẫn báo xanh), trang mới không bao giờ lên.
   Test này đo đúng những gì máy chủ nhận: mọi tệp git theo dõi trừ các dòng trong .dockerignore. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, read, exists } from "./_load.mjs";

test("gói gửi lên máy chủ dưới 21,4 MB", () => {
  const bo = read(".dockerignore").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).map((l) => l.replace(/^\/|\/$/g, ""));
  const loai = (f) => bo.some((b) => f === b || f.startsWith(b + "/") || (b.startsWith("*.") && !f.includes("/") && f.endsWith(b.slice(1))));
  const tep = execFileSync("git", ["-c", "core.quotepath=off", "ls-files", "-c", "-o", "--exclude-standard"], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26 }).split("\n").filter((f) => f && !loai(f) && fs.existsSync(path.join(ROOT, f)));
  const mb = tep.reduce((s, f) => s + fs.statSync(path.join(ROOT, f)).size, 0) / 1e6;
  assert.ok(mb < 21.4, `gói ${mb.toFixed(2)} MB. Ảnh nặng đưa sang repo paceland-3d, trang dự án để bước 5b gom kiểu`);
});

test("trang dự án nạp ho-so.css và không còn kiểu lặp nằm trong HTML", () => {
  assert.ok(exists("assets/css/ho-so.css"), "thiếu assets/css/ho-so.css, chạy node tools/prerender.mjs");
  const css = read("assets/css/ho-so.css"), dem = new Map();
  for (const f of fs.readdirSync(path.join(ROOT, "du-an")).filter((x) => x.endsWith(".html"))) {
    const h = read("du-an/" + f);
    assert.match(h, /href="\/assets\/css\/ho-so\.css\?v=[0-9a-f]{8}"/, `${f}: thiếu link ho-so.css`);
    for (const m of h.matchAll(/ class="(?:[^"]* )?(h[0-9a-f]{3,})"/g)) assert.ok(css.includes(`.${m[1]}{`), `${f}: lớp ${m[1]} không có trong ho-so.css`);
    for (const m of h.matchAll(/ style="([^"]+)"/g)) dem.set(m[1], (dem.get(m[1]) || 0) + 1);
  }
  const lap = [...dem].filter(([k, n]) => n >= 5 && !k.includes("url("));
  assert.deepEqual(lap, [], "còn kiểu lặp chưa gom");
});
