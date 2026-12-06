/* آزمون پذیرش: دفترچهٔ راهنما، پوشش سه‌بخشی هر موضوع، جست‌وجو، نمودار ERD و ساختار صفحهٔ گزارش. */
const fs = require("fs"), path = require("path");
const puppeteer = require("C:/Users/10/AppData/Local/Temp/pptr/node_modules/puppeteer-core");
const root = path.resolve(__dirname, "../../reports/rasad3");
let pass = 0, fail = 0;
const ok = (c, m) => { c ? (pass++, console.log("  ✓ " + m)) : (fail++, console.log("  ✗ " + m)); };

const help = fs.readFileSync(path.join(root, "help-gov3.js"), "utf8");
const slugs = [...help.matchAll(/put\("([a-z0-9\-]+)"/g)].map((m) => m[1]);
const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
const guide = fs.readFileSync(path.join(root, "guide.html"), "utf8");
const route = fs.readFileSync(path.resolve(__dirname, "../../app/dashboard_3/report/[[...path]]/route.ts"), "utf8");

ok(index.includes("social-security-logo.png") && index.includes("company-logo.jpeg"), "صفحهٔ بارگذاری هر دو نشان سازمان و شرکت را دارد");
ok(/boot-steps|bootSteps/.test(index) && index.includes("bootBar"), "صفحهٔ بارگذاری نوار پیشرفت و مراحل را دارد");
ok(index.includes('id="helpToggle"') && index.includes("نیاز به راهنمایی دارم"), "کلید «نیاز به راهنمایی دارم» سراسری است");
ok(index.includes('/dashboard_3/report/guide.html') && index.includes('id="helpMore"'), "دفترچه و پیوند تکمیلی راهنما در دسترس‌اند");
ok(index.includes("/dashboard_3/report/help-gov3.js") && index.includes("/dashboard_3/report/gov3-pages.js"), "اسکریپت‌های گزارش با مسیر مطلق بارگذاری می‌شوند");
ok(index.includes("/dashboard_3/report/gov3.css") && index.includes("/dashboard_3/report/guide.html"), "ظاهر و پیوند دفترچه با مسیر مطلق سرو می‌شوند");
ok(guide.includes("/dashboard_3/report/guide3.js") && guide.includes("/dashboard_3/report/help-gov3.js"), "دفترچه هم با مسیر مطلق فایل‌هایش را می‌گیرد");
ok(fs.readFileSync(path.join(root, "gov3-core.js"), "utf8").includes('/dashboard_3/report/gov3.json.gz"'), "بستهٔ داده از مسیر مطلق گزارش خوانده می‌شود");
ok(guide.includes("<svg") && guide.includes("dw.Ledger") && guide.includes("dw.ShortTermPayment"), "نمودار ERD جدول‌های کلیدی را نشان می‌دهد");
ok(guide.includes("جدول‌های واقعیت") && guide.includes("جدول‌های بُعد"), "ERD بُعد و واقعیت را تفکیک کرده است");
["g00","g01","g02","g03","g04","g05","g06","g07","g08","g09","g10","g11","g12","g13"].forEach((s) => ok(slugs.includes(s), "راهنمای فصل " + s + " موجود است"));
["kpi-overview","filters","scope","sources","st-mix","pension-pop"].forEach((s) => ok(slugs.includes(s), "راهنمای بخش " + s + " موجود است"));
ok(route.includes('"gov3.json.gz"') && route.includes('"help-gov3.js"') && route.includes('"guide3.js"') && route.includes('"map3.js"'), "مسیر گزارش همهٔ فایل‌های لازم را سرو می‌کند");
ok(route.includes("connect-src 'self'"), "سیاست امنیتی اجازهٔ دریافت بستهٔ هم‌مبدأ را می‌دهد");
ok(!/connect-src 'none'/.test(route), "سیاست امنیتی قدیمی دریافت را بسته نمی‌گذارد");

(async () => {
  const http = require("http");
  const staticPort = 3399;
  const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".jpeg": "image/jpeg", ".gz": "application/gzip", ".svg": "image/svg+xml" };
  const srv = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split("?")[0]).replace("/dashboard_3/report/", "");
    const file = path.join(root, rel === "" ? "index.html" : rel);
    if (!file.startsWith(root)) { res.writeHead(403); return res.end("no"); }
    fs.readFile(file, (e, buf) => {
      if (e) { res.writeHead(404); return res.end("not found"); }
      res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
      res.end(buf);
    });
  });
  await new Promise((r) => srv.listen(staticPort, r));
  const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", args: ["--no-sandbox"] });
  const page = await browser.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto("http://127.0.0.1:" + staticPort + "/dashboard_3/report/guide.html", { waitUntil: "load" });
  const rendered = await page.evaluate(() => document.querySelectorAll("#sections .card[data-slug]").length);
  ok(rendered === 36, "دفترچه هر ۳۶ موضوع را ترسیم کرد (" + rendered + ")");
  const anchors = await page.evaluate(() => [...document.querySelectorAll("#sections .card[data-slug]")].every((c) => c.id.startsWith("h-")));
  ok(anchors, "هر موضوع لنگر یکتا برای پیوند از علامت راهنما دارد");
  const tiers = await page.evaluate(() => document.querySelector("#sections .card[data-slug]").querySelectorAll(".tier").length);
  ok(tiers === 3, "هر موضوع سه بخش دارد (" + tiers + ")");
  const tocLinks = await page.evaluate(() => document.querySelectorAll("#toc a").length);
  ok(tocLinks >= 38, "فهرست دفترچه همهٔ موضوع‌ها و پیوست را دارد (" + tocLinks + ")");
  const hasEx = await page.evaluate(() => (document.querySelector("#h-g00 .ex") || {}).textContent ? document.querySelector("#h-g00 .ex").textContent.length : 0);
  ok(hasEx > 60, "موضوع‌های فصل نمونهٔ عددی روشن دارند");
  await page.type("#q", "نقدینگی");
  await page.waitForFunction(() => document.querySelectorAll("#sections .card[data-slug]:not([style*='display: none'])").length < 36);
  const visible = await page.evaluate(() => document.querySelectorAll("#sections .card[data-slug]:not([style*='display: none'])").length);
  ok(visible > 0 && visible < 36, "جست‌وجو فهرست را صافی می‌کند (" + visible + " موضوع)");
  await page.click("#expand");
  const hidden = await page.evaluate(() => [...document.querySelectorAll(".tier")].filter((t) => t.hidden).length);
  ok(hidden > 0, "کلید باز/بسته کردن بخش‌ها کار می‌کند (" + hidden + " بخش پنهان شد)");
  ok(errs.length === 0, "در دفترچه خطای اجرای جاوااسکریپت رخ نداد" + (errs.length ? " — " + errs[0] : ""));
  await browser.close();
  srv.close();
  console.log("\nآزمون پذیرش: " + pass + " موفق، " + fail + " ناموفق");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("خطای پذیرش:", e.message); process.exit(1); });
