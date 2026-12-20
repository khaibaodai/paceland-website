/* ============================================================
   ct2-thanh-toan.js — máy tính thanh toán Masteri CT2

   Nguồn số: phiếu tính giá (PTG) của chủ đầu tư, bản lập ngày
   18/12/2026, các sheet NVN-Chuẩn, NVN-TTS và NVN-HTLS (70).
   Chính phiếu đó ghi: "Tiến độ trong PTG này chỉ là dự kiến và có
   tính chất tham khảo. Tiến độ thực tế sẽ theo thông báo của Chủ
   Đầu Tư vào từng thời điểm." Trang này tính tạm để khách hình
   dung dòng tiền, không thay phiếu tính giá chính thức.

   Màu thanh tỷ lệ: dùng lại đúng dãy 5 màu đã chạy qua
   validate_palette.js cho nền ink #241B14 trong solina-thanh-toan.js,
   giữ nguyên thứ tự nên không cần validate lại.
   ============================================================ */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  if (!$("ctBar")) return;

  /* ---------- 1. Dữ liệu ---------- */

  // Hạng mục gắn với giai đoạn, không gắn với thứ hạng
  var BUCKETS = [
    { key: "pre",  label: "Trước khi ký hợp đồng mua bán", color: "#3987e5" },
    { key: "spa",  label: "Khi ký hợp đồng mua bán",       color: "#199e70" },
    { key: "prog", label: "Theo tiến độ / giải ngân",      color: "#c98500" },
    { key: "hand", label: "Khi có thông báo bàn giao",     color: "#d55181" },
    { key: "mf",   label: "Phí bảo trì",                   color: "#9085e9" }
  ];

  // [tên đợt, mô tả mốc, % giá bán, % VAT, nhóm, ghi chú, số đợt con]
  var PLANS = {
    std: {
      name: "Chuẩn",
      tag: "Chiết khấu 6%",
      ck: 0.06,
      note: "Trả rải đều: 14 đợt, đợt cuối khi có thông báo bàn giao.",
      rows: [
        ["1",     "Trong 7 ngày, để ký văn bản thỏa thuận", 10, 0,    "pre",  "Đã trừ tiền đặt chỗ"],
        ["2",     "Chậm nhất 20/03/2027",                    5, 0,    "pre",  ""],
        ["3",     "Chậm nhất 20/06/2027",                    5, 0,    "pre",  ""],
        ["4",     "31/10/2027, để ký hợp đồng mua bán",     10, 0.25, "spa",  "Kèm 25% VAT"],
        ["5–13",  "20/12/2027 → 20/04/2029",                45, 0.45, "prog", "5% giá + 5% VAT mỗi đợt, 2 tháng/đợt", 9],
        ["14",    "Khi có thông báo bàn giao dự kiến",       25, 0.30, "hand", "Đợt cuối"]
      ]
    },
    fast: {
      name: "Trả sớm",
      tag: "Chiết khấu 12%",
      ck: 0.12,
      note: "Dồn 70% vào một đợt trong tháng 11/2027, đổi lại chiết khấu gấp đôi.",
      rows: [
        ["1",  "Trong 7 ngày, để ký văn bản thỏa thuận", 10, 0,    "pre",  "Đã trừ tiền đặt chỗ"],
        ["2",  "Chậm nhất 20/03/2027",                    5, 0,    "pre",  ""],
        ["3",  "Chậm nhất 20/06/2027",                    5, 0,    "pre",  ""],
        ["4",  "31/10/2027, để ký hợp đồng mua bán",      10, 0.25, "spa",  "Kèm 25% VAT"],
        ["5",  "30/11/2027, trong vòng 30 ngày",          70, 0.70, "prog", "Một đợt lớn"],
        ["6",  "Khi có thông báo bàn giao dự kiến",         0, 0.05, "hand", "Chỉ còn phần VAT"]
      ]
    },
    loan: {
      name: "Vay 70%",
      tag: "Hỗ trợ lãi suất, không chiết khấu",
      ck: 0,
      note: "Ngân hàng giải ngân 70% và chủ đầu tư hỗ trợ lãi suất tới ngày thông báo bàn giao. Đổi lại không có chiết khấu phương thức.",
      rows: [
        ["1",  "Trong 7 ngày, để ký văn bản thỏa thuận", 10, 0,    "pre",  "Đã trừ tiền đặt chỗ"],
        ["2",  "Chậm nhất 20/03/2027",                    5, 0,    "pre",  ""],
        ["3",  "Chậm nhất 20/06/2027",                    5, 0,    "pre",  ""],
        ["4",  "31/10/2027, để ký hợp đồng mua bán",      10, 0.25, "spa",  "Kèm 25% VAT"],
        ["5",  "30/11/2027, giải ngân trong 30 ngày",     70, 0.70, "prog", "Ngân hàng giải ngân"],
        ["6",  "Khi có thông báo bàn giao dự kiến",         0, 0.05, "hand", "Chỉ còn phần VAT"]
      ]
    }
  };

  var BOOKING = 100e6;   // đặt chỗ 100 triệu
  // VAT 10% tính trên giá sau chiết khấu TRỪ giá trị quyền sử dụng đất.
  // Phần đất tuỳ từng căn nên trang này tính phẳng 10%: con số ra là TRẦN,
  // thực tế thấp hơn (căn mẫu trong phiếu lệch khoảng 22 triệu).
  var VAT = 0.10;        // thuế giá trị gia tăng, tính như mức trần
  var MF  = 0.02;        // kinh phí bảo trì, tính trên giá sau chiết khấu
  var CK_BL = 0.0035;    // chiết khấu nếu từ chối nhận bảo lãnh
  var method = "std";

  /* ---------- 2. Định dạng ---------- */
  var nf = function (n, d) { return n.toLocaleString("vi-VN", { maximumFractionDigits: d }); };
  var vnd = function (n) { return nf(Math.round(n), 0) + " đ"; };
  var short = function (n) {
    return n >= 1e9 ? nf(n / 1e9, 2) + " tỷ" : nf(n / 1e6, 0) + " triệu";
  };
  var pct = function (p) { return nf(p, 2) + "%"; };

  /* ---------- 3. Tính ---------- */
  // Phiếu tính giá áp ưu đãi TUẦN TỰ: trừ chiết khấu bảo lãnh trước,
  // rồi mới lấy chiết khấu phương thức trên phần còn lại. Cộng dồn hai
  // tỷ lệ sẽ ra sai số (đã đối chiếu với phiếu ngày 18/12/2026).
  function totalOf(key, gross, refuse) {
    var ckBl = refuse ? gross * CK_BL : 0;
    var ckPt = (gross - ckBl) * PLANS[key].ck;
    var ck = ckBl + ckPt;
    var net = Math.max(0, gross - ck);
    return { net: net, ck: ck, total: net * (1 + VAT + MF) };
  }

  function compute() {
    var gross = Math.max(0, parseFloat($("ctPrice").value) || 0) * 1e9;
    var refuse = $("ctBl").checked;
    var plan = PLANS[method];
    var t = totalOf(method, gross, refuse);
    var net = t.net;
    var vatAll = net * VAT;
    var mf = net * MF;

    var sums = { pre: 0, spa: 0, prog: 0, hand: 0, mf: mf };
    var rows = [], lines = [];

    plan.rows.forEach(function (r) {
      var amount = net * r[2] / 100 + vatAll * r[3];
      sums[r[4]] += amount;
      var each = r[6] ? short(amount / r[6]) : "";
      rows.push(
        '<tr' + (r[4] === "hand" ? ' class="hl"' : "") + ">" +
        "<td>" + r[0] + "</td><td>" + r[1] + '</td><td class="n">' + pct(r[2]) +
        '</td><td class="n">' + vnd(amount) + (each ? "<br><small>" + each + "/đợt</small>" : "") +
        "</td><td>" + (r[5] || "—") + "</td></tr>"
      );
      lines.push("Đợt " + r[0] + " · " + r[1] + " · " + pct(r[2]) + " giá bán · " + vnd(amount) +
        (each ? " (mỗi đợt " + each + ")" : "") + (r[5] ? " · " + r[5] : ""));
    });

    rows.push('<tr><td>—</td><td>Cùng đợt bàn giao</td><td class="n">2,00%</td><td class="n">' +
      vnd(mf) + "</td><td>Kinh phí bảo trì</td></tr>");
    lines.push("Kinh phí bảo trì · 2% giá sau chiết khấu · " + vnd(mf));

    return { gross: gross, ck: t.ck, net: net, total: t.total, plan: plan, sums: sums, rows: rows, lines: lines, refuse: refuse };
  }

  /* ---------- 4. Vẽ ---------- */
  function render() {
    var r = compute();

    $("ctNet").textContent = r.net ? short(r.net) : "—";
    $("ctTotal").textContent = r.total ? short(r.total) : "—";
    $("ctCk").textContent = r.ck ? short(r.ck) : "—";

    var bar = "", legend = "";
    BUCKETS.forEach(function (b) {
      var v = r.sums[b.key] || 0;
      if (!v || !r.total) return;
      var p = v / r.total * 100;
      bar += '<span style="width:' + p.toFixed(3) + "%;background:" + b.color +
        '" title="' + b.label + ": " + vnd(v) + '"></span>';
      legend += '<span><i style="background:' + b.color + '"></i>' + b.label +
        " <b>" + short(v) + "</b></span>";
    });
    $("ctBar").innerHTML = bar;
    $("ctLegend").innerHTML = legend;
    $("ctRows").innerHTML = r.rows.join("");
    $("ctNote2").textContent = r.plan.note;

    // So sánh ba phương thức trên cùng một căn
    var cmp = "";
    ["std", "fast", "loan"].forEach(function (k) {
      var t = totalOf(k, r.gross, r.refuse);
      var diff = t.total - totalOf("fast", r.gross, r.refuse).total;
      cmp += "<tr" + (k === method ? ' class="hl"' : "") + "><td>" + PLANS[k].name +
        '</td><td class="n">' + nf(PLANS[k].ck * 100, 0) + '%</td><td class="n">' +
        (t.total ? vnd(t.total) : "—") + '</td><td class="n">' +
        (diff > 0 ? "+" + short(diff) : "—") + "</td></tr>";
    });
    $("ctCmp").innerHTML = cmp;

    window.__ctLines = r.lines;
    window.__ctHead = "Masteri CT2 · phương thức " + r.plan.name + " · giá bán thuần " +
      short(r.gross) + " · tổng phải trả (gồm VAT và phí bảo trì) " + short(r.total);
  }

  /* ---------- 5. Sự kiện ---------- */
  $("ctForm").addEventListener("input", render);
  $("ctForm").addEventListener("change", render);

  Array.prototype.forEach.call($("ctMethod").querySelectorAll("button"), function (b) {
    b.addEventListener("click", function () {
      method = b.getAttribute("data-method");
      Array.prototype.forEach.call($("ctMethod").querySelectorAll("button"), function (x) {
        x.setAttribute("aria-pressed", String(x === b));
      });
      render();
    });
  });

  $("ctCopy").addEventListener("click", function () {
    var text = (window.__ctHead || "") + "\n\n" + (window.__ctLines || []).join("\n") +
      "\n\nTạm tính theo phiếu tính giá chủ đầu tư ngày 18/12/2026. Tiến độ thực tế theo thông báo của chủ đầu tư. Nguồn: paceland.vn/masteri-ct2.html";
    var done = function () {
      $("ctCopied").textContent = "Đã sao chép";
      setTimeout(function () { $("ctCopied").textContent = ""; }, 2400);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, done);
    } else { done(); }
  });

  render();
})();
