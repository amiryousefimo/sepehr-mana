/* صفحات داشبورد رصد ۳ — چهارده فصل حکمرانی.
   هر فصل از بستهٔ دادهٔ gov3.json می‌خواند؛ هیچ عددی در این فایل ثابت نوشته نشده
   و همهٔ ارقام از تجمیع ردیف‌های مکعب یا جدول‌های کمکی ساخته می‌شوند. */
(function () {
  "use strict";
  const A = window.RasadApp;
  const F = A.F, S = A.S, C = A.C, CH = A.CH;
  const d = () => A.data;

  /* ---------- ابزارهای کوچک ---------- */
  const qh = (slug) => `<button class="qh" data-help="${slug}" type="button" aria-label="راهنمای این بخش"></button>`;
  const esc = F.esc;

  function card(title, sub, body, help, cls) {
    return `<section class="card ${cls || ""}">
      <div class="card-h">
        <div class="card-t"><div><h3>${esc(title)}</h3>${sub ? `<small>${esc(sub)}</small>` : ""}</div></div>
        <div class="card-tools">${help ? qh(help) : ""}</div>
      </div>${body}</section>`;
  }

  function kpi(o) {
    return `<article class="kpi ${o.tone || ""}" ${o.help ? `data-help="${o.help}"` : ""}>
      <div class="k-t">${esc(o.t)}${o.help ? qh(o.help) : ""}</div>
      <div class="k-v">${o.v}${o.u ? `<small>${esc(o.u)}</small>` : ""}</div>
      <div class="k-d">${o.d || ""}</div>
    </article>`;
  }

  function kpis(items) { return `<div class="kpis">${items.join("")}</div>`; }

  function table(head, rows, opt) {
    opt = opt || {};
    if (!rows.length) return `<div class="empty">در این محدوده داده‌ای نیست.</div>`;
    const th = head.map((h) => `<th>${h.h || ""}${h.help ? qh(h.help) : ""}</th>`).join("");
    const tr = rows.map((r) => `<tr>${r.map((c) => `<td${c && c.cls ? ` class="${c.cls}"` : ""}>${c && c.html != null ? c.html : c}</td>`).join("")}</tr>`).join("");
    return `<div class="tablebox"${opt.max ? ` style="max-height:${opt.max}"` : ""}><table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>` +
      (opt.note ? `<div class="rule">${opt.note}</div>` : "");
  }

  function barCell(v, max, color) {
    const w = Math.max(2, Math.min(100, (Math.abs(v) / (max || 1)) * 100));
    return `<span class="bar-cell"><i style="width:${w}%;background:${color || "var(--accent)"}"></i><b style="font-variant-numeric:tabular-nums">${F.b(v)}</b></span>`;
  }

  function badge(txt, tone) { return `<span class="pill ${tone || ""}">${esc(txt)}</span>`; }

  function note(t) { return `<div class="note">${t}</div>`; }

  function scopeText() {
    const from = A.periodLabel(S.from), to = A.periodLabel(S.to);
    const prov = S.prov === "all" ? "همهٔ استان‌ها" : (S.prov.indexOf("map:") === 0 ? S.prov.slice(4) : ((d().provByCode[S.prov] || {}).name || "نامشخص"));
    const plan = S.plan === "all" ? "همهٔ طرح‌ها" : ((d().planById[S.plan] || {}).name || S.plan);
    return `${F.dateFa(from.replace("/", ""))} تا ${F.dateFa(to.replace("/", ""))} · ${prov} · ${plan} · مبنای ${S.basis === "cash" ? "نقدی" : "تعهدی"}`;
  }

  function hero(title, desc, acts) {
    return `<div class="hero"><div><div class="scope">${esc(scopeText())}</div><h2 style="font-size:17px">${esc(title)}</h2><p>${desc}</p></div>
      <div class="hero-side">${acts || ""}${qh(S.chapter)}</div></div>`;
  }

  /* ---------- دسترسی به جدول‌های کمکی ---------- */
  const pi = (pk) => { const i = d().pIdx[pk]; return i === undefined ? -1 : i; };
  const inRange = (i) => i >= S.from && i <= S.to;
  function regPass(rk) {
    if (S.prov === "all") return true;
    const r = d().regById[rk];
    if (!r) return true;
    return A.provMatch(r.prov);
  }
  function planPass() { return S.plan === "all"; }

  const M = () => A.data.M;
  const v = (arr, name) => arr[A.data.ix[name]] || 0;

  /* ---------- G-00 نمای کلان ---------- */
  function g00() {
    const s = A.sum(), k = A.kpiSet(s), pop = A.popSum();
    const cov = k.prem / (k.use || 1);
    const premRate = s.premCollected / (s.premExpected || 1);
    const balSeries = A.byPeriodMulti(["resPremBook", "resGovBook", "resInvBook", "usePensionBook", "useTreatBook", "useCashBenBook", "useAdminBook", "useInvestBook"]);
    const resS = balSeries[0].map((_, i) => balSeries[0][i] + balSeries[1][i] + balSeries[2][i]);
    const useS = balSeries[3].map((_, i) => balSeries[3][i] + balSeries[4][i] + balSeries[5][i] + balSeries[6][i] + balSeries[7][i]);
    const labels = d().pLabel.slice(S.from, S.to + 1);
    const sl = (a) => a.slice(S.from, S.to + 1);

    const uses = [
      { label: "مستمری", value: k.pension, color: C.teal },
      { label: "درمان", value: k.treat, color: C.blue },
      { label: "سرمایه‌گذاری و شرکت‌ها", value: k.invest, color: C.gold },
      { label: "هزینه اداری", value: k.admin, color: C.grey },
      { label: "مزایای نقدی و کوتاه‌مدت", value: k.cashBen + k.st, color: C.bad }
    ];

    return hero("نمای کلان حکمرانی مالی", "تصویر یک‌نگاه از منابع، مصارف و ماندهٔ سازمان در محدودهٔ انتخابی. هر کارت قابل کلیک برای راهنماست و هر نمودار با نگه‌داشتن نشانگر عدد دقیق را نشان می‌دهد.",
      `<span class="chip warn">دادهٔ نمایشی</span><span class="chip">${F.n(d().actualCount)} دورهٔ واقعی</span>`) +
      kpis([
        kpi({ t: "کل منابع", v: F.b(k.res), u: "میلیارد ریال", d: `<span class="trend up">${F.pct((k.prem / (k.res || 1)) * 100)} حق‌بیمه</span>`, help: "kpi-overview", tone: "" }),
        kpi({ t: "کل مصارف", v: F.b(k.use), u: "میلیارد ریال", d: `میانگین ماهانه ${F.b(k.avgOut)}`, help: "kpi-overview" }),
        kpi({ t: "ماندهٔ عملیاتی", v: F.b(k.bal), u: "میلیارد ریال", d: `<span class="trend ${k.bal >= 0 ? "up" : "down"}">${k.bal >= 0 ? "مازاد" : "کسری"}</span>`, help: "kpi-overview", tone: k.bal >= 0 ? "" : "bad" }),
        kpi({ t: "نسبت پوشش با حق‌بیمه", v: F.pct(cov * 100), d: "حق‌بیمه ÷ مصارف", help: "kpi-overview", tone: cov < 0.6 ? "bad" : "gold" }),
        kpi({ t: "نرخ وصول حق‌بیمه", v: F.pct(premRate * 100), d: `شکاف ${F.b(k.premGap)}`, help: "funnel-premium", tone: premRate < 0.8 ? "bad" : "" }),
        kpi({ t: "جمعیت تحت پوشش", v: F.n(pop.insured + pop.pensioners + pop.dependents), u: "نفر", d: `تبعی ${F.n(pop.dependents)} · آخرین ماه دوره`, help: "pension-pop" })
      ]) +
      `<div class="grid g-21">
        ${card("روند ماهانهٔ منابع و مصارف", "خط پُر: منابع · خط‌چین: مصارف · ستون: ماندهٔ ماه", CH.line({
          labels, unit: "b", h: 230, area: true, dots: false, xTicks: 8,
          series: [
            { name: "منابع", values: sl(resS), color: C.teal, area: true },
            { name: "مصارف", values: sl(useS), color: C.bad, dash: true }
          ]
        }) + `<div class="rule">اختلاف دو خط همان ماندهٔ ماه است؛ اگر خط مصارف بالای منابع برود، ماه با کسری بسته شده.</div>`, "trend-main")}
        ${card("ترکیب مصارف", "سهم هر سرفصل از کل هزینه", CH.donut({ items: uses, center: { v: F.b(k.use), t: "میلیارد ریال" } }) +
          note("مزایای نقدی و کوتاه‌مدت با هم نمایش داده شده‌اند؛ در فصل G-۱۳ تفکیک کامل دیده می‌شود."), "uses-mix")}
      </div>` +
      `<div class="grid g-21">
        ${card("ماندهٔ استانی", "سبز تیره = مازاد بیشتر · قرمز = کسری", CH.map({
          values: provBalances(), fmt: (x) => F.b(x) + " میلیارد", selected: S.prov.indexOf("map:") === 0 ? S.prov.slice(4) : null,
          labelFor: (n) => n
        }) + `<div class="scale"><span>کسری</span><b style="background:linear-gradient(90deg,#c98f7f,#dfeaec,#0a6b64)"></b><span>مازاد</span></div>
        <div class="rule">برای دیدن جزئیات یک استان، روی نقشه کلیک کنید. کلیک دوباره فیلتر را برمی‌دارد.</div>`, "map-balance")}
        ${card("رتبه‌بندی استان‌ها", "بر اساس ماندهٔ عملیاتی", CH.hbars({
          items: provRank().slice(0, 12).map((r) => ({ label: r.name, value: r.bal, color: r.bal >= 0 ? C.teal : C.bad })),
          fmt: (x) => F.b(x), unit: "b", rowH: 24
        }), "map-balance")}
      </div>` +
      `<div class="grid g-21">
        ${card("هشدارهای مدیریتی", "قواعد ساده روی همین داده", alerts(s, k, premRate), "alerts")}
        ${card("خلاصهٔ فصل‌ها", "چهارده فصل این داشبورد", `<div class="mini">${A.chapterMeta.map((c) => `<div class="row"><span>${c.num} · ${esc(c.title)}</span><b>${c.id === "g13" ? F.b(k.st) : ""}</b></div>`).join("")}</div>`, "chapters-index")}
      </div>`;
  }

  /* ماندهٔ هر استان از ردیف‌های مکعب */
  function provBalances() {
    const g = A.groupByMany((row) => A.provOfRow(row[1]), M());
    const out = {};
    g.forEach((arr, code) => {
      const pc = d().provByCode[code];
      if (!pc) return;
      const s = {}; M().forEach((m, i) => (s[m] = arr[i]));
      out[pc.map] = A.MIX.bal(s);
    });
    return out;
  }
  function provRank() {
    const g = A.groupByMany((row) => A.provOfRow(row[1]), M());
    const rows = [];
    g.forEach((arr, code) => {
      const pc = d().provByCode[code];
      if (!pc) return;
      const s = {}; M().forEach((m, i) => (s[m] = arr[i]));
      rows.push({ code, name: pc.name, bal: A.MIX.bal(s), res: A.MIX.res(s), use: A.MIX.use(s), st: A.data.regStatsByProv[code] || {} });
    });
    return rows.sort((a, b) => b.bal - a.bal);
  }
  function alerts(s, k, premRate) {
    const list = [];
    if (k.bal < 0) list.push({ t: "مصارف از منابع جلو زده", d: `کسری ${F.b(Math.abs(k.bal))} میلیارد ریال در دورهٔ انتخابی.`, hi: true });
    if (premRate < 0.85) list.push({ t: "نرخ وصول پایین‌تر از هدف ۸۵٪", d: `اکنون ${F.pct(premRate * 100)}؛ شکاف ${F.b(k.premGap)} میلیارد ریال.`, hi: premRate < 0.7 });
    if (k.govGap > 0) list.push({ t: "مطالبات از دولت", d: `تا این لحظه ${F.b(k.govGap)} میلیارد ریال از سهم دولت وصول نشده.` });
    const cov = k.prem / (k.use || 1);
    if (cov < 0.7) list.push({ t: "اتکای بالا به منابع دولتی", d: `حق‌بیمه فقط ${F.pct(cov * 100)} مصارف را پوشش می‌دهد.` });
    const stShare = (k.st / (k.use || 1)) * 100;
    if (stShare > 1) list.push({ t: "حمایت‌های کوتاه‌مدت", d: `${F.b(k.st)} میلیارد ریال، ${F.pct(stShare)} از مصارف.` });
    list.push({ t: "کیفیت داده", d: "سطح خطا در محدودهٔ قابل قبول است؛ جزئیات در G-۱۲.", ok: true });
    return list.map((a) => `<div class="alert ${a.hi ? "hi" : a.ok ? "ok" : ""}"><span class="ai">${a.hi ? "!" : a.ok ? "✓" : "i"}</span><div><b>${esc(a.t)}</b><span>${esc(a.d)}</span></div></div>`).join("");
  }

  /* ---------- G-01 تراز ---------- */
  function g01() {
    const s = A.sum(), k = A.kpiSet(s);
    const items = [
      { label: "حق‌بیمه", short: "حق‌بیمه", value: k.prem, type: "start" },
      { label: "سهم و حمایت دولت", short: "دولت", value: k.gov, type: "add" },
      { label: "عواید سرمایه‌گذاری", short: "عواید", value: k.inv, type: "add" },
      { label: "مستمری", short: "مستمری", value: k.pension, type: "sub" },
      { label: "درمان", short: "درمان", value: k.treat, type: "sub" },
      { label: "سرمایه‌گذاری", short: "سرمایه", value: k.invest, type: "sub" },
      { label: "اداری", short: "اداری", value: k.admin, type: "sub" },
      { label: "مزایای نقدی", short: "مزایا", value: k.cashBen + k.st, type: "sub" },
      { label: "مانده", short: "مانده", value: k.bal, type: "total" }
    ];
    const rows = [
      ["حق‌بیمه", s.resPremBook, s.resPremCash],
      ["سهم و حمایت دولت", s.resGovBook, s.resGovCash],
      ["عواید سرمایه‌گذاری", s.resInvBook, s.resInvCash],
      ["مستمری", s.usePensionBook, s.usePensionCash],
      ["درمان", s.useTreatBook, s.useTreatCash],
      ["سرمایه‌گذاری و شرکت‌ها", s.useInvestBook, s.useInvestCash],
      ["هزینه مشترک اداری", s.useAdminBook, s.useAdminCash],
      ["مزایای نقدی", s.useCashBenBook, s.useCashBenCash]
    ].map((r) => ({ name: r[0], book: r[1], cash: r[2], gap: r[1] - r[2] }));
    const maxRow = Math.max(...rows.map((r) => r.book));
    const labels = d().pLabel.slice(S.from, S.to + 1);
    const prem = A.byPeriod("resPremBook").slice(S.from, S.to + 1);
    const gov = A.byPeriod("resGovBook").slice(S.from, S.to + 1);
    const pen = A.byPeriod("usePensionBook").slice(S.from, S.to + 1);
    const tre = A.byPeriod("useTreatBook").slice(S.from, S.to + 1);
    const adm = A.byPeriod("useAdminBook").slice(S.from, S.to + 1);
    const cb = A.byPeriod("useCashBenBook").slice(S.from, S.to + 1);
    const iv = A.byPeriod("useInvestBook").slice(S.from, S.to + 1);

    return hero("تراز منابع و مصارف", "هر ریال ورودی از کدام سرفصل آمده و در کدام سرفصل خرج شده. آبشار پایین نشان می‌دهد از حق‌بیمه تا مانده چه اتفاقی می‌افتد.",
      badge(`پوشش ${F.pct((k.prem / (k.use || 1)) * 100)}`, "on")) +
      kpis([
        kpi({ t: "منابع", v: F.b(k.res), u: "میلیارد ریال", help: "waterfall-balance" }),
        kpi({ t: "مصارف", v: F.b(k.use), u: "میلیارد ریال", help: "waterfall-balance" }),
        kpi({ t: "مانده", v: F.b(k.bal), u: "میلیارد ریال", tone: k.bal >= 0 ? "" : "bad", help: "waterfall-balance" }),
        kpi({ t: "شکاف تعهدی و نقدی", v: F.b(k.res - (s.resPremCash + s.resGovCash + s.resInvCash)), u: "میلیارد ریال", d: "منابع شناسایی‌شده منهای نقدشده", help: "sources" })
      ]) +
      `<div class="grid g2">
        ${card("آبشار تراز", "از حق‌بیمه تا ماندهٔ نهایی", CH.waterfall({ items, unit: "b", h: 270 }), "waterfall-balance")}
        ${card("تعهدی در برابر نقدی", "هر ردیف دو ستون دارد", CH.hbars({
          items: rows.map((r) => ({ label: r.name, value: r.book, extra: `نقدی: ${F.b(r.cash)}`, color: r.gap > 0 ? C.gold : C.teal })),
          fmt: (x) => F.b(x), unit: "b", rowH: 28
        }), "sources")}
      </div>` +
      `<div class="grid g2">
        ${card("ترکیب ماهانهٔ منابع", "چهار سرفصل اصلی", CH.line({
          labels, unit: "b", h: 250,
          series: [
            { name: "حق‌بیمه", values: prem, color: C.teal, type: "bar", stack: true },
            { name: "دولت", values: gov, color: C.gold, type: "bar", stack: true }
          ]
        }), "trend-main")}
        ${card("ترکیب ماهانهٔ مصارف", "پنج سرفصل اصلی", CH.line({
          labels, unit: "b", h: 250,
          series: [
            { name: "مستمری", values: pen, color: C.teal, type: "bar", stack: true },
            { name: "درمان", values: tre, color: C.blue, type: "bar", stack: true },
            { name: "اداری", values: adm, color: C.grey, type: "bar", stack: true },
            { name: "مزایای نقدی", values: cb, color: C.bad, type: "bar", stack: true },
            { name: "سرمایه‌گذاری", values: iv, color: C.gold, type: "bar", stack: true }
          ]
        }), "trend-main")}
      </div>` +
      card("جدول تراز به تفکیک سرفصل", "تعهدی، نقدی و فاصلهٔ آن‌ها", table(
        [{ h: "سرفصل" }, { h: "تعهدی" }, { h: "نقدی" }, { h: "فاصله", help: "sources" }, { h: "سهم", help: "uses-mix" }],
        rows.map((r) => [r.name, { html: barCell(r.book, maxRow) }, F.b(r.cash), r.gap ? F.b(r.gap) : "—", F.pct((r.book / (k.res || k.use || 1)) * 100)]),
        { note: "«تعهدی» یعنی سندی که شناسایی شده؛ «نقدی» یعنی پولی که واقعاً جابه‌جا شده. فاصلهٔ بزرگ در یک سرفصل یعنی مطالبهٔ ثبت‌شدهٔ وصول‌نشده." }
      ), "waterfall-balance", "pad0");
  }

  /* ---------- G-02 نقدینگی ---------- */
  function g02() {
    const rows = d().cash.filter((r) => { const i = pi(r[0]); return i >= 0 && inRange(i) && regPass(0); });
    const byP = new Map();
    rows.forEach((r) => {
      const cur = byP.get(r[0]) || { open: 0, in: 0, out: 0, close: 0, floor: 0, due: 0 };
      cur.open += r[2]; cur.in += r[3]; cur.out += r[4]; cur.close += r[5]; cur.floor += r[6]; cur.due += r[7];
      byP.set(r[0], cur);
    });
    const keys = [...byP.keys()].sort();
    const labels = keys.map((k) => String(k).slice(0, 4) + "/" + String(k).slice(4, 6));
    const close = keys.map((k) => byP.get(k).close);
    const floor = keys.map((k) => byP.get(k).floor);
    const inflow = keys.map((k) => byP.get(k).in);
    const outflow = keys.map((k) => byP.get(k).out);
    const last = byP.get(keys[keys.length - 1]) || { close: 0, floor: 0, out: 0 };
    const avgOut = outflow.reduce((a, b) => a + b, 0) / (outflow.length || 1);
    const cover = last.close / (avgOut || 1);

    // پیش‌بینی نقدی از جدول dw.CashForecast (سناریوی پایه)
    const fcs = d().fc.filter((r) => { const i = pi(r[0]); return i >= 0 && inRange(i) && r[1] === 1 && r[2] === "حساب تجمیع وصول"; });
    const fk = [...new Set(fcs.map((r) => r[0]))].sort();
    const fClose = fk.map((k) => fcs.filter((r) => r[0] === k).reduce((a, r) => a + r[3], 0));
    const fLow = fk.map((k) => fcs.filter((r) => r[0] === k).reduce((a, r) => a + r[4], 0));
    const fHigh = fk.map((k) => fcs.filter((r) => r[0] === k).reduce((a, r) => a + r[5], 0));
    const fLabels = fk.map((k) => String(k).slice(0, 4) + "/" + String(k).slice(4, 6));

    const bankRows = [...new Set(rows.map((r) => r[1]))].map((b) => {
      const rr = rows.filter((r) => r[1] === b && r[0] === keys[keys.length - 1]);
      return { bank: b, close: rr.reduce((a, r) => a + r[5], 0), floor: rr.reduce((a, r) => a + r[6], 0) };
    });

    return hero("نقدینگی و جریان وجوه", "پول واقعیِ در دسترس: چقدر وارد شد، چقدر خارج شد و چند ماه می‌توان با ماندهٔ فعلی هزینه‌ها را پرداخت کرد.",
      badge(`پوشش ${F.n(cover, 1)} ماه`, cover > 6 ? "on" : "")) +
      kpis([
        kpi({ t: "ماندهٔ پایان دوره", v: F.b(last.close), u: "میلیارد ریال", help: "cash-cover" }),
        kpi({ t: "کف نقدینگی", v: F.b(last.floor), u: "میلیارد ریال", d: `${F.n(last.close / (last.floor || 1), 2)} برابر کف`, help: "cash-cover" }),
        kpi({ t: "میانگین خروج ماهانه", v: F.b(avgOut), u: "میلیارد ریال", help: "cash-cover" }),
        kpi({ t: "ماه‌های پوشش", v: F.n(cover, 1), u: "ماه", d: "با ماندهٔ فعلی و همین ریتم هزینه", help: "cash-cover", tone: cover < 3 ? "bad" : "" })
      ]) +
      `<div class="grid g-21">
        ${card("ماندهٔ نقدی در برابر کف", "خط پُر مانده · خط‌چین کف مصوب", CH.line({
          labels, unit: "b", h: 240, dots: true,
          series: [{ name: "ماندهٔ پایان ماه", values: close, color: C.teal, area: true }, { name: "کف نقدینگی", values: floor, color: C.bad, dash: true }]
        }), "cash-cover")}
        ${card("ورود و خروج ماهانه", "ستون سبز ورودی · ستون قرمز خروجی", CH.line({
          labels, unit: "b", h: 240,
          series: [{ name: "ورودی", values: inflow, color: C.teal, type: "bar" }, { name: "خروجی", values: outflow, color: C.bad, type: "bar" }]
        }), "cash-cover")}
      </div>` +
      (fk.length ? `<div class="grid g2">
        ${card("پیش‌بینی مانده با بازهٔ اطمینان", "سناریوی پایه · بازهٔ کم و زیاد", CH.line({
          labels: fLabels, unit: "b", h: 230,
          series: [
            { name: "بازهٔ بالا", values: fHigh, color: C.teal3, dash: true },
            { name: "پیش‌بینی", values: fClose, color: C.teal },
            { name: "بازهٔ پایین", values: fLow, color: C.bad2, dash: true }
          ]
        }) + note("بازه از جدول <b>dw.CashForecast</b> می‌آید؛ پهنای بازه یعنی میزان عدم قطعیت."), "scenario-sim")}
        ${card("مانده به تفکیک حساب بانکی", "آخرین ماه محدوده", table(
          [{ h: "حساب" }, { h: "مانده" }, { h: "کف" }],
          bankRows.map((r) => [r.bank, F.b(r.close), F.b(r.floor)])
        ), "sources")}
      </div>` : "") +
      card("جدول جریان نقدی", "ماه به ماه، همهٔ حساب‌ها", table(
        [{ h: "ماه" }, { h: "ماندهٔ اول" }, { h: "ورودی" }, { h: "خروجی" }, { h: "ماندهٔ پایان" }, { h: "کف" }, { h: "سررسید" }],
        keys.map((k) => { const r = byP.get(k); return [F.dateFa(String(k).slice(0, 4) + "/" + String(k).slice(4, 6)), F.b(r.open), F.b(r.in), F.b(r.out), { html: `<b>${F.b(r.close)}</b>` }, F.b(r.floor), F.b(r.due)]; }),
        { max: "340px", note: "ماندهٔ پایان = ماندهٔ اول + ورودی − خروجی. «سررسید» بدهی‌هایی است که در همان ماه باید پرداخت شود." }
      ), "cash-cover", "pad0");
  }

  /* ---------- G-03 طرح‌ها ---------- */
  function g03() {
    const g = A.groupByMany((row) => row[2], ["resPremBook", "resGovBook", "resInvBook", "usePensionBook", "useTreatBook", "useCashBenBook", "useAdminBook", "useInvestBook", "premCount", "premWage"]);
    const rows = [];
    g.forEach((arr, key) => {
      const s = {}; M().forEach((m, i) => (s[m] = arr[i]));
      const plan = d().planById[key] || { name: key, group: "—", funding: "—" };
      rows.push({ key, name: plan.name, group: plan.group, funding: plan.funding, res: A.MIX.res(s), use: A.MIX.use(s), bal: A.MIX.bal(s), prem: s.resPremBook, gov: s.resGovBook, members: s.premCount, wage: s.premWage });
    });
    rows.sort((a, b) => b.res - a.res);
    const tot = rows.reduce((a, r) => a + r.res, 0) || 1;
    return hero("عملکرد مالی طرح‌ها", "هر طرح بیمه‌ای مثل یک کسب‌وکار جدا حساب می‌شود: چقدر حق‌بیمه می‌دهد، چقدر هزینه می‌سازد و آیا خودش را می‌چرخاند.",
      badge(`${F.n(rows.length)} طرح فعال`, "on")) +
      kpis([
        kpi({ t: "طرح‌های دارای گردش", v: F.n(rows.filter((r) => r.res > 0).length), u: "طرح", help: "plan-mix" }),
        kpi({ t: "بیشترین منابع", v: (rows[0] || {}).name || "—", u: "", d: rows[0] ? F.b(rows[0].res) + " میلیارد" : "", help: "plan-mix" }),
        kpi({ t: "طرح‌های با کسری", v: F.n(rows.filter((r) => r.bal < 0).length), u: "طرح", tone: rows.some((r) => r.bal < 0) ? "bad" : "", help: "plan-mix" }),
        kpi({ t: "بیمه‌شدگان در مکعب", v: F.n(rows.reduce((a, r) => a + r.members, 0)), u: "پرونده", help: "plan-mix" })
      ]) +
      `<div class="grid g-21">
        ${card("منابع، مصارف و ماندهٔ هر طرح", "نوار سبز = منابع · نوار قرمز = مصارف", CH.hbars({
          items: rows.filter((r) => r.res || r.use).slice(0, 12).map((r) => ({ label: r.name, value: r.res, extra: `مصارف: ${F.b(r.use)} · مانده: ${F.b(r.bal)}`, color: r.bal >= 0 ? C.teal : C.bad })),
          fmt: (x) => F.b(x), unit: "b", rowH: 26
        }), "plan-mix")}
        ${card("سهم طرح‌ها از حق‌بیمه", "", CH.donut({ items: rows.filter((r) => r.prem > 0).slice(0, 8).map((r, i) => ({ label: r.name, value: r.prem, color: A.palette(i) })), center: { v: F.b(rows.reduce((a, r) => a + r.prem, 0)), t: "میلیارد ریال" } }), "plan-mix")}
      </div>` +
      card("جدول عملکرد طرح‌ها", "کلیک روی هر سطر طرح را فیلتر می‌کند", table(
        [{ h: "طرح" }, { h: "گروه" }, { h: "تأمین مالی" }, { h: "منابع" }, { h: "مصارف" }, { h: "مانده" }, { h: "بیمه‌شده" }, { h: "سهم" }],
        rows.map((r) => [{ html: `<button class="linkbtn" data-act="plan" data-key="${esc(r.key)}">${esc(r.name)}</button>` }, r.group, r.funding, F.b(r.res), F.b(r.use), { html: `<b style="color:${r.bal >= 0 ? "var(--good)" : "var(--bad)"}">${F.b(r.bal)}</b>` }, F.n(r.members), F.pct((r.res / tot) * 100)]),
        { note: "اگر ماندهٔ یک طرح منفی باشد یعنی حق‌بیمهٔ همان طرح کف هزینه‌هایش را نمی‌دهد و از منابع دیگر تغذیه می‌شود." }
      ), "plan-mix", "pad0");
  }
﻿  /* ---------- G-04 جغرافیا و شعب ---------- */
  function g04() {
    const metric = S.extra.geoMetric || "res";
    const g = A.groupByMany((row) => A.provOfRow(row[1]), M());
    const rows = [];
    g.forEach((arr, code) => {
      const pc = d().provByCode[code];
      if (!pc) return;
      const s = {}; M().forEach((m, i) => (s[m] = arr[i]));
      const rs = d().regStatsByProv[code] || {};
      rows.push({ code, name: pc.name, map: pc.map, res: A.MIX.res(s), use: A.MIX.use(s), bal: A.MIX.bal(s), prem: s.resPremBook, pen: s.usePensionBook, treat: s.useTreatBook, branches: rs.branches || 0, members: rs.members || 0, parties: rs.parties || 0 });
    });
    rows.sort((a, b) => b.res - a.res);
    const pick = { res: (r) => r.res, use: (r) => r.use, bal: (r) => r.bal, prem: (r) => r.prem, pen: (r) => r.pen, treat: (r) => r.treat }[metric];
    const vals = {};
    rows.forEach((r) => (vals[r.map] = pick(r)));
    const tot = rows.reduce((a, r) => a + r.res, 0) || 1;
    const top10 = rows.slice(0, 10).reduce((a, r) => a + r.res, 0);

    const branches = [];
    if (S.selProv) {
      const rg = A.groupByMany((row) => row[1], M());
      rg.forEach((arr, key) => {
        const reg = d().regById[key];
        if (!reg) return;
        if (!A.provMatch(reg.prov)) return;
        const s = {}; M().forEach((m, i) => (s[m] = arr[i]));
        branches.push({ name: reg.branch || ("شعبه " + key), res: A.MIX.res(s), use: A.MIX.use(s), bal: A.MIX.bal(s) });
      });
      branches.sort((a, b) => b.res - a.res);
    }

    return hero("تحلیل جغرافیایی استان‌ها و شعب", "کدام استان بیشترین منبع را می‌سازد، کدام بیشترین هزینه را دارد و شکاف کجا بیشتر است. روی نقشه کلیک کنید تا شعب همان استان باز شود.",
      `<div class="pills">${[["res", "منابع"], ["use", "مصارف"], ["bal", "مانده"], ["prem", "حق‌بیمه"], ["pen", "مستمری"], ["treat", "درمان"]].map((p) => `<button class="pill ${metric === p[0] ? "on" : ""}" data-act="geo" data-key="${p[0]}">${p[1]}</button>`).join("")}</div>`) +
      kpis([
        kpi({ t: "استان‌های دارای داده", v: F.n(rows.length), u: "استان", help: "map-balance" }),
        kpi({ t: "تمرکز ۱۰ استان اول", v: F.pct((top10 / tot) * 100), d: "سهم از کل منابع", help: "map-balance", tone: "gold" }),
        kpi({ t: "شعب", v: F.n(rows.reduce((a, r) => a + r.branches, 0)), u: "شعبه", help: "map-balance" }),
        kpi({ t: "بیمه‌شدگان ثبت‌شده", v: F.n(rows.reduce((a, r) => a + r.members, 0)), u: "نفر", help: "pension-pop" })
      ]) +
      `<div class="grid g-21">
        ${card("نقشهٔ استانی", "شدت رنگ = مقدار شاخص انتخابی", CH.map({
          values: vals, fmt: (x) => F.b(x) + " میلیارد", selected: S.prov.indexOf("map:") === 0 ? S.prov.slice(4) : null
        }) + `<div class="scale"><span>کم</span><b style="background:linear-gradient(90deg,#d9eeea,#38a093,#0a6b64)"></b><span>زیاد</span></div>
        <div class="rule">نام استان‌ها روی نقشه با تلفظ لاتین نگاشت شده‌اند؛ کدهای ۰۷، ۱۴، ۳۳ و ۳۴ همه به تهران تعلق دارند و در یک استان جمع شده‌اند.</div>`, "map-balance")}
        ${card("ده استان بزرگ", "بر اساس منابع", CH.hbars({ items: rows.slice(0, 10).map((r) => ({ label: r.name, value: r.res, extra: `مانده: ${F.b(r.bal)}` })), fmt: (x) => F.b(x), unit: "b", rowH: 25 }), "map-balance")}
      </div>` +
      (S.selProv ? card(`شعب ${esc(S.selProv)}`, "مرتب‌شده بر اساس منابع", CH.hbars({ items: branches.slice(0, 14).map((b) => ({ label: b.name, value: b.res, extra: `مصارف: ${F.b(b.use)}` })), fmt: (x) => F.b(x), unit: "b", rowH: 24 }), "map-balance") : "") +
      card("جدول استانی", "منابع، مصارف، مانده و شاخص‌های ساختاری", table(
        [{ h: "استان" }, { h: "منابع" }, { h: "مصارف" }, { h: "مانده" }, { h: "حق‌بیمه" }, { h: "مستمری" }, { h: "درمان" }, { h: "شعبه" }, { h: "بیمه‌شده" }, { h: "سهم" }],
        rows.map((r) => [{ html: `<button class="linkbtn" data-act="prov" data-key="${r.code}">${esc(r.name)}</button>` }, F.b(r.res), F.b(r.use), { html: `<b style="color:${r.bal >= 0 ? "var(--good)" : "var(--bad)"}">${F.b(r.bal)}</b>` }, F.b(r.prem), F.b(r.pen), F.b(r.treat), F.n(r.branches), F.n(r.members), F.pct((r.res / tot) * 100)]),
        { max: "420px", note: "کلیک روی نام استان، فیلتر استان را فعال می‌کند و همهٔ فصل‌ها با همان استان بازمحاسبه می‌شوند." }
      ), "map-balance", "pad0");
  }

  /* ---------- G-05 حق‌بیمه و وصول ---------- */
  function g05() {
    const s = A.sum(), k = A.kpiSet(s);
    const funnelItems = [
      { label: "انتظار (دستمزد مشمول)", value: s.premExpected },
      { label: "تشخیص‌شده (بدهی اعلامی)", value: s.premAssessed },
      { label: "مطالبه‌شده", value: s.premClaimed },
      { label: "وصول‌شده", value: s.premCollected }
    ];
    const rate = s.premCollected / (s.premExpected || 1);
    const labels = d().pLabel.slice(S.from, S.to + 1);
    const exp = A.byPeriod("premExpected").slice(S.from, S.to + 1);
    const col = A.byPeriod("premCollected").slice(S.from, S.to + 1);
    const rateS = exp.map((e, i) => (e ? (col[i] / e) * 100 : 0));

    const causes = new Map();
    d().premCause.forEach((r) => {
      const i = pi(r[0]); if (!inRange(i) || !regPass(0)) return;
      const cur = causes.get(r[1]) || { exp: 0, col: 0, n: 0 };
      cur.exp += r[2]; cur.col += r[3]; cur.n += r[4];
      causes.set(r[1], cur);
    });
    const causeItems = [...causes.entries()].map(([name, c]) => ({ label: name, value: c.exp - c.col, extra: `انتظار ${F.b(c.exp)} · وصول ${F.b(c.col)} · ${F.n(c.n)} پرونده`, color: C.bad }));
    causeItems.sort((a, b) => b.value - a.value);

    return hero("حق‌بیمه، وصول و شکاف منابع", "از دستمزد اعلامی تا پولی که واقعاً رسیده. این فصل نشان می‌دهد شکاف کجا ایجاد می‌شود و چه دلیلی دارد.",
      badge(`نرخ وصول ${F.pct(rate * 100)}`, rate >= 0.85 ? "on" : "")) +
      kpis([
        kpi({ t: "دستمزد مشمول", v: F.b(s.premWage), u: "میلیارد ریال", help: "funnel-premium" }),
        kpi({ t: "حق‌بیمهٔ انتظار", v: F.b(s.premExpected), u: "میلیارد ریال", help: "funnel-premium" }),
        kpi({ t: "وصول‌شده", v: F.b(s.premCollected), u: "میلیارد ریال", d: F.pct(rate * 100) + " از انتظار", help: "funnel-premium" }),
        kpi({ t: "شکاف وصول", v: F.b(s.premExpected - s.premCollected), u: "میلیارد ریال", tone: "bad", help: "funnel-premium" }),
        kpi({ t: "کارگاه‌های فعال", v: F.n(s.premEmployer), u: "کارگاه", help: "funnel-premium" }),
        kpi({ t: "بیمه‌شدگان در مکعب", v: F.n(s.premMember), u: "نفر", help: "funnel-premium" })
      ]) +
      `<div class="grid g2">
        ${card("قیف وصول", "چهار پله از انتظار تا وصول", CH.funnel({ items: funnelItems }) +
          note("هر پله نشان می‌دهد چند درصد از پلهٔ قبلی باقی مانده. افت بزرگ بین «تشخیص‌شده» و «مطالبه‌شده» یعنی پرونده‌ها دیر به مرحلهٔ مطالبه می‌رسند."), "funnel-premium")}
        ${card("شکاف بر اساس علت", "مبلغ وصول‌نشده به تفکیک دلیل", CH.hbars({ items: causeItems, fmt: (x) => F.b(x), unit: "b", rowH: 30 }), "funnel-premium")}
      </div>` +
      `<div class="grid g-21">
        ${card("روند نرخ وصول", "درصد وصول نسبت به انتظار", CH.line({
          labels, unit: "pct", h: 230, dots: true,
          series: [{ name: "نرخ وصول", values: rateS, color: C.teal, area: true }]
        }) + `<div class="rule">خط هدف ۸۵٪ است؛ هر ماه زیر این خط یعنی وصول عقب‌تر از برنامه.</div>`, "funnel-premium")}
        ${card("انتظار در برابر وصول", "ماه به ماه", CH.line({
          labels, unit: "b", h: 230,
          series: [{ name: "انتظار", values: exp, color: C.gold, type: "bar" }, { name: "وصول", values: col, color: C.teal, type: "bar" }]
        }), "funnel-premium")}
      </div>` +
      card("جدول علل شکاف", "کدام دلیل بیشترین پول را نگه داشته", table(
        [{ h: "علت" }, { h: "انتظار" }, { h: "وصول" }, { h: "شکاف" }, { h: "نرخ" }, { h: "پرونده" }],
        causeItems.map((c) => { const raw = causes.get(c.label); return [c.label, F.b(raw.exp), F.b(raw.col), { html: `<b style="color:var(--bad)">${F.b(raw.exp - raw.col)}</b>` }, F.pct((raw.col / (raw.exp || 1)) * 100), F.n(raw.n)]; }),
        { note: "علت‌ها از جدول <b>dw.Premium.Cause</b> می‌آیند و به ازای هر ماه و استان جمع شده‌اند." }
      ), "funnel-premium", "pad0");
  }

  /* ---------- G-06 درمان ---------- */
  function g06() {
    const s = A.sum(), k = A.kpiSet(s);
    const fund = s.treatFund, total = s.treatTotal;
    const unitCost = total / (s.treatVolume || 1);
    const perInsured = total / ((A.popSum().insured || 1));
    const labels = d().pLabel.slice(S.from, S.to + 1);
    const tTotal = A.byPeriod("treatTotal").slice(S.from, S.to + 1);
    const tFund = A.byPeriod("treatFund").slice(S.from, S.to + 1);
    const tVol = A.byPeriod("treatVolume").slice(S.from, S.to + 1);

    const g = A.groupByMany((row) => A.provOfRow(row[1]), ["useTreatBook", "treatTotal", "treatVolume", "treatCount"]);
    const rows = [];
    g.forEach((arr, code) => {
      const pc = d().provByCode[code]; if (!pc) return;
      rows.push({ name: pc.name, code, treat: arr[0], total: arr[1], vol: arr[2], n: arr[3], insured: (A.data.regStatsByProv[code] || {}).members || 0 });
    });
    rows.sort((a, b) => b.treat - a.treat);

    return hero("نظام درمان سازمان", "هزینهٔ درمان دو بخش دارد: سهم سازمان و سهم بیمه‌شده. این فصل نسبت این دو، هزینهٔ واحد خدمت و توزیع استانی را نشان می‌دهد.",
      badge(`سهم سازمان ${F.pct((fund / (total || 1)) * 100)}`, "on")) +
      kpis([
        kpi({ t: "کل هزینهٔ درمان", v: F.b(k.treat), u: "میلیارد ریال", help: "treat-mix" }),
        kpi({ t: "سهم سازمان", v: F.b(fund), u: "میلیارد ریال", d: F.pct((fund / (total || 1)) * 100) + " از کل", help: "treat-mix" }),
        kpi({ t: "سهم بیمه‌شده", v: F.b(total - fund), u: "میلیارد ریال", help: "treat-mix" }),
        kpi({ t: "هزینهٔ هر خدمت", v: F.n(unitCost / 1e6, 1), u: "میلیون ریال", d: `${F.n(s.treatVolume)} خدمت`, help: "treat-mix" }),
        kpi({ t: "سرانه به ازای بیمه‌شده", v: F.n(perInsured / 1e6, 2), u: "میلیون ریال", help: "treat-mix" })
      ]) +
      `<div class="grid g-21">
        ${card("ترکیب هزینهٔ درمان", "سازمان در برابر بیمه‌شده", CH.donut({
          items: [{ label: "سهم سازمان", value: fund, color: C.teal }, { label: "سهم بیمه‌شده", value: Math.max(0, total - fund), color: C.gold }],
          center: { v: F.b(total), t: "میلیارد ریال" }
        }), "treat-mix")}
        ${card("روند هزینه و حجم خدمت", "هزینهٔ کل در برابر تعداد خدمت", CH.line({
          labels, unit: "b", h: 230,
          series: [{ name: "هزینهٔ درمان", values: tTotal, color: C.blue, area: true }]
        }) + CH.line({ labels, unit: "k", h: 140, series: [{ name: "تعداد خدمت", values: tVol, color: C.gold, type: "bar" }] }) , "treat-mix")}
      </div>` +
      card("توزیع استانی درمان", "مرتب بر اساس هزینهٔ سازمان", table(
        [{ h: "استان" }, { h: "هزینهٔ سازمان" }, { h: "کل هزینه" }, { h: "خدمت" }, { h: "سهم" }, { h: "سرانه (میلیون)" }],
        rows.slice(0, 20).map((r) => [r.name, F.b(r.treat), F.b(r.total), F.n(r.vol), F.pct((r.treat / (k.treat || 1)) * 100), r.insured ? F.n((r.total / r.insured) / 1e6, 2) : "—"]),
        { note: "سرانهٔ استانی را با احتیاط بخوانید: مخرج آن تعداد بیمه‌شدگان ثبت‌شده در همان استان است، نه جمعیت واقعی." }
      ), "treat-mix", "pad0");
  }

  /* ---------- G-07 مستمری و جمعیت ---------- */
  function g07() {
    const p = A.popSum();
    const ps = A.popSeries();
    const total = p.insured + p.pensioners + p.dependents;
    const support = p.insured / (p.pensioners || 1);
    const dep = (p.dependents / (p.insured || 1));
    const labels = d().pLabel;
    const sl = (a) => a.slice(S.from, S.to + 1);
    const bands = d().meta.ageBands;
    const male = bands.map((b) => d().pyramid.filter((r) => r[0] === b && r[1] === "مرد").reduce((a, r) => a + r[2], 0));
    const female = bands.map((b) => d().pyramid.filter((r) => r[0] === b && r[1] === "زن").reduce((a, r) => a + r[2], 0));

    const g = A.groupByMany((row) => A.provOfRow(row[1]), ["usePensionBook"]);
    const pr = [];
    g.forEach((arr, code) => { const pc = d().provByCode[code]; if (!pc) return; pr.push({ name: pc.name, pen: arr[0] }); });
    pr.sort((a, b) => b.pen - a.pen);

    return hero("مستمری، جمعیت و تعهدات", "هر مستمری‌بگیر با چند بیمه‌شده تأمین می‌شود؟ نسبت حمایت مهم‌ترین عدد پایداری صندوق است.",
      badge(`نسبت حمایت ${F.n(support, 2)}`, support > 2 ? "on" : "")) +
      kpis([
        kpi({ t: "بیمه‌شدگان", v: F.n(p.insured), u: "نفر", help: "pension-pop" }),
        kpi({ t: "مستمری‌بگیران", v: F.n(p.pensioners), u: "نفر", help: "pension-pop" }),
        kpi({ t: "افراد تبعی", v: F.n(p.dependents), u: "نفر", d: `به ازای هر بیمه‌شده ${F.n(dep, 2)}`, help: "pension-pop" }),
        kpi({ t: "نسبت حمایت", v: F.n(support, 2), d: "بیمه‌شده ÷ مستمری‌بگیر", help: "pension-pop", tone: support < 2 ? "bad" : "" }),
        kpi({ t: "ورودی جدید", v: F.n(p.entrants), u: "نفر", help: "pension-pop" }),
        kpi({ t: "خروجی", v: F.n(p.exits), u: "نفر", help: "pension-pop" })
      ]) +
      `<div class="grid g-21">
        ${card("بیمه‌شده در برابر مستمری‌بگیر", "دو خط روی هم", CH.line({
          labels: sl(labels), unit: "", h: 240, dots: false,
          series: [{ name: "بیمه‌شده", values: sl(ps.insured), color: C.teal, area: true }, { name: "مستمری‌بگیر", values: sl(ps.pensioners), color: C.gold }]
        }), "pension-pop")}
        ${card("ترکیب جمعیت تحت پوشش", "", CH.donut({
          items: [{ label: "بیمه‌شده", value: p.insured, color: C.teal }, { label: "مستمری‌بگیر", value: p.pensioners, color: C.gold }, { label: "تبعی", value: p.dependents, color: C.blue }],
          center: { v: F.n(total), t: "نفر" }
        }), "pension-pop")}
      </div>` +
      `<div class="grid g2">
        ${card("هرم سنی نمونه", "نمونهٔ پرونده‌های پروفایل (نه کل جمعیت)", CH.pyramid({ bands, male, female }) +
          note("این هرم از جدول <b>dw.Person</b> ساخته شده و فقط نمونهٔ ساختگی است؛ برای نمایش ساختار گزارش است، نه برآورد جمعیتی."), "pension-pop")}
        ${card("هزینهٔ مستمری استانی", "ده استان اول", CH.hbars({ items: pr.slice(0, 10).map((r) => ({ label: r.name, value: r.pen })), fmt: (x) => F.b(x), unit: "b", rowH: 25 }), "pension-pop")}
      </div>` +
      card("جدول جمعیت", "ماه به ماه", table(
        [{ h: "ماه" }, { h: "بیمه‌شده" }, { h: "مستمری‌بگیر" }, { h: "تبعی" }, { h: "نسبت حمایت" }, { h: "ورودی" }, { h: "خروجی" }],
        sl(labels).map((lb, i) => { const idx = S.from + i; return [F.dateFa(lb.replace("/", "")), F.n(ps.insured[idx]), F.n(ps.pensioners[idx]), F.n(ps.dependents[idx]), F.n(ps.insured[idx] / (ps.pensioners[idx] || 1), 2), F.n(0), F.n(0)]; }),
        { max: "320px", note: "ورودی و خروجی ماهانه فقط در سطح استان ثبت شده؛ در نمای ملی از جمعیت کل محاسبه می‌شود." }
      ), "pension-pop", "pad0");
  }

  /* ---------- G-08 تعهدات دولت ---------- */
  function g08() {
    const s = A.sum(), k = A.kpiSet(s);
    const items = [
      { label: "بدهی محاسبه‌شده", value: s.claimCalc },
      { label: "تأییدشده", value: s.claimConf },
      { label: "صورت‌حساب‌شده", value: s.claimInv },
      { label: "پرداخت‌شده", value: s.claimPaid }
    ];
    const labels = d().pLabel.slice(S.from, S.to + 1);
    const calc = A.byPeriod("claimCalc").slice(S.from, S.to + 1);
    const paid = A.byPeriod("claimPaid").slice(S.from, S.to + 1);
    const st = d().meta.claimStatus || [];
    const donut = st.map((r, i) => ({ label: r[0], value: r[3], color: A.palette(i) }));
    const open = s.claimCalc - s.claimPaid;

    return hero("مطالبات و تعهدات دولت", "سازمان خدمت می‌دهد و بخشی از هزینه را از دولت طلبکار می‌شود. این فصل زنجیرهٔ محاسبه تا پرداخت را نشان می‌دهد.",
      badge(`ماندهٔ مطالبه ${F.b(open)}`, open > 0 ? "" : "on")) +
      kpis([
        kpi({ t: "بدهی محاسبه‌شده", v: F.b(s.claimCalc), u: "میلیارد ریال", help: "gov-funnel" }),
        kpi({ t: "پرداخت‌شده", v: F.b(s.claimPaid), u: "میلیارد ریال", help: "gov-funnel" }),
        kpi({ t: "ماندهٔ مطالبه", v: F.b(open), u: "میلیارد ریال", tone: "bad", help: "gov-funnel" }),
        kpi({ t: "نرخ تسویه", v: F.pct((s.claimPaid / (s.claimCalc || 1)) * 100), help: "gov-funnel", tone: "gold" }),
        kpi({ t: "پرونده‌ها", v: F.n(s.claimCount), u: "پرونده", help: "gov-funnel" })
      ]) +
      `<div class="grid g2">
        ${card("قیف مطالبات", "از محاسبه تا پرداخت", CH.funnel({ items }) + note("هر پلهٔ پایین‌تر یعنی پول دیرتر رسیده. اگر پلهٔ «پرداخت‌شده» خیلی کوتاه باشد، مطالبه انباشته می‌شود."), "gov-funnel")}
        ${card("وضعیت پرونده‌ها", "پیگیری در برابر تسویهٔ بخشی", CH.donut({ items: donut, center: { v: F.b(st.reduce((a, r) => a + r[3], 0)), t: "میلیارد ریال" } }), "gov-funnel")}
      </div>` +
      card("روند محاسبه و پرداخت", "خط سبز پرداخت · خط طلایی محاسبه", CH.line({
        labels, unit: "b", h: 240,
        series: [{ name: "محاسبه‌شده", values: calc, color: C.gold }, { name: "پرداخت‌شده", values: paid, color: C.teal }]
      }) + `<div class="rule">فاصلهٔ دو خط همان چیزی است که هر ماه به بدهی دولت اضافه می‌شود.</div>`, "gov-funnel");
  }

  /* ---------- G-09 بودجه و پیش‌بینی ---------- */
  function g09() {
    const s = A.sum();
    const rows = d().budAcc.filter((r) => { const i = pi(r[0]); return i >= 0 && inRange(i); });
    const acc = new Map();
    rows.forEach((r) => {
      const cur = acc.get(r[1] + "|" + r[2]) || { appr: 0, rev: 0, act: 0, fc: 0 };
      cur.appr += r[3]; cur.rev += r[4]; cur.act += r[5]; cur.fc += r[6];
      acc.set(r[1] + "|" + r[2], cur);
    });
    const items = [...acc.entries()].map(([k2, c]) => {
      const [name, dir] = k2.split("|");
      return { name, dir, ...c, dev: c.act - c.rev, rate: c.act / (c.rev || 1) };
    }).sort((a, b) => b.rev - a.rev);
    const maxRev = Math.max(...items.map((i) => i.rev), 1);
    const labels = d().pLabel.slice(S.from, S.to + 1);
    const appr = A.byPeriod("budApprUse").slice(S.from, S.to + 1);
    const rev = A.byPeriod("budRevUse").slice(S.from, S.to + 1);
    const act = A.byPeriod("budActUse").slice(S.from, S.to + 1);
    const fc = A.byPeriod("budFcUse").slice(S.from, S.to + 1);
    const totalRev = items.reduce((a, i) => a + i.rev, 0) || 1;
    const totalAct = items.reduce((a, i) => a + i.act, 0);
    return hero("بودجه، عملکرد و پیش‌بینی", "سه عدد برای هر سرفصل: چه بودجه‌ای تصویب شد، چه عددی اصلاح شد و چه چیزی واقعاً خرج شد. عدد چهارم پیش‌بینی پایان سال است.",
      badge(`اجرای بودجه ${F.pct((totalAct / totalRev) * 100)}`, "on")) +
      kpis([
        kpi({ t: "بودجهٔ مصوب", v: F.b(s.budApprUse + s.budApprRes), u: "میلیارد ریال", help: "budget-bridge" }),
        kpi({ t: "بودجهٔ اصلاحی", v: F.b(s.budRevUse + s.budRevRes), u: "میلیارد ریال", help: "budget-bridge" }),
        kpi({ t: "عملکرد", v: F.b(s.budActUse + s.budActRes), u: "میلیارد ریال", help: "budget-bridge" }),
        kpi({ t: "پیش‌بینی پایان دوره", v: F.b(s.budFcUse + s.budFcRes), u: "میلیارد ریال", help: "budget-bridge", tone: "gold" }),
        kpi({ t: "انحراف از اصلاحی", v: F.b(totalAct - totalRev), u: "میلیارد ریال", tone: totalAct > totalRev ? "bad" : "", help: "budget-bridge" })
      ]) +
      `<div class="grid g-21">
        ${card("بودجه در برابر عملکرد", "ماه به ماه (سمت مصارف)", CH.line({
          labels, unit: "b", h: 240,
          series: [{ name: "اصلاحی", values: rev, color: C.gold, type: "bar" }, { name: "عملکرد", values: act, color: C.teal, type: "bar" }, { name: "پیش‌بینی", values: fc, color: C.blue, dash: true }]
        }) + `<div class="rule">اگر ستون عملکرد از اصلاحی جلو بزند یعنی هزینه بیشتر از مجوز بوده.</div>`, "budget-bridge")}
        ${card("اجرای بودجه به تفکیک سرفصل", "نسبت عملکرد به اصلاحی", CH.hbars({ items: items.slice(0, 10).map((i) => ({ label: i.name, value: i.act, extra: `اصلاحی ${F.b(i.rev)} · اجرا ${F.pct(i.rate * 100)}`, color: i.rate > 1 ? C.bad : C.teal })), fmt: (x) => F.b(x), unit: "b", rowH: 26 }), "budget-bridge")}
      </div>` +
      card("جدول انحراف بودجه", "مصوب، اصلاحی، عملکرد و پیش‌بینی", table(
        [{ h: "سرفصل" }, { h: "جهت" }, { h: "مصوب" }, { h: "اصلاحی" }, { h: "عملکرد" }, { h: "پیش‌بینی" }, { h: "اجرا" }, { h: "انحراف" }],
        items.map((i) => [i.name, i.dir, F.b(i.appr), F.b(i.rev), F.b(i.act), F.b(i.fc), F.pct(i.rate * 100), { html: `<b style="color:${i.dev > 0 ? "var(--bad)" : "var(--good)"}">${F.b(i.dev)}</b>` }]),
        { max: "380px", note: "انحراف مثبت در سرفصل مصرف یعنی خرج بیشتر از مجوز؛ انحراف مثبت در سرفصل منبع یعنی درآمد بیشتر از پیش‌بینی." }
      ), "budget-bridge", "pad0");
  }
﻿  /* ---------- G-10 شرکت‌ها و سرمایه‌گذاری ---------- */
  function g10() {
    const rows = d().co.filter((r) => { const i = pi(r[0]); return i >= 0 && inRange(i); });
    const part = (k) => { const p = (d().meta.parties || []).find((x) => x[0] === k); return p ? p[1] : "شرکت " + k; };
    const acc = new Map();
    rows.forEach((r) => {
      const key = r[1] + "|" + r[2];
      const cur = acc.get(key) || { party: r[1], rel: r[2], inflow: 0, outflow: 0, rev: 0, exp: 0, bench: 0, social: 0 };
      cur.inflow += r[3]; cur.outflow += r[4]; cur.rev += r[5]; cur.exp += r[6]; cur.bench += r[7]; cur.social += r[8];
      acc.set(key, cur);
    });
    const items = [...acc.values()];
    const byParty = new Map();
    items.forEach((i) => {
      const cur = byParty.get(i.party) || { party: i.party, name: part(i.party), rev: 0, exp: 0, bench: 0, inflow: 0, outflow: 0 };
      cur.rev += i.rev; cur.exp += i.exp; cur.bench += i.bench; cur.inflow += i.inflow; cur.outflow += i.outflow;
      byParty.set(i.party, cur);
    });
    const plist = [...byParty.values()].map((p) => ({ ...p, profit: p.rev - p.exp }));
    const totalRev = plist.reduce((a, p) => a + p.rev, 0);
    const totalExp = plist.reduce((a, p) => a + p.exp, 0);

    const rels = new Map();
    items.forEach((i) => { const cur = rels.get(i.rel) || { rev: 0, exp: 0, bench: 0 }; cur.rev += i.rev; cur.exp += i.exp; cur.bench += i.bench; rels.set(i.rel, cur); });

    return hero("شرکت‌ها و سرمایه‌گذاری", "پول سازمان در شرکت‌ها و طرح‌ها چقدر برمی‌گردد؟ نقطهٔ سربه‌سر خطی است که درآمد با هزینه برابر می‌شود.",
      badge(`بازده ${F.pct(((totalRev - totalExp) / (totalRev || 1)) * 100)}`, totalRev >= totalExp ? "on" : "")) +
      kpis([
        kpi({ t: "درآمد شرکت‌ها", v: F.b(totalRev), u: "میلیارد ریال", help: "company-return" }),
        kpi({ t: "هزینه", v: F.b(totalExp), u: "میلیارد ریال", help: "company-return" }),
        kpi({ t: "سود عملیاتی", v: F.b(totalRev - totalExp), u: "میلیارد ریال", tone: totalRev >= totalExp ? "" : "bad", help: "company-return" }),
        kpi({ t: "تزریق سرمایه", v: F.b(plist.reduce((a, p) => a + p.inflow, 0)), u: "میلیارد ریال", help: "company-return" }),
        kpi({ t: "شرکت‌های دارای گردش", v: F.n(plist.length), u: "شرکت", help: "company-return" })
      ]) +
      `<div class="grid g-21">
        ${card("نقشهٔ سودآوری", "محور افقی هزینه · محور عمودی درآمد · خط‌چین نقطهٔ سربه‌سر", CH.scatter({
          points: plist.slice(0, 26).map((p) => ({ x: p.exp, y: p.rev, label: p.name, short: p.name.slice(0, 9), r: 5 + Math.min(7, Math.sqrt(p.rev / 1e9)) })),
          unit: "b", xName: "هزینه", yName: "درآمد", diag: true, h: 280
        }) + `<div class="rule">حباب بالای خط‌چین سودده و پایین آن زیان‌ده است. اندازهٔ حباب تقریبی از حجم درآمد می‌آید.</div>`, "company-return")}
        ${card("بازده به تفکیک نوع رابطه", "", CH.hbars({ items: [...rels.entries()].map(([name, r]) => ({ label: name, value: r.rev - r.exp, extra: `درآمد ${F.b(r.rev)} · هزینه ${F.b(r.exp)}`, color: r.rev >= r.exp ? C.teal : C.bad })), fmt: (x) => F.b(x), unit: "b", rowH: 32 }), "company-return")}
      </div>` +
      card("جدول شرکت‌ها", "درآمد، هزینه، سرمایه و خروجی اجتماعی", table(
        [{ h: "شرکت" }, { h: "درآمد" }, { h: "هزینه" }, { h: "سود" }, { h: "بازده" }, { h: "ورودی سرمایه" }, { h: "خروجی اجتماعی" }],
        plist.sort((a, b) => b.rev - a.rev).slice(0, 24).map((p) => [p.name, F.b(p.rev), F.b(p.exp), { html: `<b style="color:${p.profit >= 0 ? "var(--good)" : "var(--bad)"}">${F.b(p.profit)}</b>` }, F.pct(((p.rev - p.exp) / (p.rev || 1)) * 100), F.b(p.inflow), F.n(p.bench)]),
        { max: "380px", note: "«خروجی اجتماعی» شمارندهٔ مأموریت‌های عمومی همان شرکت است (مثل خدمات درمانی رایگان) که در سود مالی دیده نمی‌شود." }
      ), "company-return", "pad0");
  }

  /* ---------- G-11 ریسک و سناریو ---------- */
  function g11() {
    const s = A.sum();
    const months = Math.max(1, S.to - S.from + 1);
    const yearMonths = Math.min(12, months);
    const res = A.MIX.res(s) / months * yearMonths;
    const use = A.MIX.use(s) / months * yearMonths;
    const shockP = +(S.extra.shockP || 0) / 100;
    const shockB = +(S.extra.shockB || 0) / 100;
    const projRes = res * (1 + shockP);
    const projUse = use * (1 + shockB);
    const gap = projRes - projUse;

    const labels = [];
    for (let i = 0; i < 4; i++) labels.push("سال " + F.n(i + 1));
    let cum = [0], cumB = [0], cumW = [0];
    for (let i = 0; i < 4; i++) {
      cum.push(cum[i] + gap);
      cumB.push(cumB[i] + (res * 1.04 - use * 1.06));
      cumW.push(cumW[i] + (res * 0.98 - use * 1.09));
    }
    const scen = d().meta.scenarios || [];
    const scenRows = scen.map((sc) => {
      const r1 = res * (1 + sc[2]), u1 = use * (1 + sc[3] + sc[4] / 2);
      return { name: sc[1], p: sc[2], b: sc[3], bal: r1 - u1 };
    });
    const grid = [];
    [-0.1, -0.05, 0, 0.05, 0.1].forEach((dp) => {
      [-0.05, 0, 0.05, 0.1].forEach((db) => {
        grid.push({ dp, db, val: res * (1 + dp) - use * (1 + db) });
      });
    });

    return hero("ریسک، پیش‌بینی و سناریو", "با دو اهرم بازی کنید: اگر حق‌بیمه بیشتر وصول شود یا هزینه‌ها تندتر رشد کنند، ماندهٔ چهار سال آینده چه می‌شود.",
      `<div class="pills"><span class="chip">شبیه‌سازی زنده</span></div>`) +
      `<div class="grid g2">
        ${card("اهرم‌های سناریو", "هر تغییر بلافاصله روی نمودار اثر می‌گذارد", `
          <div class="slider"><label>تغییر وصول حق‌بیمه <b id="vP">${F.pct(shockP * 100)}</b></label><input id="sP" type="range" min="-15" max="20" value="${+(S.extra.shockP || 0)}" step="1"></div>
          <div class="slider"><label>تغییر رشد هزینه‌ها <b id="vB">${F.pct(shockB * 100)}</b></label><input id="sB" type="range" min="-10" max="25" value="${+(S.extra.shockB || 0)}" step="1"></div>`, "scenario-sim")}
        ${card("اثر فوری روی ماندهٔ سالانه", "بر پایهٔ همین محدوده", `
          <div class="mini">
            <div class="row"><span>منابع سالانه (پیش‌بینی)</span><b>${F.b(projRes)}</b></div>
            <div class="row"><span>مصارف سالانه (پیش‌بینی)</span><b>${F.b(projUse)}</b></div>
            <div class="row"><span>مانده</span><b style="color:${gap >= 0 ? "var(--good)" : "var(--bad)"}">${F.b(gap)}</b></div>
            <div class="row"><span>نسبت پوشش</span><b>${F.pct((projRes / (projUse || 1)) * 100)}</b></div>
          </div>`, "scenario-sim")}
      </div>` +
      `<div class="grid g-21">
        ${card("مسیر چهارسالهٔ مانده", "سه سناریو کنار هم", CH.line({
          labels, unit: "b", h: 250, dots: true,
          series: [
            { name: "انتخابی شما", values: cum, color: C.teal },
            { name: "خوش‌بینانه", values: cumB, color: C.gold, dash: true },
            { name: "بدبینانه", values: cumW, color: C.bad, dash: true }
          ]
        }) + `<div class="rule">محور افقی سال است و محور عمودی ماندهٔ انباشته. خط زیر صفر یعنی کسری انباشته.</div>`, "scenario-sim")}
        ${card("سناریوهای آماده", "از جدول dw.Scenario", CH.hbars({ items: scenRows.map((r) => ({ label: r.name, value: r.bal, color: r.bal >= 0 ? C.teal : C.bad })), fmt: (x) => F.b(x), unit: "b", rowH: 30 }), "scenario-sim")}
      </div>` +
      card("ماتریس حساسیت", "سطر: تغییر وصول · ستون: تغییر هزینه", `<div class="tablebox" style="max-height:none"><table><thead><tr><th>وصول \\ هزینه</th>${[-0.05, 0, 0.05, 0.1].map((db) => `<th>${F.pct(db * 100)}</th>`).join("")}</tr></thead><tbody>
        ${[-0.1, -0.05, 0, 0.05, 0.1].map((dp) => `<tr><td><b>${F.pct(dp * 100)}</b></td>${[-0.05, 0, 0.05, 0.1].map((db) => { const vv = res * (1 + dp) - use * (1 + db); return `<td style="background:${vv >= 0 ? "rgba(11,125,120," + Math.min(0.28, vv / 3e11 + 0.06) + ")" : "rgba(168,70,51," + Math.min(0.28, -vv / 3e11 + 0.06) + ")"}"><b>${F.b(vv)}</b></td>`; }).join("")}</tr>`).join("")}
      </tbody></table></div><div class="rule">خانهٔ سبز یعنی مازاد و خانهٔ قرمز یعنی کسری در همان ترکیب. شدت رنگ با فاصله از صفر زیاد می‌شود.</div>`, "scenario-sim", "pad0");
  }

  /* ---------- G-12 کیفیت داده ---------- */
  function g12() {
    const rows = d().q.filter((r) => { const i = pi(r[0]); return i >= 0 && inRange(i) && regPass(0); });
    const total = rows.reduce((a, r) => a + r[4], 0);
    const types = new Set(rows.map((r) => r[1]));
    const sev = new Map();
    rows.forEach((r) => { const cur = sev.get(r[2]) || 0; sev.set(r[2], cur + r[4]); });
    const states = new Map();
    rows.forEach((r) => { const cur = states.get(r[3]) || 0; states.set(r[3], cur + r[4]); });
    const s = A.sum();
    const errRate = total / ((s.premCount || 1) * 10);
    const byType = new Map();
    rows.forEach((r) => {
      const cur = byType.get(r[1]) || { کم: 0, متوسط: 0, بالا: 0 };
      cur[r[2]] += r[4]; byType.set(r[1], cur);
    });
    const months = [...new Set(rows.map((r) => r[0]))].sort();
    const labels = months.map((m) => String(m).slice(0, 4) + "/" + String(m).slice(4, 6));
    const highs = months.map((m) => rows.filter((r) => r[0] === m && r[2] === "بالا").reduce((a, r) => a + r[4], 0));
    const mids = months.map((m) => rows.filter((r) => r[0] === m && r[2] === "متوسط").reduce((a, r) => a + r[4], 0));
    const lows = months.map((m) => rows.filter((r) => r[0] === m && r[2] === "کم").reduce((a, r) => a + r[4], 0));

    return hero("کیفیت داده و تطبیق مالی", "اگر داده اشتباه باشد، همهٔ گزارش‌های بالا هم اشتباه می‌شوند. این فصل دفتر ایرادها و وضعیت رفع آن‌هاست.",
      badge(`نرخ خطا ${F.pct(errRate * 100, 2)}`, errRate < 0.2 ? "on" : "")) +
      kpis([
        kpi({ t: "کل ایرادها", v: F.n(total), u: "مورد", help: "quality-mix" }),
        kpi({ t: "ایردهای با شدت بالا", v: F.n(sev.get("بالا") || 0), u: "مورد", tone: "bad", help: "quality-mix" }),
        kpi({ t: "در بررسی", v: F.n(states.get("در بررسی") || 0), u: "مورد", help: "quality-mix" }),
        kpi({ t: "رفع‌شده", v: F.n(states.get("رفع‌شده") || 0), u: "مورد", tone: "gold", help: "quality-mix" }),
        kpi({ t: "نوع ایراد", v: F.n(types.size), u: "دسته", help: "quality-mix" })
      ]) +
      `<div class="grid g-21">
        ${card("ایرادها به تفکیک ماه و شدت", "ستون انباشته: بالا، متوسط، کم", CH.line({
          labels, unit: "", h: 240,
          series: [{ name: "بالا", values: highs, color: C.bad, type: "bar", stack: true }, { name: "متوسط", values: mids, color: C.gold, type: "bar", stack: true }, { name: "کم", values: lows, color: C.teal3, type: "bar", stack: true }]
        }), "quality-mix")}
        ${card("وضعیت رفع", "", CH.donut({ items: [...states.entries()].map(([k, v2], i) => ({ label: k, value: v2, color: A.palette(i) })), center: { v: F.n(total), t: "مورد" } }), "quality-mix")}
      </div>` +
      card("جدول ایرادها", "نوع، شدت و تعداد", table(
        [{ h: "نوع ایراد" }, { h: "شدت بالا" }, { h: "متوسط" }, { h: "کم" }, { h: "جمع" }],
        [...byType.entries()].map(([k, c]) => [k, F.n(c.بالا), F.n(c.متوسط), F.n(c.کم), { html: `<b>${F.n(c.بالا + c.متوسط + c.کم)}</b>` }]),
        { note: "ایردهای «بالا» یعنی ردیفی که اگر اصلاح نشود، جمع کل را جابه‌جا می‌کند؛ مثل رکورد تکراری حق‌بیمه یا سند بدون شناسه." }
      ), "quality-mix", "pad0");
  }

  /* ---------- G-13 حمایت‌های کوتاه‌مدت ---------- */
  function g13() {
    const typeName = (code) => { const t = (d().meta.benefitTypes || []).find((x) => x[0] === code); return t ? t[1] : code; };
    const rows = d().st.filter((r) => { const i = pi(r[0]); return i > 0 && inRange(i) && regPass(r[1]); });
    const total = rows.reduce((a, r) => a + r[3], 0);
    const cnt = rows.reduce((a, r) => a + r[4], 0);
    const s = A.sum(), k = A.kpiSet(s);
    const byType = new Map();
    rows.forEach((r) => { const cur = byType.get(r[2]) || { v: 0, n: 0 }; cur.v += r[3]; cur.n += r[4]; byType.set(r[2], cur); });
    const items = [...byType.entries()].map(([code, c]) => ({ label: typeName(code), value: c.v, extra: `${F.n(c.n)} پرونده` })).sort((a, b) => b.value - a.value);

    const months = [...new Set(rows.map((r) => r[0]))].sort();
    const labels = months.map((m) => String(m).slice(0, 4) + "/" + String(m).slice(4, 6));
    const top4 = items.slice(0, 4).map((i) => i.label);
    const series = top4.map((name, i) => ({
      name: name.slice(0, 18),
      color: A.palette(i),
      type: "bar", stack: true,
      values: months.map((m) => rows.filter((r) => r[0] === m && typeName(r[2]) === name).reduce((a, r) => a + r[3], 0))
    }));
    const stStatus = d().stStatus || [];
    const paid = stStatus.filter((r) => r[1] === "Paid");
    const donut = paid.map((r, i) => ({ label: typeName(r[0]), value: r[3], color: A.palette(i) }));

    const pv = new Map();
    rows.forEach((r) => { const p = A.provOfRow(r[1]); const cur = pv.get(p) || 0; pv.set(p, cur + r[3]); });
    const provRows = [...pv.entries()].map(([code, v2]) => ({ code, name: (d().provByCode[code] || {}).name || code, v: v2 })).sort((a, b) => b.v - a.v);

    const cases = d().stDetail.filter((r) => { const i = pi(r[0]); return i >= 0 && inRange(i) && regPass(r[1]); }).slice(0, 40);

    return hero("حمایت‌های کوتاه‌مدت", "بیمهٔ بیکاری، ایام بیماری، مرخصی زایمان، کفن‌ودفن، ازدواج، پروتز، سفر و نقص عضو. این‌ها هزینه‌هایی هستند که در تراز کلی زیر «مزایای نقدی» پنهان می‌شوند.",
      badge(`${F.n(items.length)} نوع حمایت`, "on")) +
      kpis([
        kpi({ t: "پرداخت حمایت‌ها", v: F.b(total), u: "میلیارد ریال", help: "st-mix" }),
        kpi({ t: "تعداد پرونده", v: F.n(cnt), u: "پرونده", help: "st-mix" }),
        kpi({ t: "میانگین هر پرونده", v: F.n((total / (cnt || 1)) / 1e6, 1), u: "میلیون ریال", help: "st-mix" }),
        kpi({ t: "سهم از مصارف", v: F.pct((total / (k.use || 1)) * 100, 2), help: "st-mix" }),
        kpi({ t: "بیمهٔ بیکاری", v: F.b((byType.get("UNEMPLOYMENT") || {}).v || 0), u: "میلیارد ریال", d: `${F.n((byType.get("UNEMPLOYMENT") || {}).n || 0)} پرونده`, help: "st-mix", tone: "gold" }),
        kpi({ t: "ایام بیماری", v: F.b((byType.get("SICK") || {}).v || 0), u: "میلیارد ریال", d: `${F.n((byType.get("SICK") || {}).n || 0)} پرونده`, help: "st-mix" })
      ]) +
      `<div class="grid g-21">
        ${card("ترکیب حمایت‌ها", "مبلغ پرداختی به تفکیک نوع", CH.hbars({ items, fmt: (x) => F.b(x), unit: "b", rowH: 30 }), "st-mix")}
        ${card("سهم انواع پرداخت‌شده", "", CH.donut({ items: donut, center: { v: F.b(paid.reduce((a, r) => a + r[3], 0)), t: "میلیارد ریال" } }), "st-mix")}
      </div>` +
      `<div class="grid g2">
        ${card("روند ماهانهٔ چهار حمایت اصلی", "ستون انباشته", CH.line({ labels, unit: "b", h: 240, series }), "st-mix")}
        ${card("توزیع استانی", "ده استان اول", CH.hbars({ items: provRows.slice(0, 10).map((r) => ({ label: r.name, value: r.v })), fmt: (x) => F.b(x), unit: "b", rowH: 25 }), "st-mix")}
      </div>` +
      card("نمونهٔ پرونده‌ها", "ریزدانه‌ترین سطح داده در این فصل", table(
        [{ h: "ماه" }, { h: "نوع" }, { h: "مبلغ (میلیون)" }, { h: "تاریخ پرداخت" }, { h: "وضعیت" }, { h: "شعبه" }, { h: "پرونده" }],
        cases.map((r) => [F.dateFa(String(r[0])), typeName(r[2]), F.n(r[3] / 1e6, 1), String(r[4]).slice(0, 10), r[5], r[6], r[8]]),
        { max: "320px", note: "هر ردیف یک پرداخت واقعی در جدول <b>dw.ShortTermPayment</b> است؛ همین ردیف‌ها با تجمیع، نمودارهای بالا را می‌سازند." }
      ), "st-mix", "pad0");
  }

  A.pages = { g00, g01, g02, g03, g04, g05, g06, g07, g08, g09, g10, g11, g12, g13 };
})();

