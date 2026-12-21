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
   ============================================================ */

const SITE_URL = "https://paceland.vn";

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
      image: SITE_URL + d.image,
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
      ["Construction status", "Complete. Launched to market 16 March 2026 with the building finished"],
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
    title: "Eaton Park by Gamuda Land: Handover Has Started | PaceLand",
    description:
      "Eaton Park is a 3.76 hectare, six-tower project of 1,980 apartments on Mai Chi Tho by Gamuda Land of Malaysia. All six towers topped out in August 2026 and handover began in Q2 2026.",
    keywords:
      "Eaton Park Ho Chi Minh City, Gamuda Land Vietnam, Mai Chi Tho apartment, apartment for foreigners Thu Duc, ready to move in apartment HCMC",
    h1: "Built by a developer you can look up, and nearly delivered",
    sub: "Gamuda Land is listed in Kuala Lumpur and has been building in Vietnam since 2007. All six towers at Eaton Park topped out on 12 August 2026, and handover started in the second quarter of that year.",
    chips: [
      { n: "6", t: "towers, all topped out" },
      { n: "1,980", t: "apartments" },
      { n: "Q2 2026", t: "handover began" }
    ],
    quyetDinh: {
      tieuDe: "A short runway, and a landlord's address",
      doan: [
        "The question that decides most off-plan purchases is not the finish or the view. It is how long your money sits with a developer before you hold anything. At Eaton Park that window is short by the standards of this market: all six towers reached their top floor on 12 August 2026, and handover began in the second quarter of 2026. A buyer arriving now is joining near the end of the schedule rather than the start of it.",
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
      ["Handover", "From Q2 2026"],
      ["Foreign ceiling", "30% of each tower, counted tower by tower"]
    ],
    luuY: [
      "<b>Ask which tower, not just which project.</b> With six buildings the quota differs between them, and so does the handover position. The answer that matters is for the tower you are buying in.",
      "<b>Prices quoted are from phase 3, July 2026.</b> Later phases are priced separately. Ask for the sheet that applies to the unit you want and the date on it.",
      "<b>If you are buying to let, ask what is already let in the delivered towers.</b> Handover began in 2026, so there is real rental evidence in this building rather than a projection."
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
    title: "The Privé: Large, Well Priced, and Missing a Handover Date | PaceLand",
    description:
      "The Privé is a 6.7 hectare, twelve-tower project of 3,175 apartments at Nam Rach Chiec by Bluemarq Group. Construction is advanced, but the handover date has not been published.",
    keywords:
      "The Prive Ho Chi Minh City, Nam Rach Chiec apartment, Bluemarq Group, Dat Xanh, luxury apartment Thu Duc foreigner",
    h1: "The open question here is the handover date",
    sub: "Twelve towers, 3,175 apartments, twenty-five per cent building density and a reference price of about VND 133 million per m&sup2;. Construction is well advanced. What the developer has not published is when it hands over.",
    chips: [
      { n: "12", t: "towers" },
      { n: "3,175", t: "apartments" },
      { n: "25%", t: "building density" }
    ],
    quyetDinh: {
      tieuDe: "Everything is published except the one date that costs you money",
      doan: [
        "The Prive is generous with detail. Six point seven hectares at Nam Rach Chiec, twelve towers of thirty-three to thirty-five floors, 3,175 apartments from one to three bedrooms plus duplexes and penthouses, building density of twenty-five per cent, three sides along the Giong Ong To river. The reference price of about VND 133 million per m&sup2; (before VAT, measured to the centre of the wall, July 2026) is low for a luxury product in the Eastern districts. Construction is real and verifiable: by August 2026 tower 8 had reached floor 27 and towers 5 to 7 had completed floor 20.",
        "The handover date is listed as being updated. That is the developer's own wording, and we are not going to improve on it by guessing.",
        "For a Vietnamese buyer putting down a deposit near home, an open handover date is an irritation. For a foreign buyer it is the central term of the deal. Your instalments are tied to a construction calendar; your fifty-year ownership term starts from the issue of the certificate, not from the day you pay; and if you are buying to let, every month of delay is a month of rent that does not exist. A schedule without an end date is a schedule you cannot price.",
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
      ["Construction (August 2026)", "Tower 8 at floor 27; towers 5 to 7 had completed floor 20"],
      ["Handover", "<b>Not published.</b> The developer lists it as being updated"],
      ["Foreign ceiling", "30% of each tower, counted tower by tower"]
    ],
    luuY: [
      "<b>Get the handover date into the contract.</b> It is the term that is missing from the public material, and it is the one that governs your instalments, your rent and the start of your fifty-year clock.",
      "<b>Check how the price is measured.</b> About VND 133 million per m&sup2; is quoted to the centre of the wall and before VAT. Measured differently, or after tax and the maintenance fee, the number per usable square metre is higher.",
      "<b>Use the construction progress.</b> Floor counts as of August 2026 are published per tower. A tower further along is a shorter wait and a shorter payment exposure."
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

export function duAnPages(ctx) {
  return DU_AN.map((d) => khungDuAn(d, ctx));
}

/* Cặp trang Việt ↔ Anh của nhóm dự án, build-en.mjs gộp vào CAP_NGON_NGU. */
export const CAP_DU_AN = DU_AN.map((d) => ({ vi: d.viPath, en: "/en/" + d.slug }));
