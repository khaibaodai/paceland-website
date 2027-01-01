/* ============================================================
   build-en-duan.mjs — các trang dự án tiếng Anh dưới /en/

   Tách khỏi build-en.mjs cho dễ đọc. Mỗi trang KHÔNG phải bản
   dịch của trang tiếng Việt: khách nước ngoài quyết định theo
   trục khác hẳn khách Việt — họ ở xa, khó đi xem, và vướng hai
   thứ người Việt không vướng là hạn mức 30% mỗi toà và thời hạn
   50 năm. Vì vậy mỗi trang dẫn bằng đúng điều quyết định dự án
   đó cho người nước ngoài, rồi mới tới thông số.

   MỌI SỐ LIỆU lấy từ PROJECTS trong assets/js/data.js, là nguồn
   chung với trang tiếng Việt. Không thêm số nào không có ở đó.
   Chỗ chủ đầu tư chưa công bố thì ghi thẳng là chưa công bố.

   Hạn mức 30%: Luật Nhà ở 2023, Điều 19.1 tính theo TỪNG TOÀ
   NHÀ CHUNG CƯ, không phải theo dự án. Nên dự án một toà có trần
   cứng tính được, còn dự án nhiều tháp thì mỗi tháp một trần
   riêng. Đây là chỗ gần như không trang nào nói đúng.

   ẢNH (bổ sung 21/12/2026): trước đây trang tiếng Anh KHÔNG có
   ảnh nào trong thân trang — d.image chỉ dùng cho thẻ og:image
   và schema, nên khách nước ngoài đọc bốn, năm màn hình chữ mà
   chưa thấy dự án trông ra sao, trong khi bản tiếng Việt có
   7–14 ảnh. Nay dùng lại đúng kho ảnh của bản tiếng Việt
   (assets/img/media + assets/img/du-an), KHÔNG thêm file mới:
   gói triển khai đã 19 MB, trần của Tinh Gọn khoảng 20 MB.
   Mỗi khối ảnh chỉ dựng khi file CÓ THẬT trên đĩa (xem docCo),
   nên dự án thiếu ảnh mặt bằng hay tiến độ thì khối đó biến mất
   chứ không để lại <img> gãy.
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SITE_URL = "https://paceland.vn";
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/* ---------- ảnh ---------- */

/* Có file thật không. Dùng cho MỌI khối ảnh: thà mất một khối còn
   hơn để trang khách nước ngoài hiện ô ảnh vỡ. */
export function docCo(rel) {
  if (!rel) return false;
  try {
    return fs.statSync(path.join(GOC, rel.replace(/^\//, ""))).isFile();
  } catch {
    return false;
  }
}

/* Đọc bề rộng × cao thật từ header file, khỏi cần thư viện ngoài.
   Đặt width/height lên <img> để trình duyệt chừa sẵn chỗ, ảnh tải
   xong không đẩy chữ nhảy xuống (CLS) — trang dự án nhiều ảnh nên
   không có hai thuộc tính này là thấy giật rõ trên điện thoại. */
function kichThuoc(rel) {
  let b;
  try {
    b = fs.readFileSync(path.join(GOC, rel.replace(/^\//, "")));
  } catch {
    return null;
  }
  try {
    /* JPEG: duyệt các đoạn marker tới SOFn */
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length - 9) {
        if (b[i] !== 0xff) {
          i++;
          continue;
        }
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
          return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
        }
        i += 2 + b.readUInt16BE(i + 2);
      }
      return null;
    }
    /* WebP: ba biến thể VP8X / VP8 / VP8L lưu kích thước khác nhau */
    if (b.slice(0, 4).toString("latin1") === "RIFF" && b.slice(8, 12).toString("latin1") === "WEBP") {
      const t = b.slice(12, 16).toString("latin1");
      if (t === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
      if (t === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
      if (t === "VP8L") {
        const n = b.readUInt32LE(21);
        return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1];
      }
      return null;
    }
    /* PNG */
    if (b.slice(1, 4).toString("latin1") === "PNG") return [b.readUInt32BE(16), b.readUInt32BE(20)];
  } catch {
    return null;
  }
  return null;
}

/* Một thẻ <img> đầy đủ, hoặc chuỗi rỗng nếu không có file.
   uu = ảnh đầu trang: tải ngay thay vì lazy, vì nó nằm trong màn
   hình đầu tiên — lazy ở đó làm chậm chính thứ khách thấy trước. */
export function anhTag(rel, alt, { uu = false } = {}) {
  if (!docCo(rel)) return "";
  const d = kichThuoc(rel);
  const wh = d ? ` width="${d[0]}" height="${d[1]}"` : "";
  const tai = uu
    ? ' loading="eager" fetchpriority="high"'
    : ' loading="lazy"';
  return `<img src="${rel}" alt="${alt}"${wh}${tai} decoding="async">`;
}

/* Khối ảnh có chú thích. Chú thích nói ảnh CHO BIẾT GÌ, không lặp
   lại tên dự án — khách đọc chú thích để biết có đáng phóng to. */
export function khungAnh(rel, alt, chuThich, { uu = false, doc = false } = {}) {
  const img = anhTag(rel, alt, { uu });
  if (!img) return "";
  return `<figure class="en-figure${doc ? " en-figure--doc" : ""}">
      <a href="${rel}" data-lightbox aria-label="Enlarge: ${alt}">${img}</a>
      ${chuThich ? `<figcaption>${chuThich}</figcaption>` : ""}
    </figure>`;
}

/* Dải ảnh 1 lớn + 2 nhỏ của bản tiếng Việt (.lp-gallery trong
   landing.css, trang tiếng Anh đã nạp sẵn file này). Dưới ba ảnh
   thì lưới 2fr/1fr trông lệch, nên một ảnh dựng thành khung rộng. */
export function thuVienAnh(anh, ten) {
  /* CHỈ ảnh thường. Bản đồ (vi-tri), mặt bằng (mat-bang) và ảnh
     tiến độ (tien-do) đã có khối riêng của chúng ở dưới; để lọt
     vào đây thì ảnh hiện hai lần trên trang, và cùng một href vào
     danh sách lightbox hai lần nên bấm mũi tên bị lặp. */
  const co = (anh || []).filter((a) => !a.loai && docCo(a.src));
  if (!co.length) return "";
  if (co.length < 3) {
    return co.map((a, i) => khungAnh(a.src, a.alt, a.cap, { uu: i === 0 })).join("\n      ");
  }
  const [a0, a1, a2, ...them] = co;
  const an = them
    .map((a) => `<a href="${a.src}" data-lightbox hidden aria-hidden="true" tabindex="-1"></a>`)
    .join("");
  return `<div class="lp-gallery">
      <div class="main"><a href="${a0.src}" data-lightbox aria-label="Enlarge: ${a0.alt}">${anhTag(a0.src, a0.alt, { uu: true })}</a></div>
      <div class="col">
        <a href="${a1.src}" data-lightbox aria-label="Enlarge: ${a1.alt}">${anhTag(a1.src, a1.alt)}</a>
        <a href="${a2.src}" data-lightbox aria-label="Enlarge: ${a2.alt}">${anhTag(a2.src, a2.alt)}${
          them.length ? `<span class="more">+${them.length}</span>` : ""
        }</a>
      </div>
      ${an}
    </div>`;
}

/* Trần sở hữu nước ngoài của MỘT toà, làm tròn xuống. */
function tran30(soCan) {
  return Math.floor(soCan * 0.3);
}

function dinhDang(n) {
  return n.toLocaleString("en-US");
}

/* ---------- khung chung cho trang dự án ---------- */

function khungDuAn(d, ctx) {
  const { formLead, NGAY_CAP_NHAT } = ctx;

  const chips = d.chips
    .map((c) => `<span class="chip"><b>${c.n}</b> ${c.t}</span>`)
    .join("");

  const bang = d.thongSo
    .map(
      (r) =>
        `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td></tr>`
    )
    .join("\n          ");

  /* Khối hạn mức, ba trường hợp:
     - motToa: tính được trần cứng, nêu thẳng con số
     - khuDoThi: rất nhiều toà, tổng số căn KHÔNG công bố -> không
       được đưa con số nào, chỉ nói cách tính
     - còn lại: biết số tháp và số căn, nhưng trần vẫn theo từng tháp */
  let hanMuc;
  if (d.motToa) {
    hanMuc = `<p>${d.name} is a <b>single building</b>, so the cap is a number you can work out: ${dinhDang(
      d.soCan
    )} apartments means <b>at most ${tran30(
      d.soCan
    )} of them may be in foreign ownership at any time</b>. That is the whole quota for the building, and it is the tightest on our list.</p>
      <p>What is <i>not</i> public is how much of that ${tran30(
        d.soCan
      )} is already taken. Only the developer knows, and the figure moves as units sell. On a building this small the quota can close while you are still deciding, so it is the first thing to establish, not the last.</p>`;
  } else if (d.khuDoThi) {
    hanMuc = `<p>The cap applies to <b>each building, not to the project</b>, and ${d.name} is a township rather than a single development. It holds many apartment buildings across several zones, built over years, and the total apartment count across all of them has not been published as one figure. So there is no township-wide quota to quote, and anyone who quotes you one has made it up.</p>
      <p>What this means in practice is better than it sounds. Each building carries its own 30% ceiling, and with this many buildings at different stages, some will have room even when others are full. The question to ask is never "is there foreign quota at ${d.name}" but "what is left in this specific building".</p>`;
  } else {
    hanMuc = `<p>The cap applies to <b>each building, not to the project</b>. ${d.name} has ${d.soThap} towers and ${dinhDang(
      d.soCan
    )} apartments in total, so there is no single project-wide number: each tower carries its own 30% ceiling, and they fill at different rates.</p>
      <p>This matters in a way that is easy to miss. A tower where foreign buyers happened to concentrate can be closed to you while the tower beside it is still open, at the same price, in the same project. Ask which towers still have room before you fall in love with a floor plan.</p>`;
  }

  /* ---- các khối phụ thuộc dữ liệu/ảnh: thiếu thì bỏ hẳn ---- */

  const thuVien = thuVienAnh(d.anh, d.name);
  const khoiThuVien = thuVien
    ? `
<section class="section section--tight section--paper">
  <div class="container">
    <div class="en-prose">
      <span class="eyebrow">What it looks like</span>
      <h2>${d.anhTieuDe || "The project in pictures"}</h2>
      <p>${
        d.anhMoTa ||
        "Developer renders and photography. Click any image to see it full size. Renders show the design as approved, not a photograph of what stands today — the construction section below is the honest record of that."
      }</p>
    </div>
    <div class="mt-3">
      ${thuVien}
    </div>
  </div>
</section>`
    : "";

  /* Vị trí: .lp-loc dựng cho nền tối (chữ trong .lp-loc-list là
     trắng), nên khối này luôn nằm trên section--ink. */
  const anhViTri = d.anh?.find((a) => a.loai === "vi-tri");
  const diem = (d.viTriDiem || [])
    .map(
      (p) => `<div class="it">${ICON_PIN}<div><b>${p.t}</b><span>${p.d}</span></div></div>`
    )
    .join("\n            ");
  const khoiViTri =
    diem && (anhViTri ? docCo(anhViTri.src) : true)
      ? `
<section class="section section--ink">
  <div class="container">
    <div class="lp-loc">
      <div>
        <span class="eyebrow">Location &amp; connections</span>
        <h2 class="en-dark-h2">${d.viTriTieuDe || "Where this actually is"}</h2>
        <div class="lp-loc-list">
            ${diem}
        </div>
      </div>
      ${
        anhViTri && docCo(anhViTri.src)
          ? `<div class="media"><a href="${anhViTri.src}" data-lightbox aria-label="Enlarge: ${anhViTri.alt}">${anhTag(
              anhViTri.src,
              anhViTri.alt
            )}</a></div>`
          : ""
      }
    </div>
    ${
      d.viTriGhiChu
        ? `<p class="lp-note mt-3">${d.viTriGhiChu}</p>`
        : ""
    }
  </div>
</section>`
      : "";

  /* Loại căn: bảng 4 cột của bản tiếng Việt. Cột giá ghi thẳng
     "Ask for the sheet" khi chủ đầu tư chưa công bố, không bịa. */
  const khoiLoaiCan = (d.loaiCan || []).length
    ? `
<section class="section section--tight section--paper">
  <div class="container">
    <div class="en-prose">
      <span class="eyebrow">Unit types &amp; sizes</span>
      <h2>What you can actually buy here</h2>
      <p>${
        d.loaiCanMoTa ||
        "Sizes are the developer's published figures. Prices are reference figures from the phase and date shown, not a quote for a specific unit: the sheet that binds is the one dated the day you reserve."
      }</p>
    </div>
    <div class="lp-units mt-3">
      <div class="row head">${(d.loaiCanCot || ["Type", "Size", "Suits", "Reference price"])
        .map((c) => `<span>${c}</span>`)
        .join("")}</div>
      ${(() => {
        /* data-nhan mang tên cột xuống từng ô, để dưới 720px CSS
           in nhãn trước giá trị — một cột số trần không nhãn thì
           không biết đâu là diện tích, đâu là giá. */
        const cot = d.loaiCanCot || ["Type", "Size", "Suits", "Reference price"];
        return d.loaiCan
          .map(
            (r) =>
              `<div class="row"><span class="t">${r[0]}</span><span data-nhan="${cot[1]}">${r[1]}</span><span data-nhan="${cot[2]}">${r[2]}</span><span class="p" data-nhan="${cot[3]}">${r[3]}</span></div>`
          )
          .join("\n      ");
      })()}
    </div>
  </div>
</section>`
    : "";

  /* Mặt bằng + tiến độ: hai khối ảnh, gộp một section cho đỡ vụn. */
  const anhMatBang = d.anh?.find((a) => a.loai === "mat-bang");
  const anhTienDo = d.anh?.find((a) => a.loai === "tien-do");
  const coMB = anhMatBang && docCo(anhMatBang.src);
  const coTD = anhTienDo && docCo(anhTienDo.src);
  const khoiMatBang = coMB
    ? `
<section class="section section--tight section--ivory">
  <div class="container">
    <div class="en-prose">
      <span class="eyebrow">Site plan</span>
      <h2>How the site is laid out</h2>
      <p>${
        d.matBangMoTa ||
        "The developer's masterplan. Worth reading before you choose a tower: which side faces the road, which faces the water, and where the podium and the amenity decks sit relative to the apartment you are being offered."
      }</p>
    </div>
    <div class="mt-3">
      ${khungAnh(anhMatBang.src, anhMatBang.alt, anhMatBang.cap, { doc: true })}
    </div>
  </div>
</section>`
    : "";

  const khoiTienDo =
    coTD || (d.tienDoDoan || []).length
      ? `
<section class="section section--tight section--paper">
  <div class="container">
    <div class="en-prose">
      <span class="eyebrow">Construction</span>
      <h2>Where the building has actually got to</h2>
      ${(d.tienDoDoan || []).map((p) => `<p>${p}</p>`).join("\n      ")}
    </div>
    ${coTD ? `<div class="mt-3">${khungAnh(anhTienDo.src, anhTienDo.alt, anhTienDo.cap)}</div>` : ""}
  </div>
</section>`
      : "";

  /* Tiện ích: .lp-amens, lưới ô có biểu tượng. */
  const khoiTienIch = (d.tienIch || []).length
    ? `
<section class="section section--tight section--ivory">
  <div class="container">
    <div class="en-prose">
      <span class="eyebrow">Amenities</span>
      <h2>${d.tienIchTieuDe || "What the developer has committed to building"}</h2>
      <p>${
        d.tienIchMoTa ||
        "Taken from the developer's published material. Where something is already built and running we say so, because a facility in operation and a facility in a brochure are not the same purchase."
      }</p>
    </div>
    <div class="lp-amens mt-3">
      ${d.tienIch.map((t) => `<div class="it">${ICON_CHECK}<b>${t}</b></div>`).join("\n      ")}
    </div>
  </div>
</section>`
    : "";

  /* Phân khu, cho khu đô thị nhiều giai đoạn. */
  const khoiPhanKhu = (d.phanKhu || []).length
    ? `
<section class="section section--tight section--paper">
  <div class="container">
    <div class="en-prose">
      <span class="eyebrow">Zones</span>
      <h2>${d.phanKhuTieuDe || "The zones, and where each one stands"}</h2>
      <p>${
        d.phanKhuMoTa ||
        "A project of this size is really several projects sharing an address. The zone decides your handover date, your price and your foreign quota, so it is the thing to settle first."
      }</p>
    </div>
    <div class="post-table-wrap mt-3">
      <table class="post-table">
        <caption class="sr-only">${d.name} zones and status</caption>
        <thead><tr><th scope="col">Zone</th><th scope="col">Type</th><th scope="col">Status</th></tr></thead>
        <tbody>
          ${d.phanKhu
            .map(
              (z) =>
                `<tr><th scope="row">${z[0]}</th><td>${z[1]}</td><td>${z[2]}</td></tr>`
            )
            .join("\n          ")}
        </tbody>
      </table>
    </div>
  </div>
</section>`
    : "";

  /* Chủ đầu tư: khách ở xa không tra được công ty Việt Nam, nên
     nói rõ niêm yết ở đâu, làm gì trước đó. */
  const khoiChuDauTu = (d.chuDauTu?.doan || []).length
    ? `
<section class="section section--tight section--ivory">
  <div class="container">
    <div class="en-prose">
      <span class="eyebrow">The developer</span>
      <h2>Who you would be contracting with</h2>
      ${d.chuDauTu.doan.map((p) => `<p>${p}</p>`).join("\n      ")}
    </div>
  </div>
</section>`
    : "";

  const body = `
<section class="en-hero en-hero--slim">
  <div class="container">
    <div>
      <span class="eyebrow">Updated ${NGAY_CAP_NHAT}</span>
      <h1>${d.h1}</h1>
      <p class="sub">${d.sub}</p>
      <div class="lp-chips">${chips}</div>
    </div>
  </div>
</section>

<section class="section section--ink">
  <div class="container">
    <div class="en-prose en-prose--dark">
      <span class="eyebrow">What decides this one</span>
      <h2>${d.quyetDinh.tieuDe}</h2>
      ${d.quyetDinh.doan.map((p) => `<p>${p}</p>`).join("\n      ")}
    </div>
  </div>
</section>
${khoiThuVien}
${khoiViTri}
<section class="section section--tight section--ivory">
  <div class="container">
    <div class="en-prose">
      <h2>What the developer has published</h2>
      <p>Everything in this table comes from developer material, dated where a date was given. Where a figure has not been released we say so rather than repeat one from a listing site.</p>
    </div>
    <div class="post-table-wrap mt-3">
      <table class="post-table">
        <caption class="sr-only">${d.name} published specifications</caption>
        <tbody>
          ${bang}
        </tbody>
      </table>
    </div>
  </div>
</section>
${khoiLoaiCan}
${khoiPhanKhu}
${khoiMatBang}
${khoiTienDo}
${khoiTienIch}
${khoiChuDauTu}
<section class="section section--tight section--paper">
  <div class="container">
    <div class="en-prose">
      <span class="eyebrow">The 30% cap, applied here</span>
      <h2>How much of this building foreigners may own</h2>
      ${hanMuc}
      <p>The rule itself, and the fifty-year term that comes with it, are set out in <a href="/en/foreign-ownership-vietnam.html">our guide to the ownership rules</a>, written from Articles 19 and 20 of the Law on Housing 2023.</p>
    </div>
  </div>
</section>

<section class="section section--tight section--ivory">
  <div class="container">
    <div class="en-prose">
      <h2>Before you commit</h2>
      <ul>
        ${d.luuY.map((l) => `<li>${l}</li>`).join("\n        ")}
        <li><b>Ask for the foreign quota in writing.</b> A verbal "there is still room" is worth nothing if the certificate is later refused. The developer can confirm the remaining quota for the specific building.</li>
        <li><b>Check the term on the draft certificate.</b> A foreign individual owns for 50 years from issue, renewable once. If you are married to a Vietnamese citizen living in Vietnam, you own on the same footing as they do, with no term, and the paperwork differs.</li>
      </ul>
    </div>
    <div class="mt-3" style="max-width:640px;margin-inline:auto">
      ${formLead(
        d.leadSource,
        `Ask about ${d.name}`,
        "Tell us the unit type you have in mind. We come back with the remaining foreign quota for that building and the developer's current price sheet."
      )}
    </div>
    <div class="en-prose mt-3">
      <p><a href="${d.viPath}" hreflang="vi" lang="vi">Read the full Vietnamese page for ${d.name}</a> &middot; <a href="/en/projects.html">Compare with the other projects</a>${
        /* Chỉ dự án nằm trong khu Thảo Điền – An Phú mới dẫn sang trang khu,
           để không gửi khách Vinhomes Grand Park đi đọc về một khu cách
           đó hơn mười cây số. */
        d.khuThaoDien ? ' &middot; <a href="/en/thao-dien.html">What living in Thao Dien is actually like</a>' : ""
      }</p>
    </div>
  </div>
</section>
`;

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL + "/en/index.html" },
        { "@type": "ListItem", position: 2, name: "Projects", item: SITE_URL + "/en/projects.html" },
        { "@type": "ListItem", position: 3, name: d.name, item: SITE_URL + "/en/" + d.slug }
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "ApartmentComplex",
      name: d.name,
      url: SITE_URL + "/en/" + d.slug,
      /* Khai mọi ảnh có thật của dự án, không chỉ ảnh bìa: Google
         dùng mảng này cho thẻ ảnh trong kết quả tìm kiếm. */
      image: [d.image, ...(d.anh || []).map((a) => a.src)]
        .filter((s, i, arr) => s && docCo(s) && arr.indexOf(s) === i)
        .map((s) => SITE_URL + s),
      description: d.description,
      /* Chỉ khai số căn khi chủ đầu tư thật sự công bố con số đó.
         Khu đô thị nhiều toà không có tổng số căn công bố -> bỏ trường. */
      ...(d.soCan ? { numberOfAccommodationUnits: d.soCan } : {}),
      address: {
        "@type": "PostalAddress",
        streetAddress: d.diaChi,
        addressLocality: d.phuong,
        addressRegion: "Ho Chi Minh City",
        addressCountry: "VN"
      }
    }
  ];

  return {
    slug: d.slug,
    title: d.title,
    description: d.description,
    keywords: d.keywords,
    image: d.image,
    ogType: "article",
    body,
    schema
  };
}

/* Biểu tượng dùng lại kiểu của bản tiếng Việt (nét 2px, 24×24). */
const ICON_PIN =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>';
const ICON_CHECK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

/* ---------- dữ liệu từng dự án ---------- */

const DU_AN = [
  /* ============ 1. THE BERKLEY ============ */
  {
    slug: "the-berkley.html",
    khuThaoDien: true,
    name: "The Berkley",
    viPath: "/du-an/the-berkley.html",
    leadSource: "en-the-berkley",
    image: "/assets/img/media/the-berkley.jpg",
    soCan: 85,
    soThap: 1,
    motToa: true,
    diaChi: "177 Vo Nguyen Giap",
    phuong: "An Khanh Ward, Thu Duc City",
    title: "The Berkley, Thao Dien: A Finished Building, 85 Apartments | PaceLand",
    description:
      "The Berkley is a completed 21-floor building of 85 apartments in Thao Dien by SonKim Land. Because it is finished, a foreign buyer can see the actual apartment. The 30% cap means at most 25 units may be foreign-owned.",
    keywords:
      "The Berkley Thao Dien, Thao Dien apartment foreigner, completed apartment Ho Chi Minh City, SonKim Land, buy apartment Thao Dien",
    h1: "The one you can actually walk into",
    sub: "Most apartments in Ho Chi Minh City are sold years before they exist. The Berkley was launched in March 2026 with construction already finished, which removes the single hardest problem of buying from abroad.",
    chips: [
      { n: "85", t: "apartments" },
      { n: "21", t: "floors" },
      { n: "25", t: "the foreign ceiling" }
    ],
    quyetDinh: {
      tieuDe: "Finished changes everything, and 85 units changes the rest",
      doan: [
        "When you buy an apartment that has not been built, you are buying a drawing and a promise, and you pay for both over several years. From another country that is a hard thing to check. The Berkley was launched on 16 March 2026 with the building already complete, so the apartment you are deciding on is one you can stand in. The light, the ceiling height, the view from that specific floor, the noise from the road: all of it is observable rather than rendered.",
        "That also compresses the money. There is no three-year schedule of instalments on a building that is already up, which means the gap between paying and holding something is short.",
        "The second fact cuts the other way. Eighty-five apartments is tiny for this segment, where towers usually count in the thousands, and the foreign ownership cap is thirty per cent <i>of the building</i>. Twenty-five apartments is the entire foreign allocation for The Berkley, forever. On a tower of two thousand, the quota is rarely the binding constraint. Here it is the first question, and it can close while you are still thinking about it.",
        "SonKim Land is the developer behind The Metropole Thu Thiem, so this is not an unknown name. <a href=\"/en/thao-dien.html\">Thao Dien</a>, where it sits, is the district with the longest-established international community in the city: the international schools, the riverside restaurants and the walkable blocks are already there rather than promised. An Phu station on Metro Line 1 is a few minutes away on foot. Read the area page before the building page if you have not lived here, because the streets in this neighbourhood do not all behave the same way in the rainy season."
      ]
    },
    thongSo: [
      ["Developer", "SonKim Land"],
      ["Address", "177 Vo Nguyen Giap, An Khanh Ward (formerly Thao Dien), Ho Chi Minh City"],
      ["Building", "21 floors, 85 apartments"],
      ["Construction status", "Complete. Launched to market 16 March 2026 with the building finished; first apartments handed over by early July 2026"],
      ["Reference price", "Around VND 250 million per m&sup2; (reference, September 2026)"],
      ["Unit mix", "<i>Not published as a full schedule.</i> Ask for the current availability list"],
      ["Transport", "Walking distance to An Phu station, Metro Line 1"],
      ["Foreign ceiling", "25 apartments (30% of 85, rounded down)"]
    ],
    luuY: [
      "<b>Quota first, unit second.</b> On a building of 85 apartments the foreign allocation is 25. Establish what remains before you spend time choosing a floor.",
      "<b>Use the fact that it is built.</b> Visit the actual apartment, not the show unit, and at the time of day you would live in it. This is the one project on our list where that is possible today.",
      "<b>The price is a reference, not a quote.</b> Around VND 250 million per m&sup2; was the figure in September 2026. Ask for the price of the specific unit, and whether it is quoted before or after VAT and the maintenance fee."
    ]
  },

  /* ============ 2. EATON PARK ============ */
  {
    slug: "eaton-park.html",
    khuThaoDien: true,
    name: "Eaton Park",
    viPath: "/du-an/eaton-park.html",
    leadSource: "en-eaton-park",
    image: "/assets/img/media/eaton-park-1.jpg",
    soCan: 1980,
    soThap: 6,
    motToa: false,
    diaChi: "63 Mai Chi Tho",
    phuong: "Binh Trung Ward, Thu Duc City",
    title: "Eaton Park by Gamuda Land: All Six Towers Topped Out | PaceLand",
    description:
      "Eaton Park is a 3.76 hectare, six-tower project of 1,980 apartments on Mai Chi Tho by Gamuda Land of Malaysia. All six towers topped out in August 2026; handover is expected from Q3 2027.",
    keywords:
      "Eaton Park Ho Chi Minh City, Gamuda Land Vietnam, Mai Chi Tho apartment, apartment for foreigners Thu Duc, Gamuda Land apartment handover 2027",
    h1: "Built by a developer you can look up, and already at full height",
    sub: "Gamuda Land is listed in Kuala Lumpur and has been building in Vietnam since 2007. All six towers at Eaton Park topped out on 12 August 2026, and the developer expects to start handing over from the third quarter of 2027.",
    chips: [
      { n: "6", t: "towers, all topped out" },
      { n: "1,980", t: "apartments" },
      { n: "Q3 2027", t: "expected start of handover" }
    ],
    quyetDinh: {
      tieuDe: "The structure is finished, and the address suits a landlord",
      doan: [
        "The question that decides most off-plan purchases is not the finish or the view. It is how long your money sits with a developer before you hold anything. At Eaton Park the riskiest stretch is over: all six towers reached their top floor on 12 August 2026, and the developer expects to start handing over from the third quarter of 2027. Nothing has been handed over yet, so treat that as a target and get the date for your own tower into the contract.",
        "Who is building it is the other half. Gamuda Land is the property arm of a company listed on the Malaysian exchange, and it has operated in Vietnam since 2007. For someone who cannot drop in on a construction site, a developer with published accounts in a jurisdiction they can read is worth something that a brochure is not.",
        "Then there is the address. Eaton Park fronts Mai Chi Tho, the boulevard that runs to Thu Thiem and on into District 1, with the expressway toward the future Long Thanh airport at the other end. That corridor already holds the city's densest concentration of expatriate tenants, which is the reason this project reads differently as an investment than one further out: the tenant pool is next door rather than hypothetical.",
        "Six towers also means six separate foreign quotas. That is to your advantage here. Where a single building can close, a project of this size usually has at least one tower with room."
      ]
    },
    thongSo: [
      ["Developer", "Gamuda Land (Malaysia), operating in Vietnam since 2007"],
      ["Address", "63 Mai Chi Tho, Binh Trung Ward (formerly An Phu), Thu Duc City"],
      ["Site", "3.76 hectares"],
      ["Buildings", "6 towers of 29 to 39 floors, named Alpine, Forest, Cove, Lagoon, Grove and Strait"],
      ["Units", "1,980 apartments and 72 shophouses"],
      ["Unit mix", "1 bedroom 51.9&ndash;55.8 m&sup2;, 2 bedroom 71.7&ndash;79.5 m&sup2;, 3 bedroom 103.7&ndash;104.8 m&sup2;, plus penthouses"],
      [
        "Reference prices (phase 3, July 2026)",
        "1 bedroom VND 9.5&ndash;10.5 billion &middot; 2 bedroom VND 13.5&ndash;15 billion &middot; 3 bedroom VND 20.5&ndash;21.5 billion"
      ],
      ["Construction", "All six towers topped out 12 August 2026"],
      ["Handover", "Expected from Q3 2027 (announced 12 August 2026). The developer's website lists phase 1 for Q2 2027 and phase 2 for Q4 2027"],
      ["Foreign ceiling", "30% of each tower, counted tower by tower"]
    ],
    luuY: [
      "<b>Ask which tower, not just which project.</b> With six buildings the quota differs between them, and so does the handover position. The answer that matters is for the tower you are buying in.",
      "<b>Prices quoted are from phase 3, July 2026.</b> Later phases are priced separately. Ask for the sheet that applies to the unit you want and the date on it.",
      "<b>If you are buying to let, treat any rent quoted for Eaton Park as a projection.</b> No tower has been handed over yet. Ask for signed rents in finished buildings along Mai Chi Tho and compare."
    ]
  },

  /* ============ 3. GLADIA HEIGHTS ============ */
  {
    slug: "gladia-heights.html",
    name: "Gladia Heights",
    viPath: "/du-an/gladia-heights.html",
    leadSource: "en-gladia-heights",
    image: "/assets/img/media/gladia-heights-1.jpg",
    soCan: 616,
    soThap: 3,
    motToa: false,
    diaChi: "Vo Chi Cong",
    phuong: "Binh Trung Dong Ward, Thu Duc City",
    title: "Gladia Heights: The Keppel Land Joint Venture, and Its Timeline | PaceLand",
    description:
      "Gladia Heights is a Khang Dien and Keppel Land joint venture on Vo Chi Cong: three 15-floor towers, 616 apartments, handover expected Q4 2027 and certificates in 2028.",
    keywords:
      "Gladia Heights, Keppel Land Vietnam, Khang Dien, Vo Chi Cong apartment, Singapore developer Ho Chi Minh City, low density apartment Thu Duc",
    h1: "A Singapore partner, and two years before you hold anything",
    sub: "Gladia Heights is a joint venture between Khang Dien and Keppel Land, the property arm of Singapore-listed Keppel Ltd. Three towers, fifteen floors, 616 apartments. Handover is expected in Q4 2027 and certificates in 2028.",
    chips: [
      { n: "3", t: "towers, 15 floors" },
      { n: "616", t: "apartments" },
      { n: "Q4 2027", t: "expected handover" }
    ],
    quyetDinh: {
      tieuDe: "Who you are trusting, and for how long",
      doan: [
        "Buying off-plan is an act of trust in a company, stretched over years. Gladia Heights is a joint venture between Khang Dien and Keppel Land. Keppel Land itself was taken private in 2015 and is not listed; it is the property arm of Keppel Ltd, which is listed in Singapore and reports there. For a buyer sitting outside Vietnam that still matters, because it puts a regulator, a reporting calendar and a share price behind the name, one level up. It is worth knowing which of the two you are actually contracting with, and the answer is on the contract.",
        "The length of the trust is the thing to be clear-eyed about. The project launched on 1 August 2026; handover is expected in the fourth quarter of 2027 and certificates in 2028. That is roughly two years of paying into a building you do not yet own, and the certificate, the document that actually proves ownership, arrives later still. None of that is unusual here. It is simply the part that a rendering never shows, and it is the reason the payment schedule deserves as much attention as the floor plan.",
        "What you get in exchange is unusual density, or rather the lack of it. Three towers of fifteen floors holding 616 apartments is low for this segment, where the normal shape is a thousand units stacked thirty floors up. Three sides of the site face the Rach Chiec river. Phase one occupies 1.26 hectares inside an integrated cluster of about 60 hectares the two developers are building out.",
        "Three towers means three quotas. Ask which of them still has foreign room before you choose a view."
      ]
    },
    thongSo: [
      ["Developers", "Khang Dien (Vietnam) and Keppel Land (Singapore)"],
      ["Address", "Vo Chi Cong, Binh Trung Dong Ward (former), Thu Duc City"],
      ["Site", "Phase 1 is 1.26 hectares, inside an integrated cluster of about 60 hectares"],
      ["Buildings", "3 towers of 15 floors"],
      ["Units", "616 apartments and 23 commercial units"],
      [
        "Unit mix",
        "1 bedroom 50.3&ndash;53.5 m&sup2; &middot; 2 bedroom 71.4&ndash;85.1 m&sup2; &middot; 3 bedroom 115&ndash;124.7 m&sup2; &middot; 4 bedroom about 144.2 m&sup2;"
      ],
      ["Reference price", "From VND 4.4 billion (reference, September 2026)"],
      ["Launched", "1 August 2026"],
      ["Handover", "Expected Q4 2027"],
      ["Certificates", "Expected 2028"],
      ["Setting", "Three sides facing the Rach Chiec river, adjacent to Thu Thiem"],
      ["Foreign ceiling", "30% of each tower, counted tower by tower"]
    ],
    luuY: [
      "<b>Read the payment schedule as a calendar, not a list.</b> Handover in Q4 2027 means instalments through 2027. Work out what you will have paid, and when, before the keys exist.",
      "<b>Handover and certificate are two different dates.</b> Handover is expected Q4 2027, the certificate in 2028. Ownership is proved by the second one.",
      "<b>Ask what the contract says if the dates move.</b> Delay is common. What matters is what the contract obliges the developer to do about it, and whether a bank guarantee stands behind the obligation."
    ]
  },

  /* ============ 4. THE PRIVE ============ */
  {
    slug: "the-prive.html",
    khuThaoDien: true,
    name: "The Privé",
    viPath: "/du-an/the-prive.html",
    leadSource: "en-the-prive",
    image: "/assets/img/media/the-prive-2.jpg",
    soCan: 3175,
    soThap: 12,
    motToa: false,
    diaChi: "Nam Rach Chiec",
    phuong: "An Phu Ward, Thu Duc City",
    title: "The Privé: Large, Well Priced, First Handovers From Q3 2027 | PaceLand",
    description:
      "The Privé is a 6.7 hectare, twelve-tower project of 3,175 apartments at Nam Rach Chiec by Bluemarq Group. Phase 1 topped out in November 2026; the first apartments are expected from Q3 2027.",
    keywords:
      "The Prive Ho Chi Minh City, Nam Rach Chiec apartment, Bluemarq Group, Dat Xanh, luxury apartment Thu Duc foreigner",
    h1: "Handovers have a start date. Your tower does not, yet",
    sub: "Twelve towers, 3,175 apartments, twenty-five per cent building density and a reference price of about VND 133 million per m&sup2;. Phase 1 topped out on 7 November 2026 and the developer expects to hand over the first apartments from the third quarter of 2027. It has not published a date for each tower.",
    chips: [
      { n: "12", t: "towers" },
      { n: "3,175", t: "apartments" },
      { n: "25%", t: "building density" }
    ],
    quyetDinh: {
      tieuDe: "The date that costs you money is the one for your own tower",
      doan: [
        "The Prive is generous with detail. Six point seven hectares at Nam Rach Chiec, twelve towers of thirty-three to thirty-five floors, 3,175 apartments from one to three bedrooms plus duplexes and penthouses, building density of twenty-five per cent, three sides along the Giong Ong To river. The reference price of about VND 133 million per m&sup2; (before VAT, measured to the centre of the wall, July 2026) is low for a luxury product in the Eastern districts. Construction is real and verifiable: phase 1 topped out on 7 November 2026 and the phase 2 towers are still rising.",
        "At the topping-out ceremony the developer said it expects to hand over the first apartments from the third quarter of 2027. That is a start for the project as a whole, not a commitment for any particular tower, and we are not going to guess at the rest.",
        "For a Vietnamese buyer putting down a deposit near home, a loose handover date is an irritation. For a foreign buyer it is the central term of the deal. Your instalments are tied to a construction calendar; your fifty-year ownership term starts from the issue of the certificate, not from the day you pay; and if you are buying to let, every month of delay is a month of rent that does not exist. A schedule without an end date is a schedule you cannot price.",
        "This does not make it a bad purchase. It makes the handover clause the thing to negotiate and to get in writing, with whatever the contract provides if the date slips, before any money moves. Twelve towers also means twelve separate foreign quotas, so there is usually room somewhere in the project even when a particular tower is closed."
      ]
    },
    thongSo: [
      ["Developer", "Bluemarq Group (formerly Dat Xanh Group)"],
      ["Address", "Nam Rach Chiec, An Phu Ward (former), Thu Duc City, beside the expressway service road"],
      ["Site", "6.7 hectares, three sides on the Giong Ong To river"],
      ["Buildings", "12 towers of 33 to 35 floors"],
      ["Units", "3,175 apartments: 1 to 3 bedrooms, duplexes and penthouses"],
      ["Sizes", "Commonly 49.8&ndash;98.5 m&sup2;"],
      ["Building density", "25%"],
      [
        "Reference price",
        "About VND 133 million per m&sup2;, before VAT, measured to the centre of the wall (July 2026). Entry around VND 6.6 billion"
      ],
      ["Construction (November 2026)", "Phase 1 topped out on 7 November 2026; phase 2 towers still rising"],
      ["Handover", "First apartments expected from Q3 2027. <b>No date published for each tower</b>"],
      ["Foreign ceiling", "30% of each tower, counted tower by tower"]
    ],
    luuY: [
      "<b>Get your tower's handover date into the contract.</b> The developer has published a start, the third quarter of 2027 for the first apartments, but not a date for each tower. That date governs your instalments, your rent and the start of your fifty-year clock.",
      "<b>Check how the price is measured.</b> About VND 133 million per m&sup2; is quoted to the centre of the wall and before VAT. Measured differently, or after tax and the maintenance fee, the number per usable square metre is higher.",
      "<b>Use the construction progress.</b> Phase 1 has topped out and phase 2 is still rising. A tower further along is a shorter wait and a shorter payment exposure."
    ]
  },

  /* ============ 5. VINHOMES GRAND PARK ============ */
  {
    slug: "vinhomes-grand-park.html",
    name: "Vinhomes Grand Park",
    viPath: "/du-an/vinhomes-grand-park.html",
    leadSource: "en-vinhomes-grand-park",
    image: "/assets/img/media/vinhomes-grand-park-1.jpg",
    /* Khu đô thị 271 ha, nhiều toà qua nhiều giai đoạn. Chủ đầu tư
       KHÔNG công bố tổng số căn toàn khu, nên không đặt soCan —
       schema sẽ bỏ trường numberOfAccommodationUnits. 70.000 là số
       CƯ DÂN, không phải số căn; đừng nhầm hai con số này. */
    soCan: null,
    khuDoThi: true,
    motToa: false,
    diaChi: "Nguyen Xien and Phuoc Thien",
    phuong: "Long Binh Ward",
    title: "Vinhomes Grand Park: The Entry Price, and Where Titles Already Exist | PaceLand",
    description:
      "Vinhomes Grand Park is a 271 hectare township in Long Binh Ward with more than 70,000 residents. Entry from VND 2.1 billion, and more than 11,000 ownership certificates had been issued by the end of 2024.",
    keywords:
      "Vinhomes Grand Park foreigner, cheap apartment Ho Chi Minh City, VND 2 billion apartment, Vinhomes township, pink book certificate Vietnam",
    h1: "The cheapest way in, and the only one with a certificate track record",
    sub: "Entry from about VND 2.1 billion. More than 70,000 people already live here, and more than 11,000 ownership certificates had been issued by the end of 2024. The trade-off is distance from the centre.",
    chips: [
      { n: "271", t: "hectares" },
      { n: "11,000+", t: "certificates issued" },
      { n: "VND 2.1bn", t: "entry price" }
    ],
    quyetDinh: {
      tieuDe: "Proof that the paperwork actually completes",
      doan: [
        "There is one thing a foreign buyer cannot check on an unbuilt project, and it is the thing that matters most: whether the ownership certificate ever arrives. You can read the law, confirm the quota, sign a good contract, and still be waiting years later because the developer's own paperwork stalled. On a project that has never delivered a certificate, nobody can show you otherwise.",
        "Vinhomes Grand Park can. More than 11,000 certificates had been handed to residents by the end of 2024. That is not a promise about the future, it is a record of a process that has already run thousands of times at this address. For a first purchase in Vietnam, bought from abroad, that record is worth more than a better view somewhere else.",
        "The entry price is the other argument. From about VND 2.1 billion (reference, December 2025) for units between 27 and 108 m&sup2;, this is the least expensive way into the market on our list by a wide margin, and the township around it is finished rather than rendered: a 36 hectare central park, Vincom Mega Mall open since June 2024, the Grand Park amusement park since December 2024, a Vinmec clinic since July 2025, two Vinschool campuses and an internal bus network.",
        "The honest cost is geography. Long Binh Ward is a long way from District 1, and no amount of landscaping changes that. The elevated section of Ring Road 3, more than three kilometres of it, runs through the township and was expected to open on 30 September 2026, which improves the drive. But if your life is in the centre, this is a compromise, and you should weigh it as one rather than be talked out of noticing."
      ]
    },
    thongSo: [
      ["Developer", "Vinhomes. The registered developer entity is Green City Development JSC, a Vinhomes subsidiary"],
      ["Address", "Long Binh Ward, Ho Chi Minh City (formerly Long Binh and Long Thanh My wards, Thu Duc City)"],
      ["Site", "271 hectares, fronting Nguyen Xien and Phuoc Thien, bounded by the Dong Nai and Tac rivers"],
      ["Residents", "More than 70,000 (developer figure, 2026). Selling since mid-2019"],
      [
        "High-rise zones",
        "The Rainbow, The Origami, The Beverly, The Beverly Solari, Glory Heights and The Opus One, the final high-rise zone, developed with Samty of Japan and topped out 31 July 2025"
      ],
      [
        "International partners",
        "Mitsubishi Corporation and Nomura Real Estate co-developed The Origami, The Beverly Solari and Glory Heights"
      ],
      ["Reference price", "From VND 2.1 billion (reference, December 2025)"],
      ["Unit mix", "Studio to 3 bedrooms, 27&ndash;108 m&sup2;"],
      ["Certificates", "More than 11,000 issued by the end of 2024"],
      [
        "Amenities in operation",
        "36 hectare central park &middot; Vincom Mega Mall since June 2024 &middot; Grand Park amusement park since December 2024 &middot; Vinmec clinic since July 2025 &middot; two Vinschool campuses &middot; internal VinBus network"
      ],
      ["Still selling (September 2026)", "The Opus One, The Beverly, and Manhattan Glory villas"],
      [
        "Transport",
        "More than 3 km of elevated Ring Road 3 runs through the township, expected to open 30 September 2026"
      ],
      ["Foreign ceiling", "30% of each building, counted building by building"]
    ],
    luuY: [
      "<b>Note that the landed homes are a different rule.</b> The villas and shophouses here are not apartments. Foreign ownership of landed housing is capped at 250 houses in an area of ward-sized population, which is a far tighter constraint than the apartment cap.",
      "<b>Ask which building, and whether it is delivered.</b> This is a township of many buildings at different stages. A delivered one with certificates issued is a different purchase from a zone still selling off-plan.",
      "<b>Visit at rush hour if you can.</b> The distance to the centre is the real trade-off here, and it is better measured in a car at 6pm than on a map."
    ]
  }
];

/* ============================================================
   Ảnh và các khối thông tin đầy đủ, gộp vào DU_AN theo slug.

   Để riêng ở đây thay vì chèn vào từng mục phía trên, vì phần
   trên là LỜI (đã viết và soát kỹ), phần này là DỮ KIỆN + ẢNH.
   Trộn hai thứ vào nhau thì lần sau sửa ảnh phải đọc lại cả bài.

   ĐÃ MỞ TỪNG ẢNH RA XEM trước khi viết alt và chú thích, không
   đoán theo tên file. Việc đó bắt được ba chỗ tên file nói sai
   nội dung, ghi lại để người sau khỏi mắc lại:
     · the-berkley-tien-do.webp   KHÔNG phải ảnh tiến độ — là ảnh
       nội thất, người ngồi bệ cửa sổ nhìn ra tuyến metro.
     · the-prive-tien-do.webp     KHÔNG phải ảnh tiến độ — là ảnh
       phòng khách căn mẫu.
     · the-berkley-mat-bang.webp  là mặt bằng tầng BẰNG TIẾNG ANH
       sẵn, có bảng diện tích tim tường và thông thuỷ từng căn.
   Nên ở đây ảnh được xếp theo NỘI DUNG THẬT, không theo tên file.

   Một ảnh bị loại hẳn khỏi bản tiếng Anh:
     · the-prive-1.jpg — poster bán hàng tiếng Việt, có cả chương
       trình bốc thăm trúng Mercedes. Khách nước ngoài không đọc
       được, và quay số trúng xe không phải thứ nên chào người
       đang cân nhắc bỏ vài tỉ mua nhà ở nước khác.

   Bản đồ và mặt bằng còn lại đều gắn nhãn tiếng Việt. Không bỏ,
   vì chúng mang thông tin thật và khách tự đọc được hình; thay
   vào đó chú thích tiếng Anh dịch sẵn những nhãn đáng giá (tên
   trường quốc tế, bệnh viện, tuyến metro, mốc thời gian).
   ============================================================ */

const BO_SUNG = {
  /* ---------------- THE BERKLEY ---------------- */
  "the-berkley.html": {
    anhTieuDe: "A building you can photograph, not render",
    anhMoTa:
      "These are photographs rather than renders, which is the whole point of this project: it was finished before it was launched. The floor plan below is the developer's own, in English, with floor area and useable area given separately for every unit type.",
    anh: [
      {
        src: "/assets/img/media/the-berkley.jpg",
        alt: "The Berkley, a 21-floor white tower in Thao Dien, with a Metro Line 1 train crossing the elevated viaduct in front of it at dusk",
        cap: "The completed building on Vo Nguyen Giap. The train on the viaduct is Metro Line 1; An Phu station is a few minutes away on foot."
      },
      {
        src: "/assets/img/du-an/the-berkley-tien-do.webp",
        alt: "Inside a Berkley apartment: a window seat beside a full-height window looking down on the Metro Line 1 viaduct and the road below",
        cap: "The outlook from the apartments facing the road. Go and see this in person at the hour you would actually be home: Vo Nguyen Giap is a main road, and the viaduct carries trains until late."
      },
      {
        loai: "vi-tri",
        src: "/assets/img/du-an/the-berkley-vi-tri.webp",
        alt: "Map of The Berkley's position in Thao Dien relative to the Saigon river, District 1 and Metro Line 1",
        cap: "Developer location map. Labels are in Vietnamese: <i>Qu&acirc;n 1</i> is District 1, <i>S&ocirc;ng S&agrave;i G&ograve;n</i> the Saigon river, <i>C&acirc;u</i> a bridge and <i>Ga</i> a station."
      },
      {
        loai: "mat-bang",
        src: "/assets/img/du-an/the-berkley-mat-bang.webp",
        alt: "The Berkley typical floor plan for levels 5 to 9 and 12 to 19, showing five apartments per floor numbered C1 to C5 with floor area and useable area for each",
        cap: "The developer's floor plan for levels 5&ndash;9 and 12&ndash;19, in English. Note that it gives <b>FA</b> (floor area) and <b>UA</b> (useable area) separately for every unit &mdash; the gap between the two is the subject of the price warning further down this page."
      }
    ],
    viTriTieuDe: "Thao Dien, and a station you can walk to",
    viTriDiem: [
      {
        t: "An Phu station, Metro Line 1",
        d: "Walking distance. Line 1 runs from Ben Thanh in District 1 to Suoi Tien, and has been carrying passengers since December 2024 &mdash; this is an operating railway, not a planned one."
      },
      {
        t: "Thao Dien",
        d: "The longest-established international neighbourhood in the city. International schools, riverside restaurants and walkable blocks already exist here rather than being promised in a masterplan."
      },
      {
        t: "Vo Nguyen Giap, formerly the Hanoi Highway",
        d: "The main road east out of the centre. Fast when it moves, and the reason to check the apartment's orientation and glazing before you commit."
      },
      {
        t: "Gateway Thao Dien",
        d: "The adjacent cluster, delivered by the same developer in 2018. The Berkley is the last plot of it, so the neighbourhood around the building is finished."
      }
    ],
    viTriGhiChu:
      "Thao Dien sits on low ground beside the river and parts of it flood in heavy rain. That is a street-by-street question, not a district-wide one, and it is worth asking about this specific address before you sign anything.",
    loaiCanCot: ["Unit type", "Floor area", "Useable area", "Apartment numbers"],
    loaiCanMoTa:
      "Read from the developer's floor plan for levels 5&ndash;9 and 12&ndash;19, reproduced above. Five apartments per floor. Floor area is measured to the centre of the wall; useable area is what you can actually stand on, and it is the number to compare against other projects. The developer has not published a full price schedule by unit type.",
    loaiCan: [
      ["C1", "141.70 m&sup2;", "129.52 m&sup2;", "C05.01&ndash;C09.01, C12.01&ndash;C19.01"],
      ["C2", "176.78 m&sup2;", "161.91 m&sup2;", "C05.02&ndash;C09.02, C12.02&ndash;C19.02"],
      ["C3", "93.68 m&sup2;", "84.10 m&sup2;", "C05.03&ndash;C09.03, C12.03&ndash;C19.03"],
      ["C4", "143.58 m&sup2;", "128.67 m&sup2;", "C05.04&ndash;C09.04, C12.04&ndash;C19.04"],
      ["C5", "81.17 m&sup2;", "72.32 m&sup2;", "C05.05&ndash;C19.05"]
    ],
    matBangMoTa:
      "The Berkley's floor plan is unusual on this site in being published in English, and in separating floor area from useable area for every unit type. Levels 10 and 11 are not on this plan; amenities sit on levels 20 and 21.",
    tienDoDoan: [
      "There is nothing outstanding. The building was structurally complete when it was launched on 16 March 2026, which is the reverse of the normal order in this market.",
      "According to the developer, a buyer pays 30% of the contract value and takes the apartment in the fourth quarter of 2026. That is a few months of exposure rather than the three or four years an off-plan purchase normally carries, and it is the single strongest argument for this building."
    ],
    tienIchTieuDe: "What this building offers",
    tienIch: [
      "Finished and handed over &mdash; you view the actual apartment",
      "Walking distance to An Phu station, Metro Line 1",
      "Amenity floors on levels 20 and 21",
      "Only 85 apartments, five per floor",
      "Licensed for short and long-term letting",
      "Established international community in Thao Dien"
    ],
    chuDauTu: {
      doan: [
        "SonKim Land is the developer. The name that will mean something to you is The Metropole Thu Thiem, which is theirs, and the Gateway Thao Dien cluster next door, which they delivered in 2018. The Berkley is the final plot of that cluster.",
        "SonKim Land is also behind Metronas Thu Thiem, the mixed-use project beside the future Thu Thiem station that the market used to call The Megapolis; the new name and its first two towers, The Orbis, were announced on 14 December 2026 and nothing there is on sale yet. None of that guarantees anything about your purchase, but it does mean the company has delivered buildings at this address before and is still trading under the same name &mdash; which is more than can be said for every developer in this market."
      ]
    }
  },

  /* ---------------- EATON PARK ---------------- */
  "eaton-park.html": {
    anhTieuDe: "Six towers, and a real photograph of them",
    anhMoTa:
      "The first two images are developer renders. The construction photograph further down the page is dated February 2026 and labels each of the six towers by name, so you can see exactly how far each one had got.",
    anh: [
      {
        src: "/assets/img/media/eaton-park-2.jpg",
        alt: "Aerial render of Eaton Park's six towers at dusk, standing above a lake and dense greenery with the Ho Chi Minh City skyline behind",
        cap: "The six towers as designed, seen from the south with the city skyline behind. The water in the foreground is the Rach Chiec creek system."
      },
      {
        src: "/assets/img/media/eaton-park-1.jpg",
        alt: "View at sunset from an upper-floor Eaton Park balcony over low-rise housing and a river towards the distant city skyline",
        cap: "The outlook from an upper floor on the city side at sunset. The low-rise roofs in the middle distance are the An Phu neighbourhood."
      },
      {
        src: "/assets/img/media/eaton-park-3.jpg",
        alt: "The lit Eaton Park entrance gateway at dusk with retail units at podium level and two towers rising behind",
        cap: "The entrance and the retail podium. Seventy-two shophouses sit at the base of the towers."
      },
      {
        loai: "vi-tri",
        src: "/assets/img/du-an/eaton-park-vi-tri.webp",
        alt: "Developer map showing Eaton Park's position relative to District 1, Thu Thiem, Tan Son Nhat airport and the Long Thanh expressway",
        cap: "Developer location map, labelled in Vietnamese. <i>S&acirc;n Bay Qu&ocirc;c T&ecirc; T&acirc;n S&#417;n Nh&acirc;t</i> is the existing international airport, <i>Ga Thu Thi&ecirc;m</i> the Thu Thiem station, <i>Tuy&ecirc;n Metro 1</i> is Metro Line 1 and <i>Cao T&ocirc;c Long Th&agrave;nh &ndash; D&acirc;u Gi&acirc;y</i> the expressway towards the new Long Thanh airport."
      },
      {
        loai: "mat-bang",
        src: "/assets/img/du-an/eaton-park-mat-bang.webp",
        alt: "Eaton Park site plan seen from above, showing the six towers in two clusters either side of a central road, with numbered amenities and Mai Chi Tho running along the top",
        cap: "The 3.76 hectare site. <i>Mai Ch&iacute; Tho</i> along the top is the boulevard to Thu Thiem and District 1; the numbered markers are the amenities, and the water along the bottom edge is the creek."
      },
      {
        loai: "tien-do",
        src: "/assets/img/du-an/eaton-park-tien-do.webp",
        alt: "Construction photograph of Eaton Park dated February 2026, with the six towers labelled Strait, Grove, Lagoon, Cove, Alpine and Forest, tower cranes still in place",
        cap: "Construction as at February 2026 &mdash; the Vietnamese caption top right reads &lsquo;progress update, February 2026&rsquo;. The towers are named on the photograph; the Landmark 81 skyscraper is visible on the far left for scale."
      }
    ],
    viTriTieuDe: "On the boulevard that runs to Thu Thiem",
    viTriDiem: [
      {
        t: "Mai Chi Tho",
        d: "The project fronts the boulevard that runs west into Thu Thiem and the tunnel to District 1, and east towards the expressway for the future Long Thanh airport."
      },
      {
        t: "An Phu interchange",
        d: "The junction where Mai Chi Tho meets the Long Thanh &ndash; Dau Giay expressway, immediately beside the project. Being this close to an interchange cuts both ways: quick access, and traffic."
      },
      {
        t: "Thu Thiem",
        d: "The new financial district across the river, a short drive west. This is the reason the whole corridor is priced the way it is."
      },
      {
        t: "An Phu and Thao Dien",
        d: "The established expatriate neighbourhoods are next door, which is why the tenant pool here is real rather than projected. If you are buying to let, that is the number that matters."
      }
    ],
    viTriGhiChu:
      "Fronting a boulevard and sitting beside an interchange are selling points for access and a cost in noise. Ask which way your tower and your floor face before you choose, and visit at rush hour if you can.",
    loaiCanCot: ["Type", "Size", "Suits", "Reference price (phase 3, July 2026)"],
    loaiCan: [
      ["1 bedroom", "51.9&ndash;55.8 m&sup2;", "Letting &middot; single occupier", "VND 9.5&ndash;10.5 billion"],
      ["2 bedroom", "71.7&ndash;79.5 m&sup2;", "Couples &middot; small families", "VND 13.5&ndash;15 billion"],
      ["3 bedroom", "103.7&ndash;104.8 m&sup2;", "Families", "VND 20.5&ndash;21.5 billion"],
      ["Penthouse", "Not published", "&mdash;", "Ask for the sheet"]
    ],
    loaiCanMoTa:
      "Prices are the developer's phase 3 reference figures from July 2026 and are not a quote. Later phases are priced separately, so ask for the sheet that covers the tower and the unit you are actually being offered, and check its date.",
    matBangMoTa:
      "The six towers sit in two clusters on either side of a central access road, with the creek along the eastern edge, behind the towers. Which cluster you are in decides your outlook and how far you walk to the podium retail.",
    tienDoDoan: [
      "All six towers reached their top floor on 12 August 2026. The developer expects to start handing over from the third quarter of 2027; facade, services and interior work come first.",
      "The photograph below is dated February 2026 and names each tower, so you can see the state each one was in six months before topping out: Strait and Grove in dark cladding on the left, and Lagoon, Cove, Alpine and Forest still in green site netting on the right."
    ],
    tienIchTieuDe: "What Gamuda Land has committed to building",
    tienIch: [
      "Resort-style swimming pool",
      "Gym and yoga studio",
      "3D golf simulator",
      "Multi-sport courts, pickleball and basketball",
      "Pet park",
      "Riverside park and BBQ area",
      "Retail street at podium level",
      "Children&rsquo;s playground"
    ],
    chuDauTu: {
      doan: [
        "Gamuda Land is the property arm of Gamuda Berhad, listed on the Malaysian exchange, and it has been building in Vietnam since 2007. For a buyer who cannot drop in on a construction site, that matters in a specific way: there are published accounts, filed in a jurisdiction with a regulator you can look up, in a language you are more likely to read than Vietnamese.",
        "That is not the same as a guarantee. A listed parent does not make a project safe, and Vietnamese subsidiaries are separate legal entities &mdash; check which one is named on your contract. But it does give you somewhere to look that is not a sales brochure, which is more than most projects here offer."
      ]
    },
    phanKhuTieuDe: "The two phases, and where each stands",
    phanKhuMoTa:
      "Eaton Park sold in two phases. The phase decides your handover position and, because the foreign cap is counted per building, your quota. Each tower carries its own 30% ceiling.",
    phanKhu: [
      ["Phase 1", "Towers A5 Grove, A6 Strait", "Topped out; developer's website lists handover for Q2 2027"],
      ["Phase 2", "Towers A1 Alpine, A2 Forest, A3 Cove, A4 Lagoon", "Topped out; developer's website lists handover for Q4 2027"]
    ]
  },

  /* ---------------- GLADIA HEIGHTS ---------------- */
  "gladia-heights.html": {
    anhTieuDe: "Three towers, fifteen floors, and the river on three sides",
    anhMoTa:
      "Developer renders. The floor plan further down is published in both Vietnamese and English and names the three towers &mdash; The Future, The First and The Advanta &mdash; which the marketing material does not always do.",
    anh: [
      {
        src: "/assets/img/media/gladia-heights-2.jpg",
        alt: "Aerial render of Gladia Heights: three mid-rise towers beside the Rach Chiec river, with a metro train on an elevated line to the left and landed housing around them",
        cap: "The site from the air, with the river wrapping around it. The elevated line on the left carries the planned Metro Line 6."
      },
      {
        src: "/assets/img/media/gladia-heights-1.jpg",
        alt: "Dusk render of the Gladia Heights towers with illuminated Gladia and Khang Dien signage, villas in the foreground and a metro train crossing behind",
        cap: "The towers at street level. Fifteen floors is low for this segment, where thirty or more is the norm; the villas in front are part of the surrounding cluster."
      },
      {
        loai: "vi-tri",
        src: "/assets/img/du-an/gladia-heights-vi-tri.webp",
        alt: "Developer connectivity map for Gladia Heights showing ring roads, the expressway to Long Thanh airport, a Metro Line 6 station and lists of nearby schools, hospitals and shopping",
        cap: "Developer connectivity map. The four lists along the bottom are, in order, shopping, education, healthcare and leisure &mdash; they name the Australian (AIS), American (TAS) and Vietnam&ndash;Australia (VAS) international schools, RMIT University Vietnam, and the AIH, FV and Vinmec hospitals. The developer puts all of them within 10&ndash;20 minutes."
      },
      {
        loai: "mat-bang",
        src: "/assets/img/du-an/gladia-heights-mat-bang.webp",
        alt: "Bilingual typical floor plan for Gladia Heights naming the three towers The Future B1, The First B2 and The Advanta B3, with unit areas and a legend of one to four bedroom layouts",
        cap: "The typical floor plan, published in Vietnamese and English. It names the three towers &mdash; <b>The Future</b> (B1), <b>The First</b> (B2) and <b>The Advanta</b> (B3) &mdash; and gives two areas per apartment: measured to the outer wall, and to the inner wall. The legend runs 1BS to 4B by bedroom count."
      },
      {
        src: "/assets/img/media/gladia-heights-3.jpg",
        alt: "Annotated aerial plan of the 60 hectare cluster around Gladia Heights showing the neighbouring zones, a metro station and a planned international hospital",
        cap: "The wider 60 hectare cluster that Khang Dien and Keppel are building out, with Gladia Heights marked. Labels are Vietnamese: <i>Tr&#7841;m Metro</i> is a metro station, <i>B&#7879;nh vi&#7879;n qu&#7889;c t&#7871;</i> a planned international hospital and <i>theo quy ho&#7841;ch</i> means &lsquo;per the masterplan&rsquo; &mdash; that is, approved but not built."
      }
    ],
    viTriTieuDe: "Vo Chi Cong, the ring roads, and a metro line that is still a plan",
    viTriDiem: [
      {
        t: "Vo Chi Cong",
        d: "The project fronts it. The road connects north to Ring Road 2 and east towards the Long Thanh &ndash; Dau Giay expressway."
      },
      {
        t: "Metro Line 6, planned",
        d: "The developer&rsquo;s map marks a station nearby. Line 6 is planned, not built, and planned lines in this city have moved before &mdash; price it as an option, not as infrastructure."
      },
      {
        t: "International schools and hospitals",
        d: "The developer places AIS, TAS, VAS and RMIT, and the AIH, FV and Vinmec hospitals, within 10&ndash;20 minutes. Worth checking against your own route at the time of day you would travel."
      },
      {
        t: "The Rach Chiec river on three sides",
        d: "The unusual part of this site. It is also the reason to ask about drainage and about what may be built on the opposite bank."
      }
    ],
    viTriGhiChu:
      "Two of the four points above are about things that do not exist yet: Metro Line 6 and parts of the surrounding cluster. They are reasonable to hope for and unreasonable to pay for today.",
    loaiCanCot: ["Type", "Size", "Suits", "Reference price (September 2026)"],
    loaiCan: [
      ["1 bedroom", "50.3&ndash;53.5 m&sup2;", "Letting &middot; single occupier", "From VND 4.4 billion"],
      ["2 bedroom", "71.4&ndash;85.1 m&sup2;", "Couples &middot; small families", "Ask for the sheet"],
      ["3 bedroom", "115&ndash;124.7 m&sup2;", "Families", "Ask for the sheet"],
      ["4 bedroom", "About 144.2 m&sup2;", "Larger households", "Ask for the sheet"]
    ],
    loaiCanMoTa:
      "Sizes are the developer&rsquo;s published figures. The floor plan above gives two areas for each apartment, measured to the outer wall and to the inner wall; Vietnamese contracts normally price the first and you live in the second, so check which one a quoted price per square metre refers to.",
    matBangMoTa:
      "The typical floor plan is published bilingually, which is rare here and useful. It names the three towers, shows the internal park and the riverside landed area, and colour-codes every apartment by bedroom count.",
    tienDoDoan: [
      "Gladia Heights launched on 1 August 2026. Handover is expected in the fourth quarter of 2027 and the ownership certificates in 2028.",
      "That is roughly two years of paying into a building that does not exist yet, and then a further wait for the document that actually proves you own it. None of that is unusual in this market. It is simply the part a rendering never shows, and the reason the payment schedule deserves as much of your attention as the floor plan. The developer has not published dated construction photographs for this project."
    ],
    tienIchTieuDe: "What Khang Dien and Keppel have committed to building",
    tienIch: [
      "Three sides facing the Rach Chiec river",
      "Low density &mdash; 3 towers of 15 floors",
      "Swimming pool and sports area",
      "Internal park",
      "Shophouses at podium level",
      "23 commercial units",
      "Within a 60 hectare integrated cluster"
    ],
    chuDauTu: {
      doan: [
        "This is a joint venture between Khang Dien, a Vietnamese developer, and Keppel Land. It is worth being precise about the second name, because the marketing is not always: Keppel Land was taken private in 2015 and is not itself listed. It is the property arm of Keppel Ltd, which is listed in Singapore and reports there.",
        "For a buyer outside Vietnam that still counts for something, because it puts a regulator, a reporting calendar and a share price one level above the company building your apartment. What it does not tell you is which entity is named on your contract. Find that out and read that company&rsquo;s obligations, not the group&rsquo;s reputation."
      ]
    }
  },

  /* ---------------- THE PRIVE ---------------- */
  "the-prive.html": {
    anhTieuDe: "Twelve towers on a bend in the river",
    anhMoTa:
      "A render of the completed scheme, two photographs of the show apartment, and the developer&rsquo;s ground-floor masterplan. None of these is a construction photograph; ask for dated ones of your own tower before you decide.",
    anh: [
      {
        src: "/assets/img/media/the-prive-2.jpg",
        alt: "Render of The Prive: a line of tall towers following the curve of the Giong Ong To river, with a landscaped riverside promenade in front and the city skyline in the distance",
        cap: "The scheme as designed, following the river. The promenade along the water is the feature the developer leads with, and three sides of the site face the Giong Ong To."
      },
      {
        src: "/assets/img/du-an/the-prive-tien-do.webp",
        alt: "Living and dining area of The Prive show apartment, with a sofa, dining table, open kitchen and a decorative glass screen",
        cap: "The show apartment. Fittings and furniture in a show unit are not what is handed over &mdash; ask for the written handover specification before you judge the finish."
      },
      {
        src: "/assets/img/media/the-prive-3.jpg",
        alt: "Dining table and open kitchen in The Prive show apartment, with built-in oven, dishwasher and tall fridge",
        cap: "The kitchen in the same show apartment. Check which of these appliances are included in the contract and which were brought in for the photograph."
      },
      {
        loai: "vi-tri",
        src: "/assets/img/du-an/the-prive-vi-tri.webp",
        alt: "Developer map showing The Prive between the An Phu interchange, Thao Dien, Thu Thiem and the expressway towards Long Thanh airport",
        cap: "Developer location map. <i>N&uacute;t giao An Ph&uacute;</i> is the An Phu interchange, <i>Thu Thi&ecirc;m</i> the new financial district, and <i>S&acirc;n bay Qu&ocirc;c t&ecirc; Long Th&agrave;nh</i> the Long Thanh international airport under construction to the east."
      },
      {
        loai: "mat-bang",
        src: "/assets/img/du-an/the-prive-mat-bang.webp",
        alt: "The Prive ground floor masterplan showing twelve towers arranged along the Giong Ong To river with pools, tennis courts, a kindergarten and parking marked",
        cap: "Ground-floor masterplan. The legend marks duplexes, retail, lobbies, the community house, parking and the kindergarten (<i>Nh&agrave; tr&#7867;</i>); <i>S&ocirc;ng Gi&#7891;ng &Ocirc;ng T&#7889;</i> is the river. The sheet carries the developer&rsquo;s own note that it is for reference and the contract governs."
      }
    ],
    viTriTieuDe: "Nam Rach Chiec, beside the expressway service road",
    viTriDiem: [
      {
        t: "The Giong Ong To river on three sides",
        d: "The defining feature of the site, and the reason building density is only 25%. It also means a long river frontage to landscape and to maintain."
      },
      {
        t: "An Phu interchange",
        d: "The junction onto Mai Chi Tho for Thu Thiem and the tunnel to District 1, and onto the expressway heading east."
      },
      {
        t: "The Long Thanh expressway",
        d: "Runs past the site towards the new Long Thanh international airport. Convenient, and the source of the traffic noise on that edge of the project."
      },
      {
        t: "The Global City and Saigon Sport City",
        d: "Both adjoin this stretch of Nam Rach Chiec. The area is being built out as a cluster rather than as single projects, which supports the location and also means years of construction nearby."
      }
    ],
    viTriGhiChu:
      "Everything on this list exists or is under construction, which is not true of every location map in this market. The expressway is also the loudest thing near the site, so ask which towers face it.",
    loaiCanCot: ["Type", "Size", "Suits", "Reference price (July 2026)"],
    loaiCan: [
      ["1 bedroom", "About 49.8 m&sup2;", "Letting &middot; single occupier", "From about VND 6.6 billion"],
      ["2 bedroom", "71.5&ndash;88.7 m&sup2;", "Couples &middot; small families", "Ask for the sheet"],
      ["3 bedroom", "About 98.5 m&sup2;", "Families", "Ask for the sheet"],
      ["Duplex &amp; penthouse", "Not published", "&mdash;", "Ask for the sheet"]
    ],
    loaiCanMoTa:
      "The headline figure of about VND 133 million per m&sup2; is quoted <b>before VAT and measured to the centre of the wall</b>. Both of those push the real cost per useable square metre up, and neither is unusual &mdash; what matters is that you compare like with like when you set this project against another.",
    matBangMoTa:
      "The ground-floor plan shows how the twelve towers are strung along the river with the amenity decks, pools and courts between them. Which tower you are in decides whether you face the water, the internal landscaping or the expressway.",
    tienDoDoan: [
      "Construction is real and verifiable. Phase 1 topped out on 7 November 2026, and the phase 2 towers are still rising.",
      "The handover date is less precise: the developer expects the first apartments from the third quarter of 2027 and has not published a date for each tower. For a foreign buyer this is the central term of the deal, because your instalments are tied to a construction calendar and your fifty-year clock starts at the certificate. Get the date, and whatever remedy applies if it slips, into the contract before any money moves."
    ],
    tienIchTieuDe: "What Bluemarq has committed to building",
    tienIch: [
      "Three resort-style swimming pools",
      "Riverside promenade along the Giong Ong To",
      "Gym, boxing and 3D golf",
      "Tennis and pickleball courts",
      "Mini cinema and co-working space",
      "Kindergarten within the project",
      "Electric vehicle charging",
      "Building density of only 25%"
    ],
    chuDauTu: {
      doan: [
        "The developer is Bluemarq Group, which until recently traded as Dat Xanh Group &mdash; one of the larger listed Vietnamese property companies. A change of name is worth noticing, not because it is sinister in itself, but because it affects what you find when you search for the company&rsquo;s track record and its filings.",
        "Search both names. The history you are trying to assess sits under the old one."
      ]
    }
  },

  /* ---------------- VINHOMES GRAND PARK ---------------- */
  "vinhomes-grand-park.html": {
    anhTieuDe: "A township that already exists",
    anhMoTa:
      "The first image is a photograph, not a render, and that is the point: most of what you can see has been built and is occupied. The summary board below it is the developer&rsquo;s own, in Vietnamese; the caption translates the figures.",
    anh: [
      {
        src: "/assets/img/media/vinhomes-grand-park-1.jpg",
        alt: "Aerial photograph of Vinhomes Grand Park at dusk showing lakes, thousands of occupied low-rise houses, apartment towers and the central park lit up",
        cap: "The township at dusk. Almost everything in this photograph is built and lived in &mdash; more than 70,000 people, on the developer&rsquo;s 2026 figure."
      },
      {
        src: "/assets/img/media/vinhomes-grand-park-2.jpg",
        alt: "Aerial render of Vinhomes Grand Park showing the full township beside the river, with apartment clusters, landed housing and the mall",
        cap: "The masterplan as a whole, seen from the river. The 271 hectare site is bounded by the Dong Nai and Tac rivers."
      },
      {
        src: "/assets/img/media/vinhomes-grand-park-3.jpg",
        alt: "Developer summary board over an aerial photograph of Vinhomes Grand Park, listing the site area, park area, number of schools, mall and hospital sizes",
        cap: "The developer&rsquo;s own summary board, labelled in Vietnamese. It reads: <b>271 hectares</b> total, about <b>23%</b> built on, <b>76 hectares</b> of water and greenery; a <b>36 hectare</b> park plus 15 smaller ones; <b>24</b> schools; a <b>36,000 m&sup2;</b> Vinmec hospital; a <b>50,000 m&sup2;</b> Vincom Mega Mall; a 36-bay, two-storey golf range; and a 43-floor office tower."
      }
    ],
    viTriTieuDe: "Long Binh Ward, and the honest distance",
    viTriDiem: [
      {
        t: "Ring Road 3",
        d: "More than three kilometres of the elevated section runs through the township, and was expected to open on 30 September 2026. This is the single biggest change to the drive from here."
      },
      {
        t: "Distance to District 1",
        d: "This is the real trade-off and no amount of landscaping changes it. If your life is in the centre, measure the journey yourself at 6pm before you decide."
      },
      {
        t: "Everything inside the fence",
        d: "A 36 hectare park, Vincom Mega Mall since June 2024, the Grand Park amusement park since December 2024, a Vinmec clinic since July 2025 and two Vinschool campuses &mdash; open and operating, not planned."
      },
      {
        t: "Internal transport",
        d: "A VinBus network runs inside the township and on route D4. Useful, and a reminder of the scale: this is a place where you need a bus to cross your own neighbourhood."
      }
    ],
    viTriGhiChu:
      "We would rather you weighed the distance than were talked out of noticing it. For a buyer who wants a certificate, a finished neighbourhood and the lowest entry price on this list, the compromise is often worth making &mdash; but it should be a decision, not a surprise.",
    loaiCanCot: ["Type", "Size", "Suits", "Reference price (December 2025)"],
    loaiCan: [
      ["Studio", "From 27 m&sup2;", "Letting &middot; single occupier", "From VND 2.1 billion"],
      ["1&ndash;2 bedroom", "Within the 27&ndash;108 m&sup2; range", "Couples &middot; small families", "Ask for the sheet"],
      ["3 bedroom", "Up to 108 m&sup2;", "Families", "Ask for the sheet"],
      ["Villas &amp; shophouses", "Not published as a schedule", "See the warning below", "Ask for the sheet"]
    ],
    loaiCanMoTa:
      "Apartment sizes run from 27 to 108 m&sup2;, with entry from about VND 2.1 billion on the December 2025 reference. The landed homes are a different legal question entirely: foreign ownership of houses is capped at 250 dwellings in an area of ward-sized population, far tighter than the apartment rule, and it is a separate conversation.",
    tienDoDoan: [
      "Most of this township is built, delivered and occupied. Selling began in mid-2019 and more than 11,000 ownership certificates had been issued to residents by the end of 2024 &mdash; a record of a process that has already completed thousands of times at this address, which is the thing no unbuilt project can offer you.",
      "What is still selling, as at September 2026, is The Opus One, remaining stock at The Beverly, and the Manhattan Glory villas. The Opus One is the final high-rise zone: four towers of 32 to 34 floors, 1,952 apartments, developed with Samty of Japan, topped out on 31 July 2025 with handover planned from March 2026."
    ],
    tienIchTieuDe: "What is already open",
    tienIch: [
      "36 hectare central park",
      "Grand Park amusement park &mdash; open since December 2024",
      "Vincom Mega Mall, 50,000 m&sup2; &mdash; open since June 2024",
      "Vinmec clinic &mdash; open since July 2025",
      "Two Vinschool campuses",
      "VinBus internal network and route D4",
      "Two-storey, 36-bay golf range",
      "15 smaller parks across the township"
    ],
    chuDauTu: {
      doan: [
        "Vinhomes is the largest residential developer in Vietnam and part of Vingroup. The entity registered as the developer of this project is Green City Development JSC, a Vinhomes subsidiary &mdash; that is the name you should expect to see on the paperwork.",
        "Several zones here were co-developed with Japanese partners: Mitsubishi Corporation and Nomura Real Estate on The Origami, The Beverly Solari and Glory Heights, and Samty on The Opus One. For a foreign buyer the relevant point is not the prestige but the delivery record, and at this address that record is unusually long."
      ]
    },
    phanKhuTieuDe: "The zones, and where each one stands",
    phanKhuMoTa:
      "This is a township of many buildings at different stages, not one project. A delivered zone with certificates already issued is a completely different purchase from one still selling off-plan &mdash; and because the foreign cap is counted per building, your quota depends on the specific building too.",
    phanKhu: [
      ["The Rainbow", "Apartments (Sapphire line)", "Delivered. Certificates from March 2023"],
      ["The Origami", "Apartments (Sapphire line)", "Delivered, completed 2022"],
      ["The Manhattan", "Villas, shop villas, shophouses", "Delivered from mid-2021"],
      ["The Manhattan Glory", "Villas, terraced houses, shophouses", "Remaining stock offered (September 2026)"],
      ["The Beverly", "Apartments (Ruby and Diamond standards)", "Delivered; developer stock remains (September 2026)"],
      ["The Beverly Solari", "Apartments, podium shophouses", "Handover under way"],
      ["Glory Heights", "Apartments", "Completed"],
      ["The Opus One", "Apartments", "Selling. Handover planned from March 2026"],
      ["Masteri Centre Point", "Apartments (compound)", "Delivered"],
      ["Lumi&egrave;re Boulevard", "Apartments", "See the developer&rsquo;s current list"]
    ]
  }
};

for (const d of DU_AN) Object.assign(d, BO_SUNG[d.slug] || {});

export function duAnPages(ctx) {
  return DU_AN.map((d) => khungDuAn(d, ctx));
}

/* Cặp trang Việt ↔ Anh của nhóm dự án, build-en.mjs gộp vào CAP_NGON_NGU. */
export const CAP_DU_AN = DU_AN.map((d) => ({ vi: d.viPath, en: "/en/" + d.slug }));
