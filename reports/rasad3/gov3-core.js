/* هستهٔ داشبورد رصد ۳: بارگذاری بستهٔ داده، وضعیت فیلترها، تجمیع و قالب‌بندی.
   داده از انبار SS_GOV_DW_1 استخراج و به gov3.json.gz تبدیل شده است؛ در مرورگر
   هیچ اتصال مستقیمی به SQL برقرار نمی‌شود. */
(function () {
  "use strict";

  const APP = (window.RasadApp = window.RasadApp || {});

  /* ---------- قالب‌بندی ---------- */
  const nf0n = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0, useGrouping: false });
  const nf0 = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 });

  const F = {
    n: (v, d) => (!Number.isFinite(+v) ? "—" : (d === 1 ? nf1 : d === 2 ? nf2 : nf0).format(+v)),
    plain: (v) => (!Number.isFinite(+v) ? "—" : nf0n.format(+v)),
    b: (v) => (!Number.isFinite(+v) ? "—" : nf1.format(+v / 1e9)),
    b0: (v) => (!Number.isFinite(+v) ? "—" : nf0.format(Math.round(+v / 1e9))),
    pct: (v, d) => (!Number.isFinite(+v) ? "—" : (d === 0 ? nf0 : nf1).format(+v) + "٪"),
    signed: (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + nf1.format(Math.abs(+v || 0)),
    billion: (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + nf1.format(Math.abs(+v || 0) / 1e9) + " میلیارد",
    date: (p) => (p ? p.slice(0, 4) + "/" + p.slice(4, 6) : "—"),
    dateFa: (p) => (p ? F.plain(+p.slice(0, 4)) + "/" + F.plain(+p.slice(4, 6)) : "—"),
    esc: (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))
  };
  APP.F = F;

  /* ---------- پالت ---------- */
  const C = {
    ink: "#122c33", mut: "#5b737a", teal: "#0b7d78", teal2: "#3aa79b", teal3: "#8fc9bf",
    gold: "#b8862f", gold2: "#e2b866", bad: "#a84633", bad2: "#d0846f",
    blue: "#3f6f9e", blue2: "#7ea6c9", green: "#1b7a5e", grey: "#9badb2", grey2: "#cbd7dc"
  };
  APP.C = C;
  const PALETTE = [C.teal, C.gold, C.blue, C.bad, C.teal2, C.blue2, C.gold2, C.green, C.bad2, C.teal3, C.grey, "#6b5b95"];
  APP.palette = (i) => PALETTE[i % PALETTE.length];

  /* ---------- وضعیت ---------- */
  const S = (APP.state = {
    loaded: false,
    chapter: "g00",
    from: 0,
    to: 0,
    prov: "all",
    plan: "all",
    basis: "book",
    selProv: null,
    selPlan: null,
    periodMode: "actual",
    extra: {}
  });
  APP.S = S;

  /* ---------- بارگذاری ---------- */
  APP.load = function () {
    const bar = document.getElementById("bootBar");
    const steps = [...document.querySelectorAll("#bootSteps span")];
    const mark = (i) => steps.forEach((s, k) => s.classList.toggle("on", k <= i));
    const setP = (p) => { if (bar) bar.style.width = Math.round(p * 100) + "%"; };
    setP(0.08); mark(0);
    return fetch("/dashboard_3/report/gov3.json.gz", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error("پاسخ بستهٔ داده: " + r.status);
        return r.arrayBuffer();
      })
      .then((buf) => {
        setP(0.45);
        let text = new TextDecoder().decode(buf);
        if (text.trim().slice(0, 1) !== "{") {
          if (typeof DecompressionStream !== "function") throw new Error("مرورگر از بازگشایی gzip پشتیبانی نمی‌کند.");
          const ds = new DecompressionStream("gzip");
          return new Response(new Blob([buf]).stream().pipeThrough(ds)).text();
        }
        return text;
      })
      .then((text) => {
        const data = JSON.parse(text);
        APP.data = data;
        build(data);
        setP(0.72); mark(1);
        return data;
      });
  };

  /* ---------- ساخت نمایه‌ها ---------- */
  function build(d) {
    d.M = d.meta.metrics;
    d.ix = {};
    d.M.forEach((m, i) => (d.ix[m] = i));
    d.pIdx = {};
    d.P.forEach((p, i) => (d.pIdx[p] = i));
    d.pLabel = d.P.map((p) => String(p).slice(0, 4) + "/" + String(p).slice(4, 6));
    d.regById = {};
    d.meta.regions.forEach((r) => (d.regById[r[0]] = { key: r[0], prov: r[1], branch: r[2], code: r[3] }));
    d.provByCode = {};
    d.meta.provinces.forEach((p) => (d.provByCode[p[0]] = { code: p[0], name: p[1], map: p[2] }));
    d.planById = {};
    d.meta.plans.forEach((p) => (d.planById[p[0]] = { key: p[0], name: p[1], group: p[2], funding: p[3] }));
    d.regStatsByProv = {};
    (d.meta.regStats || []).forEach((r) => (d.regStatsByProv[r[0]] = { branches: r[1], members: r[2], parties: r[3] }));
    // فهرست دوره‌های واقعی
    const actual = [];
    d.PFlag.forEach((f, i) => { if (f === 1) actual.push(i); });
    d.actualRange = actual.length ? [actual[0], actual[actual.length - 1]] : [0, d.P.length - 1];
    d.actualCount = actual.length;
    S.from = d.actualRange[0];
    S.to = d.actualRange[1];
    S.loaded = true;
  }

  APP.periodKey = (i) => APP.data.P[i];
  APP.periodLabel = (i) => APP.data.pLabel[i];
  APP.periodsInRange = function () {
    const out = [];
    for (let i = S.from; i <= S.to; i++) out.push(i);
    return out;
  };

  /* ---------- فیلتر ---------- */
  APP.provOfRow = function (regionKey) {
    const r = APP.data.regById[regionKey];
    return r ? r.prov : null;
  };

  APP.provMatch = function (code) {
    if (S.prov === "all") return true;
    const pc = APP.data.provByCode[code];
    if (S.prov === "00") return code === "00";
    if (S.prov.indexOf("map:") === 0) return !!pc && pc.map === S.prov.slice(4);
    return code === S.prov;
  };

  APP.rowPass = function (pIdx, regionKey, planKey) {
    if (pIdx < S.from || pIdx > S.to) return false;
    if (S.plan !== "all" && String(planKey) !== String(S.plan)) return false;
    if (S.prov !== "all") {
      const p = APP.provOfRow(regionKey);
      if (!APP.provMatch(p)) return false;
    }
    return true;
  };

  /* ---------- تجمیع ---------- */
  const ZERO = () => new Array(APP.data.M.length).fill(0);

  APP.sum = function () {
    const d = APP.data, out = ZERO();
    for (const row of d.C) {
      const pi = d.pIdx[row[0]];
      if (pi === undefined) continue;
      if (!APP.rowPass(pi, row[1], row[2])) continue;
      const v = row[3];
      for (let i = 0; i < out.length; i++) if (v[i]) out[i] += v[i];
    }
    // مصرف‌کننده‌ها هم با اندیس و هم با نام شاخص به این نتیجه نگاه می‌کنند.
    d.M.forEach((m, i) => { out[m] = out[i]; });
    return out;
  };

  APP.byPeriod = function (metric) {
    const d = APP.data, mi = d.ix[metric];
    const out = new Array(d.P.length).fill(0);
    if (mi === undefined) return out;
    for (const row of d.C) {
      const pi = d.pIdx[row[0]];
      if (pi === undefined) continue;
      if (!APP.rowPass(pi, row[1], row[2])) continue;
      const v = row[3][mi];
      if (v) out[pi] += v;
    }
    return out;
  };

  APP.byPeriodMulti = function (metrics) {
    return metrics.map((m) => APP.byPeriod(m));
  };

  APP.groupBy = function (keyFn, metric) {
    const d = APP.data, mi = d.ix[metric];
    const m = new Map();
    for (const row of d.C) {
      const pi = d.pIdx[row[0]];
      if (pi === undefined) continue;
      if (!APP.rowPass(pi, row[1], row[2])) continue;
      const k = keyFn(row, pi);
      if (k == null) continue;
      m.set(k, (m.get(k) || 0) + (row[3][mi] || 0));
    }
    return m;
  };

  APP.groupByMany = function (keyFn, metrics) {
    const d = APP.data, ix = metrics.map((m) => d.ix[m]);
    const m = new Map();
    for (const row of d.C) {
      const pi = d.pIdx[row[0]];
      if (pi === undefined) continue;
      if (!APP.rowPass(pi, row[1], row[2])) continue;
      const k = keyFn(row, pi);
      if (k == null) continue;
      let a = m.get(k);
      if (!a) { a = new Array(metrics.length).fill(0); m.set(k, a); }
      for (let i = 0; i < ix.length; i++) a[i] += row[3][ix[i]] || 0;
    }
    return m;
  };

  /* ---------- مقادیر مشتق ---------- */
  const MIX = {
    res: (s) => s.resPremBook + s.resGovBook + s.resInvBook,
    use: (s) => s.usePensionBook + s.useTreatBook + s.useCashBenBook + s.useAdminBook + s.useInvestBook,
    bal: (s) => MIX.res(s) - MIX.use(s)
  };
  APP.MIX = MIX;

  APP.kpiSet = function (s) {
    const b = S.basis === "cash";
    const pick = (book, cash) => (b ? cash : book);
    const res = MIX.res(s);
    const use = MIX.use(s);
    const months = Math.max(1, S.to - S.from + 1);
    const avgOut = use / months;
    return {
      res, use, bal: res - use,
      prem: pick(s.resPremBook, s.resPremCash),
      gov: pick(s.resGovBook, s.resGovCash),
      inv: pick(s.resInvBook, s.resInvCash),
      pension: pick(s.usePensionBook, s.usePensionCash),
      treat: pick(s.useTreatBook, s.useTreatCash),
      cashBen: pick(s.useCashBenBook, s.useCashBenCash),
      admin: pick(s.useAdminBook, s.useAdminCash),
      invest: pick(s.useInvestBook, s.useInvestCash),
      st: s.stPaid,
      avgOut,
      premGap: s.premExpected - s.premCollected,
      govGap: s.claimCalc - s.claimPaid
    };
  };

  /* ---------- جمعیت ---------- */
  APP.popSum = function () {
    const d = APP.data;
    const pi0 = d.P[S.from], pi1 = d.P[S.to];
    const acc = { insured: 0, pensioners: 0, dependents: 0, contributors: 0, employers: 0, entrants: 0, exits: 0 };
    // جمعیت «موجودی» است، نه جریان؛ جمع‌زدن همهٔ ماه‌ها عدد را چند برابر می‌کند.
    // پس موجودی از آخرین ماه محدوده خوانده می‌شود و فقط ورودی/خروجی (جریان) جمع می‌شود.
    let last = null;
    for (const r of d.pop) {
      const p = r[0];
      if (p < pi0 || p > pi1) continue;
      if (!APP.provMatch(r[1])) continue;
      if (last === null || p > last) last = p;
    }
    for (const r of d.pop) {
      const p = r[0];
      if (p < pi0 || p > pi1) continue;
      if (!APP.provMatch(r[1])) continue;
      if (p === last) {
        acc.insured += r[2]; acc.pensioners += r[3]; acc.dependents += r[4];
        acc.contributors += r[5]; acc.employers += r[6];
      }
      acc.entrants += r[7]; acc.exits += r[8];
    }
    return acc;
  };

  APP.popSeries = function () {
    const d = APP.data;
    const out = { insured: [], pensioners: [], dependents: [], contributors: [], employers: [] };
    const size = d.P.length;
    Object.keys(out).forEach((k) => (out[k] = new Array(size).fill(0)));
    const map = { insured: 2, pensioners: 3, dependents: 4, contributors: 5, employers: 6 };
    for (const r of d.pop) {
      if (!APP.provMatch(r[1])) continue;
      const pi = d.pIdx[r[0]];
      if (pi === undefined) continue;
      for (const k in map) out[k][pi] += r[map[k]];
    }
    return out;
  };

  /* ---------- ساختار ---------- */
  APP.el = (sel) => document.querySelector(sel);
  APP.h = (s) => String(s == null ? "" : s);
  APP.n = (v, d) => F.n(v, d);
  APP.bb = (v) => F.b(v);
  APP.color = (i) => APP.palette(i);

  APP.chapterMeta = [
    { id: "g00", num: "G-00", title: "نمای کلان" },
    { id: "g01", num: "G-01", title: "تراز منابع و مصارف" },
    { id: "g02", num: "G-02", title: "نقدینگی" },
    { id: "g03", num: "G-03", title: "طرح‌ها و پایداری" },
    { id: "g04", num: "G-04", title: "جغرافیا و شعب" },
    { id: "g05", num: "G-05", title: "حق‌بیمه و وصول" },
    { id: "g06", num: "G-06", title: "درمان" },
    { id: "g07", num: "G-07", title: "مستمری و جمعیت" },
    { id: "g08", num: "G-08", title: "تعهدات دولت" },
    { id: "g09", num: "G-09", title: "بودجه و پیش‌بینی" },
    { id: "g10", num: "G-10", title: "شرکت‌ها" },
    { id: "g11", num: "G-11", title: "ریسک و سناریو" },
    { id: "g12", num: "G-12", title: "کیفیت داده" },
    { id: "g13", num: "G-13", title: "حمایت‌های کوتاه‌مدت" }
  ];
})();

