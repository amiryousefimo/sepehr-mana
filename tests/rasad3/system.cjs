/* آزمون سیستم: اجرای واقعی سایت، ورود کاربر، باز شدن گزارش رصد ۳ و بررسی موبایل. */
const path = require("path"), fs = require("fs");
const puppeteer = require("C:/Users/10/AppData/Local/Temp/pptr/node_modules/puppeteer-core");
const { spawn } = require("child_process");
const PORT = 3311, BASE = "http://127.0.0.1:" + PORT;
let pass = 0, fail = 0;
const ok = (c, m) => { c ? (pass++, console.log("  ✓ " + m)) : (fail++, console.log("  ✗ " + m)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitServer(url, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { redirect: "manual" }); if (r.status < 500) return true; } catch (e) {}
    await sleep(1000);
  }
  return false;
}

(async () => {
  const auditDir = path.resolve(__dirname, "../../tmp/audit-test");
  fs.mkdirSync(auditDir, { recursive: true });
  const server = spawn("cmd.exe", ["/c", "npm run start -- -p " + PORT], {
    cwd: path.resolve(__dirname, "../.."),
    env: {
      ...process.env,
      NEXT_TELEMETRY_DISABLED: "1",
      ADMIN_PASSWORD: "Amir123321",
      ADMIN_SECRET: "local-system-test-secret",
      RASAD_AUDIT_DIR: auditDir
    },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let log = "";
  server.stdout.on("data", (b) => (log += b.toString()));
  server.stderr.on("data", (b) => (log += b.toString()));
  const stop = () => { try { spawn("cmd.exe", ["/c", "taskkill /PID " + server.pid + " /T /F"], { stdio: "ignore" }); } catch (e) {} };

  try {
    ok(await waitServer(BASE + "/dashboards"), "کارساز محلی بالا آمد");
    const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", args: ["--no-sandbox"] });
    const page = await browser.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
    page.on("response", (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.push(r.status() + " " + r.url()); });
    await page.setViewport({ width: 1440, height: 900 });

    await page.goto(BASE + "/dashboards", { waitUntil: "domcontentloaded" });
    ok(!!(await page.$("#gate-username")), "صفحهٔ ورود یکدست سایت باز شد");
    await page.type("#gate-username", "admin");
    await page.type("#gate-password", "Amir123321");
    await Promise.all([
      page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 20000 }).catch(() => null),
      page.click('form[action="/dashboards/session"] button[type="submit"], form[action="/dashboards/session"] input[type="submit"]')
    ]);
    const logged = (await page.$("#gate-username")) === null;
    ok(logged, "ورود با حساب admin انجام شد — اکنون: " + page.url());

    await page.goto(BASE + "/dashboard_3/report", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => { const b = document.getElementById("boot"); return !b || b.hidden; }, { timeout: 45000 });
    const chapters = await page.evaluate(() => document.querySelectorAll("#chapters button.ch").length);
    ok(chapters === 14, "چهارده فصل داشبورد ترسیم شد (" + chapters + ")");
    const kpis = await page.evaluate(() => document.querySelectorAll(".kpi").length);
    ok(kpis >= 6, "کارت‌های شاخص کلان ساخته شدند (" + kpis + ")");
    const scope = await page.evaluate(() => (document.getElementById("scopeBox") || {}).innerText || "");
    ok(scope.includes("۱۴۰۲") || scope.includes("1402"), "کارت محدودهٔ فعلی پر شد");
    const map = await page.evaluate(() => document.querySelectorAll(".mapwrap svg, .funnel svg, .chart svg, svg").length);
    ok(map > 0, "نمودارها ترسیم شدند (" + map + " عنصر گرافیکی)");
    const src = await page.evaluate(() => (document.getElementById("sourceBox") || {}).innerText || "");
    ok(src.includes("SS_GOV_DW_1"), "کارت منبع نام انبار داده را نشان می‌دهد");
    ok((await page.evaluate(() => document.body.classList.contains("help-on"))) === false, "حالت راهنما در شروع خاموش است");

    const qhHidden = await page.evaluate(() => { const b = document.querySelector(".qh"); return b ? getComputedStyle(b).visibility : "none"; });
    ok(qhHidden === "hidden", "علامت‌های راهنما در حالت خاموش دیده نمی‌شوند");
    await page.click("#helpToggle");
    await sleep(300);
    const qhShown = await page.evaluate(() => { const b = document.querySelector(".qh"); return b ? getComputedStyle(b).visibility : "hidden"; });
    ok(qhShown === "visible", "با زدن «نیاز به راهنمایی دارم» علامت‌ها نمایان می‌شوند");
    await page.evaluate(() => { const b = document.querySelector(".qh"); if (b) b.click(); });
    await sleep(400);
    const helpOpen = await page.evaluate(() => document.getElementById("helpModal").classList.contains("on"));
    ok(helpOpen, "پنجرهٔ راهنمای سه‌بخشی باز شد");
    const tabs = await page.evaluate(() => document.querySelectorAll("#helpTabs button").length);
    ok(tabs === 3, "پنجرهٔ راهنما سه بخش دارد (" + tabs + ")");

    await page.evaluate(() => document.getElementById("helpClose").click());
    await page.evaluate(() => { const b = [...document.querySelectorAll("#chapters button.ch")].find((x) => x.textContent.includes("۱۳") || x.textContent.includes("کوتاه")); if (b) b.click(); });
    await sleep(600);
    const stView = await page.evaluate(() => (document.getElementById("view") || {}).innerText || "");
    ok(stView.includes("حمایت") || stView.includes("بیکاری"), "فصل حمایت‌های کوتاه‌مدت باز شد");

    await page.goto(BASE + "/dashboard_3/report/guide.html", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelectorAll("#sections .card[data-slug]").length > 0, { timeout: 20000 });
    const guideCards = await page.evaluate(() => document.querySelectorAll("#sections .card[data-slug]").length);
    ok(guideCards === 36, "دفترچهٔ راهنما از مسیر سایت هم کامل باز شد (" + guideCards + ")");
    const erdOnSite = await page.evaluate(() => !!document.querySelector("#erd svg"));
    ok(erdOnSite, "نمودار ERD در دفترچهٔ روی سایت دیده می‌شود");

    await page.goto(BASE + "/dashboard_3/report", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => { const b = document.getElementById("boot"); return !b || b.hidden; }, { timeout: 45000 });
    const nav = await page.evaluate(() => {
      const n = document.getElementById("chapters");
      if (!n) return null;
      const cs = getComputedStyle(n);
      return { dir: cs.flexDirection, inRail: !!n.closest(".rail"), count: n.querySelectorAll("button.ch").length };
    });
    ok(!!nav && nav.dir === "column", "فهرست فصل‌ها عمودی چیده شده است (" + (nav && nav.dir) + ")");
    ok(!!nav && nav.inRail, "فهرست فصل‌ها در ستون کنار گزارش قرار دارد");
    ok(!!nav && nav.count === 14, "همهٔ ۱۴ فصل در فهرست عمودی هست (" + (nav && nav.count) + ")");

    await page.goto(BASE + "/dashboard_1", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("iframe", { timeout: 20000 }).catch(() => null);
    await sleep(600);
    const d1 = await page.evaluate(() => ({
      text: document.body.innerText,
      frame: (document.querySelector("iframe") || {}).src || ""
    }));
    ok(!d1.text.includes("هنوز وصل نشده"), "داشبورد ۱ دیگر پیام «وصل نشده» نشان نمی‌دهد");
    ok(d1.frame.includes("/dashboard_3/report/index.html"), "داشبورد ۱ گزارش محلی را در قاب نشان می‌دهد");

    await page.setViewport({ width: 390, height: 844 });
    await page.goto(BASE + "/dashboard_3/report", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => { const b = document.getElementById("boot"); return !b || b.hidden; }, { timeout: 45000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(overflow <= 12, "در نمای موبایل افقی سرریز نمی‌کند (" + overflow + "px)");
    const railStatic = await page.evaluate(() => { const r = document.querySelector(".rail"); return r ? getComputedStyle(r).position : "none"; });
    ok(railStatic === "static", "نوار فیلتر در موبایل بالای محتوا می‌نشیند");

    const shot = path.resolve(__dirname, "../../tmp/rasad3-system.png");
    await page.setViewport({ width: 1440, height: 1000 });
    await page.goto(BASE + "/dashboard_3/report", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => { const b = document.getElementById("boot"); return !b || b.hidden; }, { timeout: 45000 });
    fs.mkdirSync(path.dirname(shot), { recursive: true });
    await page.screenshot({ path: shot, fullPage: false });
    ok(fs.existsSync(shot) && fs.statSync(shot).size > 20000, "تصویر آزمون سیستم ذخیره شد");

    const releventErrs = errs.filter((e) => !/favicon|Failed to load resource: the server responded with a status of 404/i.test(e));
    ok(releventErrs.length === 0, "خطای اجرایی مهمی در مرورگر ثبت نشد" + (releventErrs.length ? " — " + releventErrs.slice(0, 2).join(" | ") : ""));

    await browser.close();
  } catch (e) {
    fail++; console.log("  ✗ خطای آزمون سیستم: " + e.message);
    console.log(log.split("\n").slice(-8).join("\n"));
  } finally {
    stop();
  }
  console.log("\nآزمون سیستم: " + pass + " موفق، " + fail + " ناموفق");
  process.exit(fail ? 1 : 0);
})();
