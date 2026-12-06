/* نمودارهای SVG سبک، بدون کتابخانهٔ بیرونی. همهٔ نمودارها از دادهٔ همان لحظه
   ساخته می‌شوند و اطلاعات هر نقطه در data-tip نگه داشته می‌شود. */
(function () {
  "use strict";
  const APP = window.RasadApp;
  const F = APP.F;
  const C = APP.C;
  const CH = (APP.CH = {});

  const W = 680;
  const nf = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 });

  function nice(min, max, n) {
    if (!Number.isFinite(min) || !Number.isFinite(max)) { min = 0; max = 1; }
    if (min === max) { max = min + 1; }
    const span = max - min;
    const step0 = span / n;
    const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const norm = step0 / mag;
    const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
    const lo = Math.floor(min / step) * step;
    const hi = Math.ceil(max / step) * step;
    const ticks = [];
    for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(6));
    return { lo, hi, ticks };
  }

  function fmtAxis(v, unit) {
    if (unit === "b") return nf.format(v / 1e9);
    if (unit === "k") return nf.format(v / 1e3);
    if (unit === "pct") return nf.format(v) + "٪";
    if (Math.abs(v) >= 1e6) return nf.format(v / 1e6) + "م";
    return nf.format(v);
  }

  function tipAttr(lines) {
    return String(lines).replace(/"/g, "&quot;");
  }

  CH.cardTip = (txt) => '<div class="tip"></div>';

  /* ---------- خطی / ستونی / انباشته ---------- */
  CH.line = function (o) {
    const labels = o.labels || [];
    const series = (o.series || []).filter((s) => s && s.values && s.values.length);
    const h = o.h || 210;
    const L = 10, R = 54, T = 16, B = 26;
    const iw = W - L - R, ih = h - T - B;
    if (!series.length) return '<div class="empty">داده‌ای برای این نمودار نیست.</div>';

    const stack = series.some((s) => s.stack);
    let min = 0, max = 0;
    for (let i = 0; i < labels.length; i++) {
      let pos = 0, neg = 0;
      series.forEach((s) => {
        const v = +s.values[i] || 0;
        if (s.stack && v > 0) pos += v; else if (s.stack && v < 0) neg += v;
        else { max = Math.max(max, v); min = Math.min(min, v); }
      });
      max = Math.max(max, pos); min = Math.min(min, neg);
    }
    if (o.min != null) min = Math.min(min, o.min);
    const t = nice(min, max, 4);
    const y = (v) => T + ih - ((v - t.lo) / (t.hi - t.lo)) * ih;
    const n = Math.max(1, labels.length);
    const step = iw / n;
    const x = (i) => L + step * i + step / 2;

    let g = "";
    t.ticks.forEach((v) => {
      const yy = y(v);
      g += `<line class="grid-l" x1="${L}" x2="${L + iw}" y1="${yy}" y2="${yy}"/>`;
      g += `<text class="axis" x="${L + iw + 6}" y="${yy + 3}" text-anchor="start">${fmtAxis(v, o.unit)}</text>`;
    });
    if (t.lo < 0 && t.hi > 0) g += `<line x1="${L}" x2="${L + iw}" y1="${y(0)}" y2="${y(0)}" stroke="${C.mut}" stroke-opacity=".5"/>`;

    let body = "";
    const bw = o.barWidth ? step * o.barWidth : step * 0.62;
    const bars = series.filter((s) => s.type === "bar");
    const lines = series.filter((s) => s.type !== "bar");
    const grouped = bars.length > 1 && !stack;
    const gw = grouped ? bw / bars.length : bw;

    if (o.area !== false) {
      lines.filter((s) => s.area).forEach((s, si) => {
        let d = "";
        s.values.forEach((v, i) => { d += (i ? "L" : "M") + x(i).toFixed(1) + " " + y(+v || 0).toFixed(1); });
        d += `L${x(s.values.length - 1).toFixed(1)} ${y(0)}L${x(0).toFixed(1)} ${y(0)}Z`;
        body += `<path class="area" d="${d}" fill="${s.color || C.teal}"/>`;
      });
    }

    if (stack) {
      const posB = new Array(n).fill(0);
      const negB = new Array(n).fill(0);
      bars.forEach((s) => {
        let d = "";
        for (let i = 0; i < n; i++) {
          const v = +s.values[i] || 0;
          if (!v) continue;
          const base = v > 0 ? posB[i] : negB[i];
          const y0 = y(base), y1 = y(base + v);
          d += `<rect class="bar" x="${(x(i) - bw / 2).toFixed(1)}" y="${Math.min(y0, y1).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, Math.abs(y1 - y0)).toFixed(1)}" fill="${s.color}" rx="1.5"/>`;
          if (v > 0) posB[i] += v; else negB[i] += v;
        }
        body += d;
      });
    } else {
      bars.forEach((s, bi) => {
        let d = "";
        for (let i = 0; i < n; i++) {
          const v = +s.values[i] || 0;
          if (!v) continue;
          const xx = grouped ? x(i) - bw / 2 + bi * gw : x(i) - bw / 2;
          const y0 = y(0), y1 = y(v);
          d += `<rect class="bar" x="${xx.toFixed(1)}" y="${Math.min(y0, y1).toFixed(1)}" width="${(gw - (grouped ? 1.5 : 0)).toFixed(1)}" height="${Math.max(1, Math.abs(y1 - y0)).toFixed(1)}" fill="${s.color}" rx="2"/>`;
        }
        body += d;
      });
    }

    lines.forEach((s) => {
      let d = "";
      s.values.forEach((v, i) => { d += (i ? "L" : "M") + x(i).toFixed(1) + " " + y(+v || 0).toFixed(1); });
      body += `<path class="ln" d="${d}" stroke="${s.color || C.teal}"${s.dash ? ' stroke-dasharray="5 4"' : ""}/>`;
      if (o.dots && n <= 40) {
        s.values.forEach((v, i) => { body += `<circle class="dot" cx="${x(i).toFixed(1)}" cy="${y(+v || 0).toFixed(1)}" fill="${s.color || C.teal}"/>`; });
      }
    });

    const every = Math.max(1, Math.ceil(n / (o.xTicks || 7)));
    let xt = "";
    for (let i = 0; i < n; i++) {
      if (i % every) continue;
      xt += `<text class="axis" x="${x(i).toFixed(1)}" y="${h - 8}" text-anchor="middle">${labels[i]}</text>`;
    }

    let hits = "";
    for (let i = 0; i < n; i++) {
      const lines2 = [labels[i]].concat(series.map((s) => `${s.name}: ${o.tipFmt ? o.tipFmt(s.values[i], s) : fmtAxis(+s.values[i] || 0, o.unit)}`));
      hits += `<rect x="${(x(i) - step / 2).toFixed(1)}" y="${T}" width="${step.toFixed(1)}" height="${ih}" fill="transparent" data-tip="${tipAttr(lines2.join("\n"))}"/>`;
      if (o.marker && o.marker[i]) hits += `<line x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${T + ih}" stroke="${C.mut}" stroke-dasharray="3 4" stroke-opacity=".6"/>`;
    }

    const svg = `<svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${o.aria || "نمودار"}">${g}${body}${xt}${hits}</svg>`;
    return `<div class="plot">${svg}<div class="tip"></div></div>` + CH.legend(series, o.unit);
  };

  CH.legend = function (series, unit) {
    const items = (series || []).filter((s) => s && s.name);
    if (!items.length) return "";
    return `<div class="legend">${items.map((s) => `<span><i style="background:${s.color}"></i>${F.esc(s.name)}</span>`).join("")}${unit === "b" ? '<span class="mut">واحد: میلیارد ریال</span>' : ""}</div>`;
  };

  /* ---------- ستونی افقی ---------- */
  CH.hbars = function (o) {
    const items = (o.items || []).filter((i) => Number.isFinite(+i.value));
    if (!items.length) return '<div class="empty">داده‌ای نیست.</div>';
    const maxAbs = Math.max(...items.map((i) => Math.abs(i.value)), 1);
    const rowH = o.rowH || 26;
    const h = items.length * rowH + 8;
    const labelW = o.labelW || 132;
    const valW = 62;
    const iw = W - labelW - valW - 24;
    let out = "";
    items.forEach((it, i) => {
      const y = i * rowH + 5;
      const w = Math.max(2, (Math.abs(it.value) / maxAbs) * iw);
      const col = it.color || (it.value < 0 ? C.bad : C.teal);
      out += `<g data-tip="${tipAttr(it.label + "\n" + (o.fmt ? o.fmt(it.value) : fmtAxis(it.value, o.unit)) + (it.extra ? "\n" + it.extra : ""))}">`;
      out += `<text x="${W - 6}" y="${y + 13}" text-anchor="end" font-size="10.5" fill="${C.ink}">${F.esc(it.label)}</text>`;
      out += `<rect x="${W - labelW - w}" y="${y + 3}" width="${w.toFixed(1)}" height="${rowH - 12}" rx="3" fill="${col}" opacity="${it.dim ? .45 : .9}"/>`;
      out += `<text x="${W - labelW - w - 6}" y="${y + 13}" text-anchor="start" font-size="10" fill="${C.mut}">${o.fmt ? o.fmt(it.value) : fmtAxis(it.value, o.unit)}</text>`;
      out += "</g>";
    });
    return `<div class="plot"><svg viewBox="0 0 ${W} ${h}" role="img">${out}</svg><div class="tip"></div></div>`;
  };

  /* ---------- آبشاری ---------- */
  CH.waterfall = function (o) {
    const items = o.items || [];
    if (!items.length) return '<div class="empty">داده‌ای نیست.</div>';
    const h = o.h || 250, L = 8, R = 8, T = 22, B = 46;
    const iw = W - L - R, ih = h - T - B;
    let cum = 0;
    const pts = items.map((it) => {
      let from = cum, to;
      if (it.type === "total") { to = it.value; from = 0; cum = it.value; }
      else if (it.type === "sub") { to = cum - Math.abs(it.value); from = cum; cum = to; }
      else if (it.type === "start") { from = 0; to = it.value; cum = it.value; }
      else { to = cum + it.value; from = cum; cum = to; }
      return { ...it, from, to };
    });
    const lo = Math.min(0, ...pts.map((p) => Math.min(p.from, p.to)));
    const hi = Math.max(0, ...pts.map((p) => Math.max(p.from, p.to)));
    const y = (v) => T + ih - ((v - lo) / (hi - lo || 1)) * ih;
    const step = iw / pts.length;
    const bw = Math.min(64, step * 0.58);
    let out = "";
    [lo, (lo + hi) / 2, hi].forEach((v) => {
      out += `<line class="grid-l" x1="${L}" x2="${L + iw}" y1="${y(v)}" y2="${y(v)}"/>`;
      out += `<text class="axis" x="${L + iw + 4}" y="${y(v) + 3}" text-anchor="start">${fmtAxis(v, o.unit)}</text>`;
    });
    pts.forEach((p, i) => {
      const cx = L + step * i + step / 2;
      const col = p.type === "total" ? C.blue : p.type === "sub" ? C.bad : p.type === "start" ? C.gold : C.teal;
      const y0 = y(p.from), y1 = y(p.to);
      out += `<g data-tip="${tipAttr(p.label + "\n" + fmtAxis(p.value, o.unit) + "\nمانده: " + fmtAxis(p.to, o.unit))}">`;
      out += `<rect class="bar" x="${(cx - bw / 2).toFixed(1)}" y="${Math.min(y0, y1).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2, Math.abs(y1 - y0)).toFixed(1)}" fill="${col}" rx="3"/>`;
      out += `<text class="wf-v" x="${cx}" y="${(Math.min(y0, y1) - 5).toFixed(1)}" text-anchor="middle">${fmtAxis(p.value, o.unit)}</text>`;
      out += `<text class="wf-l" x="${cx}" y="${h - 26}" text-anchor="middle">${F.esc(p.short || p.label)}</text>`;
      out += "</g>";
      if (i < pts.length - 1) {
        const nextCx = L + step * (i + 1) + step / 2;
        out += `<line x1="${cx}" x2="${nextCx}" y1="${y1}" y2="${y1}" stroke="${C.grey}" stroke-dasharray="3 3" stroke-width="1"/>`;
      }
    });
    return `<div class="plot"><svg viewBox="0 0 ${W} ${h}" role="img">${out}</svg><div class="tip"></div></div>` +
      `<div class="legend"><span><i style="background:${C.gold}"></i>نقطهٔ شروع</span><span><i style="background:${C.teal}"></i>افزایش</span><span><i style="background:${C.bad}"></i>کاهش</span><span><i style="background:${C.blue}"></i>مانده</span></div>`;
  };

  /* ---------- دونات ---------- */
  CH.donut = function (o) {
    const items = (o.items || []).filter((i) => i.value > 0);
    const total = items.reduce((a, b) => a + b.value, 0);
    if (!total) return '<div class="empty">داده‌ای نیست.</div>';
    const R0 = 62, R1 = 44, CX = 90, CY = 90;
    let a0 = -Math.PI / 2, out = "";
    items.forEach((it, i) => {
      const ang = (it.value / total) * Math.PI * 2;
      const a1 = a0 + ang;
      const large = ang > Math.PI ? 1 : 0;
      const p = (r, a) => [CX + r * Math.cos(a), CY + r * Math.sin(a)];
      const [x0, y0] = p(R0, a0), [x1, y1] = p(R0, a1);
      const [x2, y2] = p(R1, a1), [x3, y3] = p(R1, a0);
      const col = it.color || APP.palette(i);
      out += `<g data-tip="${tipAttr(it.label + "\n" + F.b(it.value) + " میلیارد ریال\n" + F.pct(100 * it.value / total))}">`;
      out += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)}A${R0} ${R0} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}A${R1} ${R1} 0 ${large} 0 ${x3.toFixed(1)} ${y3.toFixed(1)}Z" fill="${col}" stroke="#fff" stroke-width="1.6"/>`;
      out += "</g>";
      a0 = a1;
    });
    const center = o.center || {};
    out += `<text x="${CX}" y="${CY - 4}" text-anchor="middle" font-size="15" font-weight="700" fill="${C.ink}">${center.v || F.b(total)}</text>`;
    out += `<text x="${CX}" y="${CY + 12}" text-anchor="middle" font-size="9.5" fill="${C.mut}">${center.t || "میلیارد ریال"}</text>`;
    const legend = `<div style="display:grid;gap:4px;align-content:center;font-size:10.5px">${items.map((it, i) => `<div style="display:flex;align-items:center;gap:5px"><i style="width:8px;height:8px;border-radius:2px;background:${it.color || APP.palette(i)};display:inline-block"></i><span style="flex:1">${F.esc(it.label)}</span><b style="font-variant-numeric:tabular-nums">${F.pct(100 * it.value / total, 0)}</b></div>`).join("")}</div>`;
    return `<div class="plot" style="display:grid;grid-template-columns:180px minmax(0,1fr);gap:8px;align-items:center"><svg viewBox="0 0 180 180" role="img" style="max-width:180px">${out}</svg>${legend}<div class="tip"></div></div>`;
  };

  /* ---------- قیف ---------- */
  CH.funnel = function (o) {
    const items = o.items || [];
    if (!items.length) return '<div class="empty">داده‌ای نیست.</div>';
    const top = items[0].value || 1;
    return `<div class="funnel">${items.map((it, i) => {
      const w = Math.max(8, (it.value / top) * 100);
      const prev = i ? items[i - 1].value : null;
      const conv = prev ? 100 * it.value / prev : 100;
      return `<div class="fn" data-tip="${tipAttr(it.label + "\n" + F.b(it.value) + " میلیارد ریال\nنسبت به مرحلهٔ قبل: " + F.pct(conv))}">
        <div class="fn-b" style="width:${w}%;background:${it.color || `linear-gradient(90deg,${C.teal},${C.teal2})`}">${F.esc(it.label)}</div>
        <div class="fn-v">${F.b(it.value)}</div>
        <div class="fn-s"><i style="width:${Math.min(100, conv).toFixed(1)}%"></i></div>
      </div>`;
    }).join("")}</div>`;
  };

  /* ---------- هرم سنی ---------- */
  CH.pyramid = function (o) {
    const bands = o.bands || [], male = o.male || [], female = o.female || [];
    if (!bands.length) return '<div class="empty">داده‌ای نیست.</div>';
    const max = Math.max(...male, ...female, 1);
    const rowH = 26, h = bands.length * rowH + 20, mid = W / 2;
    let out = "";
    bands.forEach((b, i) => {
      const y = 10 + i * rowH;
      const mw = (male[i] / max) * (mid - 60);
      const fw = (female[i] / max) * (mid - 60);
      out += `<g data-tip="${tipAttr(b + "\nمرد: " + F.n(male[i]) + "\nزن: " + F.n(female[i]))}">`;
      out += `<rect x="${mid + 6}" y="${y}" width="${mw.toFixed(1)}" height="${rowH - 9}" rx="2" fill="${C.blue}" opacity=".85"/>`;
      out += `<rect x="${(mid - 6 - fw).toFixed(1)}" y="${y}" width="${fw.toFixed(1)}" height="${rowH - 9}" rx="2" fill="${C.gold}" opacity=".85"/>`;
      out += `<text x="${mid}" y="${y + 13}" text-anchor="middle" font-size="9.5" fill="${C.mut}">${F.esc(b)}</text>`;
      out += "</g>";
    });
    out += `<text x="${mid + 20}" y="${h - 4}" font-size="9.5" fill="${C.blue}">مرد</text><text x="${mid - 20}" y="${h - 4}" font-size="9.5" fill="${C.gold}" text-anchor="end">زن</text>`;
    return `<div class="plot"><svg viewBox="0 0 ${W} ${h}" role="img">${out}</svg><div class="tip"></div></div>`;
  };

  /* ---------- پراکندگی ---------- */
  CH.scatter = function (o) {
    const pts = o.points || [];
    if (!pts.length) return '<div class="empty">داده‌ای نیست.</div>';
    const h = o.h || 260, L = 46, R = 54, T = 16, B = 34;
    const iw = W - L - R, ih = h - T - B;
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    const tx = nice(Math.min(0, ...xs), Math.max(...xs), 4);
    const ty = nice(Math.min(0, ...ys), Math.max(...ys), 4);
    const px = (v) => L + ((v - tx.lo) / (tx.hi - tx.lo || 1)) * iw;
    const py = (v) => T + ih - ((v - ty.lo) / (ty.hi - ty.lo || 1)) * ih;
    let out = "";
    ty.ticks.forEach((v) => {
      out += `<line class="grid-l" x1="${L}" x2="${L + iw}" y1="${py(v)}" y2="${py(v)}"/>`;
      out += `<text class="axis" x="${L + iw + 5}" y="${py(v) + 3}">${fmtAxis(v, o.unit)}</text>`;
    });
    if (o.diag) out += `<line x1="${px(tx.lo)}" y1="${py(ty.lo)}" x2="${px(tx.hi)}" y2="${py(ty.hi)}" stroke="${C.grey}" stroke-dasharray="4 4"/>`;
    pts.forEach((p, i) => {
      out += `<g data-tip="${tipAttr(p.label + "\n" + o.xName + ": " + fmtAxis(p.x, o.unit) + "\n" + o.yName + ": " + fmtAxis(p.y, o.unit))}">
        <circle cx="${px(p.x).toFixed(1)}" cy="${py(p.y).toFixed(1)}" r="${p.r || 6}" fill="${p.color || APP.palette(i)}" opacity=".8" stroke="#fff" stroke-width="1.2"/>
        <text x="${px(p.x).toFixed(1)}" y="${(py(p.y) - 9).toFixed(1)}" text-anchor="middle" font-size="8.6" fill="${C.mut}">${F.esc(p.short || p.label)}</text></g>`;
    });
    out += `<text class="axis" x="${L + iw / 2}" y="${h - 8}" text-anchor="middle">${F.esc(o.xName || "")}</text>`;
    return `<div class="plot"><svg viewBox="0 0 ${W} ${h}" role="img">${out}</svg><div class="tip"></div></div>`;
  };

  /* ---------- نقشهٔ استان‌ها ---------- */
  CH.map = function (o) {
    const MAP = window.RASAD_MAP;
    if (!MAP) return '<div class="empty">نقشه بارگذاری نشد.</div>';
    const vals = o.values || {};
    const list = Object.values(vals).filter((v) => Number.isFinite(v));
    const lo = Math.min(0, ...list), hi = Math.max(...list, 1);
    const colorFor = (v) => {
      if (!Number.isFinite(v) || v === 0) return "#dfeaec";
      const t = Math.max(0, Math.min(1, (v - Math.min(0, lo)) / (hi - Math.min(0, lo) || 1)));
      if (v < 0) return "#c98f7f";
      // teal ramp
      const stops = [[0.0, "#d9eeea"], [0.35, "#93ccc2"], [0.65, "#38a093"], [1, "#0a6b64"]];
      let a = stops[0], b = stops[stops.length - 1];
      for (let i = 0; i < stops.length - 1; i++) if (t >= stops[i][0] && t <= stops[i + 1][0]) { a = stops[i]; b = stops[i + 1]; }
      const k = (t - a[0]) / (b[0] - a[0] || 1);
      const hex = (h) => [1, 3, 5].map((p) => parseInt(h.slice(p, p + 2), 16));
      const ca = hex(a[1]), cb = hex(b[1]);
      const mix = ca.map((v2, i) => Math.round(v2 + (cb[i] - v2) * k));
      return `rgb(${mix.join(",")})`;
    };
    let out = "";
    MAP.shapes.forEach((s) => {
      const v = vals[s.n];
      const has = Number.isFinite(v);
      const sel = o.selected === s.n ? " sel" : "";
      out += `<g data-map="${F.esc(s.n)}" data-tip="${tipAttr((o.labelFor ? o.labelFor(s.n) : s.n) + "\n" + (has ? (o.fmt ? o.fmt(v) : F.b(v)) : "بدون داده"))}">`;
      out += `<path d="${s.d}" fill="${has ? colorFor(v) : "#e6eef0"}" class="${has ? "" : "nodata"}${sel}" tabindex="0" role="button" aria-label="${F.esc(s.n)}"/>`;
      out += "</g>";
    });
    (o.labels === false ? [] : MAP.shapes).forEach((s) => {
      if (!s.c) return;
      if (o.labelFor && !Number.isFinite(vals[s.n])) return;
      out += `<text class="mname" x="${s.c[0]}" y="${s.c[1]}">${F.esc(o.labelFor ? String(o.labelFor(s.n)).split(" ")[0] : "")}</text>`;
    });
    return `<div class="plot map"><svg viewBox="0 0 ${MAP.w} ${MAP.h}" role="img" aria-label="نقشهٔ استان‌ها">${out}<div class="tip"></div></svg></div>`;
  };

  CH.spark = function (vals, color) {
    const w = 90, h = 24;
    const max = Math.max(...vals, 1), min = Math.min(...vals, 0);
    const x = (i) => (i / Math.max(1, vals.length - 1)) * w;
    const y = (v) => h - 2 - ((v - min) / (max - min || 1)) * (h - 4);
    let d = "";
    vals.forEach((v, i) => (d += (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1)));
    return `<svg viewBox="0 0 ${w} ${h}" style="width:90px;height:24px" aria-hidden="true"><path d="${d}" fill="none" stroke="${color || C.teal}" stroke-width="1.6"/></svg>`;
  };

  /* ---------- راهنمای تعاملی ---------- */
  document.addEventListener("mousemove", (e) => {
    const el = e.target.closest("[data-tip]");
    const plot = e.target.closest(".plot");
    if (!plot) return;
    const tip = plot.querySelector(".tip");
    if (!tip) return;
    if (!el) { tip.classList.remove("on"); return; }
    const r = plot.getBoundingClientRect();
    tip.innerHTML = F.esc(el.getAttribute("data-tip")).replace(/\n/g, "<br>");
    tip.style.left = Math.max(40, Math.min(r.width - 40, e.clientX - r.left)) + "px";
    tip.style.top = Math.max(10, e.clientY - r.top - 6) + "px";
    tip.classList.add("on");
  });
  document.addEventListener("mouseleave", () => {
    document.querySelectorAll(".tip.on").forEach((t) => t.classList.remove("on"));
  });
  document.addEventListener("touchstart", (e) => {
    const el = e.target.closest("[data-tip]");
    const plot = e.target.closest(".plot");
    if (!plot || !el) return;
    const tip = plot.querySelector(".tip");
    if (!tip) return;
    const r = plot.getBoundingClientRect();
    tip.innerHTML = F.esc(el.getAttribute("data-tip")).replace(/\n/g, "<br>");
    tip.style.left = Math.max(40, Math.min(r.width - 40, e.touches[0].clientX - r.left)) + "px";
    tip.style.top = Math.max(10, e.touches[0].clientY - r.top - 6) + "px";
    tip.classList.add("on");
  }, { passive: true });

  CH.fmtAxis = fmtAxis;
})();
