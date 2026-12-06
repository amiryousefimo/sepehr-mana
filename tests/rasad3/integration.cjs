/* آزمون یکپارچگی: بستهٔ gov3.json باید با تجمیع مستقیم SS_GOV_DW_1 بخواند. */
const fs = require("fs"), zlib = require("zlib"), path = require("path");
const root = path.resolve(__dirname, "../../reports/rasad3");
const sq = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../tmp/sql-totals.json"), "utf8").replace(/^\uFEFF/, ""));
const d = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, "gov3.json.gz"))).toString("utf8"));
const ix = {}; d.meta.metrics.forEach((m, i) => (ix[m] = i));
const S = (m) => d.C.reduce((a, r) => a + r[3][ix[m]], 0);
let pass = 0, fail = 0;
const eq = (a, b, tol, m) => {
  const diff = Math.abs(a - b);
  if (diff <= tol) { pass++; console.log("  ✓ " + m + "  (" + Math.round(a) + ")"); }
  else { fail++; console.log("  ✗ " + m + "  بسته=" + Math.round(a) + "  پایگاه=" + Math.round(b)); }
};
const rel = (a) => Math.max(1, Math.abs(a) * 1e-6);

console.log("آزمون یکپارچگی بستهٔ رصد ۳ با انبار SS_GOV_DW_1");
eq(S("resPremBook") + S("resGovBook") + S("resInvBook"), sq.ledgerRes, 1000, "جمع منابع از dw.Ledger برابر است");
eq(S("usePensionBook") + S("useTreatBook") + S("useCashBenBook") + S("useAdminBook") + S("useInvestBook"), sq.ledgerUse, 1000, "جمع مصارف از dw.Ledger برابر است");
eq(S("premExpected"), sq.premExpected, 1000, "انتظار حق‌بیمه با dw.Premium می‌خواند");
eq(S("premCollected"), sq.premCollected, 1000, "وصول حق‌بیمه با dw.Premium می‌خواند");
eq(S("claimCalc"), sq.claimCalc, 1000, "محاسبهٔ مطالبات با dw.Claim می‌خواند");
eq(S("claimPaid"), sq.claimPaid, 1000, "پرداخت مطالبات با dw.Claim می‌خواند");
eq(S("stCount"), sq.stCount, 0, "شمار رخدادهای حمایت کوتاه‌مدت با dw.ShortTermPayment برابر است");
eq(S("stPaid"), sq.stPaid, 1000, "مبلغ حمایت‌های پرداخت‌شده برابر است");
eq(d.q.reduce((a, r) => a + r[4], 0), sq.qualityRows, 0, "شمار ایرادهای کیفیت داده برابر است");

const lastPk = sq.lastPeriod;
eq(d.cash.filter((r) => r[0] === lastPk).reduce((a, r) => a + r[5], 0), sq.cashClosing, 1000, "ماندهٔ نقدی دورهٔ آخر با dw.Cash می‌خواند");
const popLast = d.pop.filter((r) => r[0] === lastPk);
eq(popLast.reduce((a, r) => a + r[2], 0), sq.popInsured, 0, "جمعیت بیمه‌شدهٔ دورهٔ آخر با dw.PopulationStat برابر است");
eq(popLast.reduce((a, r) => a + r[3], 0), sq.popPensioners, 0, "مستمری‌بگیران دورهٔ آخر برابر است");
eq(popLast.reduce((a, r) => a + r[4], 0), sq.popDependents, 0, "افراد تبعی دورهٔ آخر برابر است");
eq(d.budAcc.filter((r) => r[2] === "مصرف").reduce((a, r) => a + r[5], 0), sq.budgetActualUse, 1000, "عملکرد بودجهٔ مصارف با dw.Budget (نسخهٔ مصوب) می‌خواند");
eq(d.co.reduce((a, r) => a + r[5], 0), sq.companyRevenue, 1000, "درآمد شرکت‌ها با dw.CompanyFlow می‌خواند");

console.log("\nآزمون یکپارچگی: " + pass + " موفق، " + fail + " ناموفق");
process.exit(fail ? 1 : 0);
