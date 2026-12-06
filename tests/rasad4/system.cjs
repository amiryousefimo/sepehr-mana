/* آزمون سیستم داشبورد ۴: اجرای واقعی سایت، ورود، سیزده صفحه، راهنمای سه‌سطحی، دفترچه و موبایل. */
const path = require("path"), fs = require("fs");
const puppeteer = require("C:/Users/10/AppData/Local/Temp/pptr/node_modules/puppeteer-core");
const { spawn } = require("child_process");
const PORT = 3315, BASE = "http://127.0.0.1:" + PORT;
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
  const auditDir = path.resolve(__dirname, "../../tmp/audit-test4");
  fs.mkdirSync(auditDir, { recursive: true });
  const server = spawn("cmd.exe", ["/c", "npm run start -- -p " + PORT], {
    cwd: path.resolve(__dirname, "../.."),
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", ADMIN_PASSWORD: "Amir123321", ADMIN_SECRET: "local-system-test-secret", RASAD_AUDIT_DIR: auditDir },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let log = "";
  server.stdout.on("data", (b) => (log += b.toString()));
  server.stderr.on("data", (b) => (log += b.toString()));
  const stop = () => { try { spawn("cmd.exe", ["/c", "taskkill /PID " + server.pid + " /T /F"], { stdio: "ignore" }); } catch (e) {} };

  try {
    ok(await waitServer(BASE + "/dashboards"), "کارساز محلی بالا آمد");

    const anon = await fetch(BASE + "/dashboard_4/report/index.html", { redirect: "manual" });
    ok(anon.status === 401, "گزارش بدون نشست ۴۰۱ می‌دهد (" + anon.status + ")");

    const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", args: ["--no-sandbox"] });
    const page = await browser.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
    page.on("response", (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.push(r.status() + " " + r.url()); });
    await page.setViewport({ width: 1440, height: 950 });

    await page.goto(BASE + "/dashboards", { waitUntil: "domcontentloaded" });
    await page.type("#gate-username", "admin");
    await page.type("#gate-password", "Amir123321");
    await Promise.all([
      page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 20000 }).catch(() => null),
      page.click('form[action="/dashboards/session"] button[type="submit"]')
    ]);
    ok((await page.$("#gate-username")) === null, "ورود با حساب admin انجام شد");

    const select = await page.goto(BASE + "/dashboards/select", { waitUntil: "domcontentloaded" });
    ok(select.status() === 200, "صفحهٔ انتخاب داشبورد باز شد");
    const cards = await page.evaluate(() => [...document.querySelectorAll("a[href^='/dashboard_']")].map((a) => a.getAttribute("href")));
    ok(cards.includes("/dashboard_4"), "داشبورد ۴ در فهرست انتخاب هست");

    await page.goto(BASE + "/dashboard_4", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("iframe", { timeout: 20000 });
    const frame = page.frames().find((f) => f.url().includes("/dashboard_4/report/index.html"));
    ok(!!frame, "قاب گزارش داشبورد ۴ بارگذاری شد");
    await frame.waitForFunction(() => { const b = document.getElementById("boot4"); return !b || b.hidden; }, { timeout: 45000 });
    ok(true, "صفحهٔ بارگذاری با لوگوها بسته شد");

    const nav = await frame.evaluate(() => document.querySelectorAll("#navlinks a").length);
    ok(nav === 13, "سیزده صفحهٔ تحلیلی در فهرست هست (" + nav + ")");
    const kpis = await frame.evaluate(() => document.querySelectorAll(".exec-card").length);
    ok(kpis >= 3, "کارت‌های شاخص مدیریت ساخته شدند (" + kpis + ")");
    const hero = await frame.evaluate(() => (document.querySelector("#view .hero h1") || {}).textContent || "");
    ok(hero.includes("نمای کلان"), "صفحهٔ نخست نمای کلان است (" + hero.trim() + ")");

    const hidden = await frame.evaluate(() => { const b = document.querySelector(".qh4"); return b ? getComputedStyle(b).visibility : "none"; });
    ok(hidden === "hidden", "علامت راهنما در حالت خاموش دیده نمی‌شود");
    await frame.evaluate(() => document.getElementById("help4").click());
    await sleep(250);
    const shown = await frame.evaluate(() => { const b = document.querySelector(".qh4"); return b ? getComputedStyle(b).visibility : "hidden"; });
    ok(shown === "visible", "با «نیاز به راهنمایی دارم» علامت‌ها نمایان می‌شوند");
    await frame.evaluate(() => document.querySelector(".qh4").click());
    await sleep(300);
    const modal = await frame.evaluate(() => ({
      open: document.getElementById("help4Modal").classList.contains("on"),
      tabs: document.querySelectorAll("#h4Tabs button").length,
      body: (document.getElementById("h4Body") || {}).innerText || ""
    }));
    ok(modal.open, "پنجرهٔ راهنما باز شد");
    ok(modal.tabs === 3, "پنجرهٔ راهنما سه لایه دارد (" + modal.tabs + ")");
    ok(modal.body.length > 80, "متن راهنمای لایهٔ ساده پر شد");
    await frame.evaluate(() => document.querySelectorAll("#h4Tabs button")[2].click());
    await sleep(150);
    const engText = await frame.evaluate(() => document.getElementById("h4Body").innerText);
    ok(/منبع داده|مسیر محاسبه/.test(engText), "لایهٔ مهندسی منبع داده و مسیر محاسبه را نشان می‌دهد");
    await frame.evaluate(() => document.querySelector("#help4Modal .h4-x").click());

    await frame.evaluate(() => { location.hash = "#G-05"; });
    await sleep(600);
    const page5 = await frame.evaluate(() => (document.querySelector("#view .hero h1") || {}).textContent || "");
    ok(page5.includes("حق‌بیمه"), "جابه‌جایی به صفحهٔ حق‌بیمه کار می‌کند (" + page5.trim() + ")");

    await page.goto(BASE + "/dashboard_4/report/guide4.html", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelectorAll(".g4-sec[id]").length > 0, { timeout: 20000 });
    const topics = await page.evaluate(() => document.querySelectorAll(".g4-sec[id]").length);
    ok(topics >= 17, "دفترچهٔ راهنما همهٔ موضوع‌ها را نشان می‌دهد (" + topics + ")");
    await page.type("#g4Search", "نقدینگی");
    await sleep(250);
    const filtered = await page.evaluate(() => document.querySelectorAll(".g4-sec[id]").length);
    ok(filtered > 0 && filtered < topics, "جست‌وجوی دفترچه کار می‌کند (" + filtered + ")");

    const erd = await page.evaluate(() => {
      const img = document.querySelector("#erd img");
      return img ? { src: img.getAttribute("src"), loaded: img.complete && img.naturalWidth > 0 } : null;
    });
    ok(!!erd && erd.src.includes("erd4.svg"), "دفترچه بخش ERD دارد");
    ok(!!erd && erd.loaded, "تصویر ERD در دفترچه بارگذاری شد");
    const erdDirect = await page.evaluate(async () => (await fetch("/dashboard_4/report/erd4.svg")).status);
    ok(erdDirect === 200, "فایل ERD از مسیر گزارش سرو می‌شود (" + erdDirect + ")");

    await page.setViewport({ width: 390, height: 844 });
    await page.goto(BASE + "/dashboard_4/report/index.html", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => { const b = document.getElementById("boot4"); return !b || b.hidden; }, { timeout: 45000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(overflow <= 12, "در نمای موبایل افقی سرریز نمی‌کند (" + overflow + "px)");

    const shot = path.resolve(__dirname, "../../tmp/rasad4-system.png");
    await page.setViewport({ width: 1440, height: 1000 });
    await page.goto(BASE + "/dashboard_4/report/index.html", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => { const b = document.getElementById("boot4"); return !b || b.hidden; }, { timeout: 45000 });
    fs.mkdirSync(path.dirname(shot), { recursive: true });
    await page.screenshot({ path: shot, fullPage: false });
    ok(fs.existsSync(shot) && fs.statSync(shot).size > 20000, "تصویر آزمون سیستم ذخیره شد");

    const relevant = errs.filter((e) => !/favicon|Failed to load resource: the server responded with a status of 404/i.test(e));
    ok(relevant.length === 0, "خطای اجرایی مهمی در مرورگر ثبت نشد" + (relevant.length ? " — " + relevant.slice(0, 2).join(" | ") : ""));

    await browser.close();
  } catch (e) {
    fail++; console.log("  ✗ خطای آزمون سیستم: " + e.message);
    console.log(log.split("\n").slice(-8).join("\n"));
  } finally {
    stop();
    console.log("\nآزمون سیستم داشبورد ۴: " + pass + " موفق، " + fail + " ناموفق");
    process.exit(fail ? 1 : 0);
  }
})();
