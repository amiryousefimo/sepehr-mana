/* دفترچهٔ راهنمای رصد: فهرست، جست‌وجو، سه بخش برای هر موضوع و پیوند به داشبورد. */
(function () {
  "use strict";
  const H = window.RASAD_HELP || {};
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const GROUPS = [
    { title: "فصل‌های داشبورد", items: ["g00","g01","g02","g03","g04","g05","g06","g07","g08","g09","g10","g11","g12","g13"] },
    { title: "بخش‌ها، کارت‌ها و نمودارها", items: ["kpi-overview","trend-main","uses-mix","waterfall-balance","alerts","chapters-index","filters","scope","sources","cash-cover","plan-mix","map-balance","funnel-premium","treat-mix","pension-pop","gov-funnel","budget-bridge","company-return","scenario-sim","quality-mix","st-mix","chapter-data"] }
  ];

  function paras(t) {
    return String(t || "").split(/\n+/).filter((x) => x.trim()).map((p) => `<p>${p}</p>`).join("");
  }

  function entry(slug) {
    const e = H[slug];
    if (!e) return "";
    const eng = e.eng || {};
    return `<section class="card" id="h-${esc(slug)}" data-slug="${esc(slug)}">
      <h2>${esc(e.t)}</h2>
      ${e.sub ? `<div class="sub">${esc(e.sub)}</div>` : ""}
      <div class="tier p" data-tier="p"><h4>به زبان ساده</h4>${paras(e.plain)}
        ${e.example ? `<div class="ex"><b>یک مثال:</b> ${esc(e.example)}</div>` : ""}
        ${e.decision ? `<div class="dec"><b>با این عدد چه کار کنم؟</b> ${esc(e.decision)}</div>` : ""}</div>
      <div class="tier f" data-tier="f"><h4>برای مدیر مالی</h4>${paras(e.finance)}
        ${e.finNotes ? `<ul>${e.finNotes.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}</div>
      <div class="tier e" data-tier="e"><h4>برای مهندس نرم‌افزار</h4>${paras(e.engText)}
        ${eng.src ? `<div class="path"><em>منبع:</em> ${esc(eng.src)}${eng.steps ? "\n" + eng.steps.map((s, i) => (i + 1) + ". " + esc(s)).join("\n") : ""}</div>` : ""}
        ${eng.sql ? `<div class="path">${esc(eng.sql)}</div>` : ""}
        ${eng.note ? `<div class="note">${esc(eng.note)}</div>` : ""}</div>
    </section>`;
  }

  function render() {
    $("#sections").innerHTML = GROUPS.map((g, gi) => {
      const body = g.items.map((s) => entry(s)).join("");
      return `<section class="card grphead" id="grp-${gi}"><h2>${esc(g.title)}</h2><div class="sub">${g.items.length} موضوع · هر موضوع سه خوانش دارد</div></section>` + body;
    }).join("");
  }

  function toc() {
    $("#toc").innerHTML = `<h3>فهرست راهنما</h3>` + GROUPS.map((g) =>
      `<div class="grp"><h3>${esc(g.title)}</h3>${g.items.map((s) => H[s] ? `<a href="#h-${esc(s)}">${esc(H[s].t)}</a>` : "").join("")}</div>`
    ).join("") + `<div class="grp"><h3>پیوست</h3><a href="#erd">نمودار ERD انبار داده</a><a href="/dashboard_3/report/index.html">بازگشت به داشبورد</a></div>`;
  }

  function wire() {
    const q = $("#q");
    q.addEventListener("input", () => {
      const term = q.value.trim().toLowerCase();
      [...document.querySelectorAll("#sections .card[data-slug]")].forEach((c) => {
        const hit = !term || c.innerText.toLowerCase().includes(term);
        c.style.display = hit ? "" : "none";
      });
      GROUPS.forEach((g, gi) => {
        const any = g.items.some((s) => {
          const el = document.getElementById("h-" + s);
          return el && el.style.display !== "none";
        });
        const head = document.getElementById("grp-" + gi);
        if (head) head.style.display = any ? "" : "none";
      });
    });
    let open = true;
    $("#expand").addEventListener("click", () => {
      open = !open;
      const showAll = open;
      [...document.querySelectorAll(".tier")].forEach((t) => { t.hidden = !showAll; });
      $("#expand").textContent = showAll ? "باز کردن همهٔ سه بخش" : "نمایش همهٔ سه بخش";
    });
  }

  render(); toc(); wire();
  if (location.hash) { const el = document.querySelector(location.hash); if (el) el.scrollIntoView(); }
})();

