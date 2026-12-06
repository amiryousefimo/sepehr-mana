/* راه‌اندازی داشبورد رصد ۳: بارگذاری بسته، ناوبری فصل‌ها، فیلترها،
   حالت راهنما و مودال سه‌سطحی. */
(function () {
  "use strict";
  const A = window.RasadApp, F = A.F, S = A.S;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  /* ---------- حالت راهنما ---------- */
  const KEY = "rasad-guide-mode";
  function setGuide(on, quiet) {
    document.body.classList.toggle("help-on", !!on);
    const b = $("#helpToggle");
    if (b) { b.classList.toggle("on", !!on); b.setAttribute("aria-pressed", !!on ? "true" : "false"); }
    try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (e) {}
    if (!quiet) toast(on ? "حالت راهنما روشن شد؛ کنار هر عنوان یک دایرهٔ «؟» دیده می‌شود." : "حالت راهنما خاموش شد.");
  }
  function guideOn() {
    let v = "off";
    try { v = localStorage.getItem(KEY) || "off"; } catch (e) {}
    return v === "on";
  }

  /* ---------- اعلان کوتاه ---------- */
  let toastT;
  function toast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove("on"), 2600);
  }

  /* ---------- ناوبری فصل‌ها ---------- */
  function renderChapters() {
    const nav = $("#chapters");
    nav.innerHTML = A.chapterMeta.map((c) =>
      `<button class="ch ${c.id === S.chapter ? "on" : ""}" data-act="chapter" data-key="${c.id}" type="button" aria-current="${c.id === S.chapter ? "page" : "false"}"><b>${c.num}</b>${F.esc(c.title)}</button>`
    ).join("");
  }

  /* ---------- فیلترها ---------- */
  function opt(v, t, on) { return `<option value="${F.esc(v)}"${on ? " selected" : ""}>${F.esc(t)}</option>`; }

  function fillFilters() {
    const d = A.data;
    const periods = [];
    d.PFlag.forEach((f, i) => { if (f === 1) periods.push(i); });
    const from = $("#fFrom"), to = $("#fTo");
    from.innerHTML = periods.map((i) => opt(i, d.pLabel[i], i === S.from)).join("");
    to.innerHTML = periods.map((i) => opt(i, d.pLabel[i], i === S.to)).join("");
    const prov = $("#fProv");
    prov.innerHTML = opt("all", "همهٔ استان‌ها", S.prov === "all") +
      [...new Set(d.meta.regions.map((r) => r[1]))].filter((c) => c !== "00").map((c) => {
        const p = d.provByCode[c];
        return p ? opt(c, p.name, S.prov === c) : "";
      }).join("");
    $("#provCount").textContent = "(" + F.n(new Set(d.meta.regions.map((r) => r[1])).size - 1) + ")";
    const plan = $("#fPlan");
    plan.innerHTML = opt("all", "همهٔ طرح‌ها", S.plan === "all") + d.meta.plans.filter((p) => p[0] !== 0).map((p) => opt(p[0], p[1], S.plan === p[0])).join("");
    $("#fBasis").value = S.basis;
  }

  function readFilters() {
    S.from = Math.min(+$("#fFrom").value, +$("#fTo").value);
    S.to = Math.max(+$("#fFrom").value, +$("#fTo").value);
    S.prov = $("#fProv").value;
    S.plan = $("#fPlan").value;
    S.basis = $("#fBasis").value;
    S.selProv = null;
  }

  /* ---------- نوار کناری ---------- */
  function renderRail() {
    const d = A.data, s = A.sum(), k = A.kpiSet(s);
    $("#scopeBox").innerHTML = [
      ["دوره", `${F.dateFa(d.pLabel[S.from].replace("/", ""))} → ${F.dateFa(d.pLabel[S.to].replace("/", ""))}`],
      ["تعداد ماه", F.n(S.to - S.from + 1)],
      ["استان", S.prov === "all" ? "همه" : (S.prov.indexOf("map:") === 0 ? S.prov.slice(4) : ((d.provByCode[S.prov] || {}).name || "—"))],
      ["طرح", S.plan === "all" ? "همه" : ((d.planById[S.plan] || {}).name || "—")],
      ["مبنا", S.basis === "cash" ? "نقدی" : "تعهدی"],
      ["منابع", F.b(k.res)],
      ["مصارف", F.b(k.use)],
      ["مانده", F.b(k.bal)]
    ].map((r) => `<div class="kv"><span>${r[0]}</span><b>${F.esc(r[1])}</b></div>`).join("");

    const qn = d.q.reduce((a, r) => a + r[4], 0);
    $("#sourceBox").innerHTML =
      `<div class="kv"><span>پایگاه</span><b>SS_GOV_DW_1</b></div>
       <div class="kv"><span>نسخهٔ بسته</span><b>${F.esc((d.meta.generated || "").slice(0, 10) || "—")}</b></div>
       <div class="kv"><span>ردیف مکعب</span><b>${F.n(d.C.length)}</b></div>
       <div class="kv"><span>شاخص</span><b>${F.n(d.M.length)}</b></div>
       <div class="kv"><span>ایراد کیفیت</span><b>${F.n(qn)}</b></div>
       <div class="rule">${(d.meta.sources || []).map((s2) => `<span class="chip" style="margin:2px 0">${F.esc(s2[1])}</span>`).join(" ")}</div>`;
  }

  /* ---------- مودال راهنما ---------- */
  const HB = { tab: "p", slug: null };
  function openHelp(slug) {
    const H = window.RASAD_HELP || {};
    const e = H[slug];
    const box = $("#helpBody");
    if (!e) {
      $("#helpTitle").textContent = "راهنما";
      $("#helpSub").textContent = "";
      box.innerHTML = `<p>برای این بخش هنوز توضیحی نوشته نشده است. از دفترچهٔ راهنما استفاده کنید.</p>`;
      $("#helpModal").classList.add("on");
      return;
    }
    HB.slug = slug; HB.tab = "p";
    $("#helpTitle").textContent = e.t;
    $("#helpSub").textContent = e.sub || "";
    $("#helpMore").href = "guide.html#h-" + slug;
    renderHelp();
    $("#helpModal").classList.add("on");
    $$("#helpTabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === "p"));
    box.scrollTop = 0;
  }
  function para(t) { return String(t || "").split(/\n+/).filter(Boolean).map((p) => `<p>${p}</p>`).join(""); }
  function renderHelp() {
    const e = (window.RASAD_HELP || {})[HB.slug];
    if (!e) return;
    const box = $("#helpBody");
    const eng = e.eng || {};
    const plain = `<div class="tp" data-t="p">
        <h4>به زبان ساده</h4>${para(e.plain)}
        ${e.example ? `<div class="ex"><b>یک مثال:</b> ${e.example}</div>` : ""}
        ${e.decision ? `<div class="dec"><b>این را چه کار کنم؟</b> ${e.decision}</div>` : ""}
      </div>`;
    const fin = `<div class="tp" data-t="f">
        <h4>برای مدیر مالی</h4>${para(e.finance)}
        ${e.finNotes ? `<ul>${e.finNotes.map((x) => `<li>${x}</li>`).join("")}</ul>` : ""}
      </div>`;
    const engHtml = `<div class="tp" data-t="e">
        <h4>برای مهندس نرم‌افزار</h4>${para(e.engText)}
        ${eng.src ? `<div class="path"><em>منبع:</em> ${F.esc(eng.src)}${eng.steps ? "\n" + eng.steps.map((s) => "→ " + F.esc(s)).join("\n") : ""}</div>` : ""}
        ${eng.sql ? `<div class="path">${F.esc(eng.sql)}</div>` : ""}
        ${eng.note ? `<p class="mut" style="font-size:11px;color:#5b737a">${eng.note}</p>` : ""}
      </div>`;
    box.innerHTML = plain + fin + engHtml;
    box.querySelectorAll(".tp").forEach((d) => { d.style.display = d.dataset.t === HB.tab ? "block" : "none"; });
  }

  /* ---------- CSV ---------- */
  function exportCsv() {
    const t = $("#view table");
    if (!t) { toast("در این فصل جدولی برای خروجی نیست."); return; }
    const rows = [...t.querySelectorAll("tr")].map((tr) => [...tr.children].map((c) => '"' + c.innerText.replace(/"/g, '""').trim() + '"').join(","));
    const csv = "\ufeff" + rows.join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "rasad3-" + S.chapter + ".csv";
    a.click();
    toast("جدول همین صفحه به CSV ذخیره شد.");
  }

  /* ---------- ترسیم ---------- */
  function render(keepScroll) {
    const y = keepScroll ? window.scrollY : 0;
    renderChapters();
    const page = A.pages[S.chapter] || A.pages.g00;
    $("#view").innerHTML = page();
    renderRail();
    wireSliders();
    if (!keepScroll) window.scrollTo({ top: 0, behavior: "smooth" });
    else window.scrollTo({ top: y });
    if (history.replaceState) history.replaceState(null, "", "#" + S.chapter);
  }

  let sliderT;
  function wireSliders() {
    const p = $("#sP"), b = $("#sB");
    if (p) p.addEventListener("input", () => {
      $("#vP").textContent = F.pct(+p.value);
      clearTimeout(sliderT);
      sliderT = setTimeout(() => { S.extra.shockP = +p.value; render(true); }, 220);
    });
    if (b) b.addEventListener("input", () => {
      $("#vB").textContent = F.pct(+b.value);
      clearTimeout(sliderT);
      sliderT = setTimeout(() => { S.extra.shockB = +b.value; render(true); }, 220);
    });
  }

  /* ---------- رویدادها ---------- */
  function wire() {
    document.addEventListener("click", (e) => {
      const help = e.target.closest("[data-help]");
      if (help) {
        if (!document.body.classList.contains("help-on")) return;
        e.preventDefault();
        openHelp(help.getAttribute("data-help"));
        return;
      }
      const map = e.target.closest("[data-map]");
      if (map) {
        const name = map.getAttribute("data-map");
        S.prov = S.prov === "map:" + name ? "all" : "map:" + name;
        $("#fProv").value = S.prov.indexOf("map:") === 0 ? "all" : S.prov;
        if (S.prov.indexOf("map:") === 0) toast("فیلتر روی " + name + " اعمال شد. برای برداشتن، دوباره روی نقشه بزنید.");
        render(true);
        return;
      }
      const act = e.target.closest("[data-act]");
      if (!act) return;
      const k = act.getAttribute("data-key");
      const a = act.getAttribute("data-act");
      if (a === "chapter") { S.chapter = k; render(); }
      else if (a === "prov") {
        S.prov = k; S.selProv = (A.data.provByCode[k] || {}).name || k;
        $("#fProv").value = k;
        toast("استان " + S.selProv + " فیلتر شد.");
        render();
      } else if (a === "plan") {
        S.plan = k; $("#fPlan").value = k; toast("طرح فیلتر شد."); render();
      } else if (a === "geo") {
        S.extra.geoMetric = k; render(true);
      }
    });

    $("#helpToggle").addEventListener("click", () => setGuide(!document.body.classList.contains("help-on")));
    $("#helpClose").addEventListener("click", () => $("#helpModal").classList.remove("on"));
    $("#helpModal").addEventListener("click", (e) => { if (e.target.id === "helpModal") $("#helpModal").classList.remove("on"); });
    $$("#helpTabs button").forEach((b) => b.addEventListener("click", () => {
      HB.tab = b.dataset.tab;
      $$("#helpTabs button").forEach((x) => x.classList.toggle("on", x === b));
      renderHelp();
    }));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") $("#helpModal").classList.remove("on"); });

    ["fFrom", "fTo", "fProv", "fPlan", "fBasis"].forEach((id) => $("#" + id).addEventListener("change", () => { readFilters(); render(true); }));
    $("#fReset").addEventListener("click", () => {
      const d = A.data;
      S.from = d.actualRange[0]; S.to = d.actualRange[1]; S.prov = "all"; S.plan = "all"; S.basis = "book"; S.extra = {};
      fillFilters(); render();
      toast("فیلترها به نمای کل برگشت.");
    });
    $("#btnCsv").addEventListener("click", exportCsv);
    $("#btnPrint").addEventListener("click", () => window.print());
  }

  /* ---------- شروع ---------- */
  function boot() {
    setGuide(guideOn(), true);
    wire();
    const bar = $("#bootBar");
    A.load().then(() => {
      if (bar) bar.style.width = "100%";
      const h = (location.hash || "").replace("#", "");
      if (h && A.pages[h]) S.chapter = h;
      fillFilters();
      render();
      setTimeout(() => { const b = $("#boot"); if (b) b.hidden = true; }, 380);
    }).catch((err) => {
      const box = $("#bootErr");
      if (box) { box.hidden = false; box.textContent = "بستهٔ داده بارگذاری نشد: " + err.message + " — صفحه را دوباره باز کنید."; }
      const steps = $$("#bootSteps span");
      if (steps[0]) steps[0].classList.remove("on");
    });
  }

  A.render = render;
  A.setGuide = setGuide;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
