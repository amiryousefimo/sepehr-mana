const fs = require("fs");
const path = require("path");

const src = process.argv[2];
if (!src) {
  console.error("usage: node scripts/import-rasad4-v2.cjs <path-to-standalone-rasad4.html>");
  process.exit(1);
}
const out = path.resolve(__dirname, "../reports/rasad4/index.html");
let h = fs.readFileSync(src, "utf8");

// Keep the dashboard shell stylesheet available to the report and the guide.
h = h.replace("</head>", '<link rel="stylesheet" href="/dashboard_4/report/rasad4.css">\n</head>');

// Block scrolling while the boot card is visible.
h = h.replace("<body>", '<body class="r4-busy">');

const boot = `<div id="boot4" role="status" aria-live="polite">
  <div class="b4-card">
    <div class="b4-logos"><img src="/dashboard_4/report/social-security-logo.png" alt="سازمان تأمین اجتماعی"><span aria-hidden="true"></span><img src="/dashboard_4/report/company-logo.jpeg" alt="تکاپوگران سپهر مانا"></div>
    <h2>در حال آماده‌سازی داشبورد رصد…</h2>
    <p>گزارش حکمرانی و پایداری مالی در حال بارگذاری است</p>
    <div class="b4-track"><i id="b4bar"></i></div>
    <p class="b4-err">بارگذاری طول کشید. صفحه را دوباره بارگذاری کنید.</p>
  </div>
</div>
`;
h = h.replace(/<div id="boot4"[\s\S]*?<style>\.b4-logos/, boot + "<style>.b4-logos");

const header = `<header class="top"><button class="ib" id="burger" data-act="burger" aria-label="منو">MENU</button><img id="logo" alt=""><h1>داشبورد حکمرانی و پایداری مالی<small>سازمان تأمین اجتماعی · پروفایل مدیریتی</small></h1><span class="sp"></span><span class="chip d">نسخهٔ نمایشی</span><div class="nav-tools"><button type="button" id="help4" aria-pressed="false" title="نمایش یا پنهان‌کردن علامت‌های راهنما">نیاز به راهنمایی دارم</button><button type="button" id="btnHelp4" title="راهنمای همین صفحه در سه سطح">راهنمای این صفحه</button><a href="/dashboard_4/report/guide4.html" target="_blank" rel="noopener">دفترچهٔ راهنما ↗</a><button type="button" id="btnPrint4" title="چاپ یا ذخیره به PDF">چاپ</button><a href="/dashboards/select" title="بازگشت به فهرست داشبوردها">داشبوردها</a><button type="button" data-act="theme" title="تغییر تم">تم</button></div></header>`;
h = h.replace(/<header class="top">[\s\S]*?<\/header>/, header);

const modal = `<div id="help4Modal" role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="h4Title">
  <div class="h4-sheet">
    <div class="h4-head">
      <div><h2 id="h4Title"></h2><p id="h4Sub"></p></div>
      <button class="h4-x" type="button" aria-label="بستن راهنما">✕</button>
    </div>
    <div class="h4-tabs" id="h4Tabs">
      <button type="button" data-tier="plain" class="on">به زبان ساده</button>
      <button type="button" data-tier="finance">برای مدیر مالی</button>
      <button type="button" data-tier="eng">برای مهندس نرم‌افزار</button>
    </div>
    <div class="h4-body" id="h4Body"></div>
    <div class="h4-foot"><span>توضیح کامل‌تر در دفترچهٔ راهنما</span><a href="/dashboard_4/report/guide4.html" target="_blank" rel="noopener">رفتن به دفترچه ↗</a></div>
  </div>
</div>`;
h = h.replace(/<dialog id="help">[\s\S]*?<\/dialog>/, modal);

// The old in-file help dialog is gone; route any legacy help action to the new modal.
h = h.replace(/function showHelp\(\)\{[\s\S]*?document\.getElementById\('help'\)\.showModal\(\)\}/, "function showHelp(){if(window.RASAD4_OPEN_HELP)window.RASAD4_OPEN_HELP();}");

const init = `(function init(){try{const t=localStorage.getItem('r4t');if(t)document.documentElement.dataset.theme=t}catch(e){}
 const setIco=(sel,i,t)=>{const e=document.querySelector(sel);if(e)e.innerHTML=ico(i,16)+(t?' '+t:'')};
 setIco('#burger','menu','');setIco('[data-act=theme]','spark','تم');
 const logo=document.getElementById('logo'),bootImg=document.querySelector('#boot4 img');if(logo&&bootImg)logo.src=bootImg.src;
 route();render(false);
 const boot=document.getElementById('boot4'),bar=document.getElementById('b4bar');let p=8;if(bar)bar.style.width='12%';
 const timer=setInterval(()=>{p=Math.min(92,p+8);if(bar)bar.style.width=p+'%'},180);
 setTimeout(()=>{clearInterval(timer);if(bar)bar.style.width='100%';setTimeout(()=>{if(boot){boot.style.opacity='0';setTimeout(()=>boot.remove(),350)}document.body.classList.remove('r4-busy')},180)},700);
 setTimeout(()=>{const b=document.getElementById('boot4');if(b)b.classList.add('failed')},15000)})();`;
h = h.replace(/\(function init\(\)\{[\s\S]*?\}\)\(\);/, init);

h = h.replace(/<\/script>\s*<\/body><\/html>/, '</script><script src="/dashboard_4/report/rasad4-help.js"></script></body></html>');

fs.writeFileSync(out, h, "utf8");
console.log(out, h.length);
