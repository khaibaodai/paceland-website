/* Phần tử đã có quy tắc xếp cột cho màn hình nhỏ trong styles.css thì không được ghi cứng số cột trong thẻ HTML:
   style="" luôn thắng @media, nên điện thoại vẫn bị ép đủ cột (bộ lọc trang Dự án từng còn 35 px mỗi ô vì vậy).
   Cột tự co kiểu repeat(auto-fit, …) thì được. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ROOT, read } from "./_load.mjs";

const css = read("assets/css/styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
/* Lớp nào được đổi số cột bên trong một khối @media (max-width: …) */
function lopCoQuyTac() {
  const ra = new Set();
  for (const m of css.matchAll(/@media \(max-width:[^{]*\{/g)) {
    let i = m.index + m[0].length, sau = 1;
    const dau = i;
    for (; i < css.length && sau; i++) sau += css[i] === "{" ? 1 : css[i] === "}" ? -1 : 0;
    for (const r of css.slice(dau, i - 1).matchAll(/([^{}]+)\{([^{}]*)\}/g))
      if (r[2].includes("grid-template-columns")) for (const s of r[1].split(",")) { const l = s.trim().match(/^\.([\w-]+)$/); if (l) ra.add(l[1]); }
  }
  return ra;
}
function moiTrang(thuMuc = "") {
  return fs.readdirSync(path.join(ROOT, thuMuc), { withFileTypes: true }).flatMap((e) => {
    const rel = thuMuc ? thuMuc + "/" + e.name : e.name;
    if (e.isDirectory()) return /^(node_modules|\.)/.test(e.name) ? [] : moiTrang(rel);
    return e.name.endsWith(".html") ? [rel] : [];
  });
}

test("không trang nào ghi cứng số cột đè lên quy tắc của điện thoại", () => {
  const lop = lopCoQuyTac(), loi = [];
  assert.ok(lop.has("filters") && lop.has("cols-3"), "không đọc được quy tắc xếp cột trong styles.css");
  for (const rel of moiTrang())
    for (const [the] of read(rel).matchAll(/<[a-z][^>]*\sstyle="[^"]*grid-template-columns:[^"]*"[^>]*>/g)) {
      const cot = the.match(/grid-template-columns:([^;"]*)/)[1], cls = (the.match(/\sclass="([^"]*)"/)?.[1] || "").split(/\s+/);
      if (!/auto-fi[tl]/.test(cot) && cls.some((c) => lop.has(c))) loi.push(`${rel}: ${the.slice(0, 120)}`);
    }
  assert.deepEqual(loi, []);
});
