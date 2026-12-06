/* آزمون واحد داشبورد رصد ۳: یکپارچگی بستهٔ داده، پوشش راهنما و کلاس‌های ظاهری. */
const fs = require("fs"), zlib = require("zlib"), path = require("path");
const root = path.resolve(__dirname, "../../reports/rasad3");
let pass = 0, fail = 0;
const ok = (c, m) => { c ? (pass++, console.log("  ✓ " + m)) : (fail++, console.log("  ✗ " + m)); };

const d = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, "gov3.json.gz"))).toString("utf8"));
ok(d.meta.db === "SS_GOV_DW_1", "فراداده نام پایگاه SS_GOV_DW_1 را تأیید می‌کند");
ok(Array.isArray(d.meta.metrics) && d.meta.metrics.length >= 45, "دست‌کم ۴۵ شاخص در مکعب هست (" + d.meta.metrics.length + ")");
ok(d.C.length >= 9000, "ردیف‌های مکعب بیش از ۹۰۰۰ است (" + d.C.length + ")");
ok(d.C.every((r) => r[3].length === d.meta.metrics.length), "هر ردیف مکعب به‌اندازهٔ فهرست شاخص‌ها مقدار دارد");
const actualMonths = d.PFlag.filter((f) => f === 1).length;
ok(actualMonths >= 40, "دوره‌های واقعی حداقل ۴۰ ماه است (" + actualMonths + " ماه، " + d.P.length + " دورهٔ بسته)");
ok(d.meta.provinces.length >= 31, "حداقل ۳۱ استان تعریف شده (" + d.meta.provinces.length + ")");
["st", "stStatus", "stDetail", "cash", "fc", "q", "co", "budAcc", "premCause", "pop", "pyramid", "rights"].forEach((k) =>
  ok(Array.isArray(d[k]) && d[k].length > 0, "آرایهٔ " + k + " پر است (" + d[k].length + " ردیف)"));

const ix = {}; d.meta.metrics.forEach((m, i) => (ix[m] = i));
const sum = (m) => d.C.reduce((a, r) => a + r[3][ix[m]], 0);
ok(sum("resPremBook") > 0 && sum("usePensionBook") > 0, "حق‌بیمه و مستمری هر دو مقدار مثبت دارند");
ok(sum("premCollected") <= sum("premExpected"), "وصول‌شده از انتظار بیشتر نیست");
ok(sum("stPaid") > 0 && sum("stCount") > 0, "حمایت‌های کوتاه‌مدت مقدار و شمار دارند (" + Math.round(sum("stCount")) + " رخداد)");
ok(d.meta.benefitTypes.length === 9, "نه نوع حمایت کوتاه‌مدت ثبت شده (" + d.meta.benefitTypes.length + ")");

const pages = fs.readFileSync(path.join(root, "gov3-pages.js"), "utf8");
const app = fs.readFileSync(path.join(root, "gov3-app.js"), "utf8");
const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
const help = fs.readFileSync(path.join(root, "help-gov3.js"), "utf8");
const slugs = [...help.matchAll(/put\("([a-z0-9\-]+)"/g)].map((m) => m[1]);
const used = [...(pages + app + index).matchAll(/(?:data-)?help(?:=\"|:\s*")([a-z0-9\-]+)/g)].map((m) => m[1]);
const missing = [...new Set(used)].filter((s) => !slugs.includes(s));
ok(slugs.length >= 36, "راهنما دست‌کم ۳۶ موضوع دارد (" + slugs.length + ")");
ok(missing.length === 0, "همهٔ اشاره‌های راهنما در برنامه پوشش دارند" + (missing.length ? " — گم‌شده: " + missing.join(",") : ""));
const chapters = [...pages.matchAll(/function (g\d\d)\(\)/g)].map((m) => m[1]);
ok(chapters.length === 14, "۱۴ فصل در فایل صفحات هست (" + chapters.length + ")");
ok(chapters.every((c) => slugs.includes(c)), "هر فصل راهنمای اختصاصی دارد");
ok(help.includes("put(\"chapter-data\"") && help.includes("put(\"st-mix\"") && help.includes("put(\"pension-pop\""), "راهنماهای کلیدی (دادهٔ پایه، حمایت‌ها، جمعیت) موجودند");

const css = fs.readFileSync(path.join(root, "gov3.css"), "utf8");
const usedCls = new Set();
for (const m of (pages + app + index).matchAll(/class="([^"$`]+)"/g)) m[1].split(/\s+/).forEach((c) => { if (c && !/^[\u0600-\u06FF]/.test(c)) usedCls.add(c); });
const defined = new Set([...css.matchAll(/\.([A-Za-z][A-Za-z0-9_-]*)/g)].map((m) => m[1]));
const undef = [...usedCls].filter((c) => !defined.has(c));
ok(undef.length === 0, "هر کلاس ظاهری به‌کار‌رفته در CSS تعریف شده" + (undef.length ? " — بی‌تعریف: " + undef.join(",") : ""));
ok(css.includes("body.help-on .qh") && css.includes("visibility:hidden"), "علامت راهنما با کلید حالت راهنما پنهان/نمایان می‌شود");
ok(fs.existsSync(path.join(root, "guide.html")) && fs.existsSync(path.join(root, "guide3.js")), "دفترچهٔ راهنما و موتور آن موجودند");
ok(fs.readFileSync(path.join(root, "guide.html"), "utf8").includes("<svg"), "نمودار ERD در دفترچه جای گرفته است");

console.log("\nآزمون واحد: " + pass + " موفق، " + fail + " ناموفق");
process.exit(fail ? 1 : 0);
