const fs = require("fs"), path = require("path"), vm = require("vm");
const root = __dirname.replace(/scripts$/, "");
const src = fs.readFileSync(path.join(root, "reports/rasad3/help-gov3.js"), "utf8");
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const H = sandbox.window.RASAD_HELP;
const order = Object.keys(H);
const out = [];
out.push("# دفترچهٔ استفادهٔ داشبورد رصد ۳");
out.push("");
out.push("این دفترچه همان متن‌هایی است که در برنامه، پشت علامت سؤال هر بخش می‌بینید؛ اینجا یک‌جا و قابل چاپ آمده است. هر موضوع سه لایه دارد: «به زبان ساده»، «برای مدیر مالی» و «برای مهندس نرم‌افزار».");
out.push("");
out.push("مسیر ورود: tgsepma.com → ورود با حساب سازمانی → انتخاب «رصد ۳». دکمهٔ «نیاز به راهنمایی دارم» در نوار بالا علامت‌های سؤال را روشن و خاموش می‌کند.");
out.push("");
out.push("## فهرست موضوع‌ها");
out.push("");
order.forEach((k, i) => out.push(`${i + 1}. ${H[k].t}  (شناسه: ${k})`));
out.push("");
for (const k of order) {
  const h = H[k];
  out.push(`## ${h.t}`);
  out.push("");
  out.push(`شناسه: ${k} · ${h.sub}`);
  out.push("");
  out.push("### به زبان ساده");
  out.push("");
  out.push(h.plain);
  out.push("");
  if (h.example) { out.push("### یک مثال ساده"); out.push(""); out.push(h.example); out.push(""); }
  out.push("### برای مدیر مالی");
  out.push("");
  out.push(h.finance);
  out.push("");
  if (h.finNotes && h.finNotes.length) { out.push("### نکته‌های مالی"); out.push(""); h.finNotes.forEach(n => out.push("- " + n)); out.push(""); }
  out.push("### برای مهندس نرم‌افزار");
  out.push("");
  out.push(h.engText);
  out.push("");
  if (h.eng.src) { out.push("منبع داده: " + h.eng.src); out.push(""); }
  if (h.eng.steps) { out.push("مسیر محاسبه:"); out.push(""); h.eng.steps.forEach((s, i) => out.push(`${i + 1}. ${s}`)); out.push(""); }
  if (h.eng.sql) { out.push("نمونهٔ پرس‌وجو:"); out.push(""); out.push("```"); out.push(h.eng.sql); out.push("```"); out.push(""); }
  if (h.eng.note) { out.push("یادداشت فنی: " + h.eng.note); out.push(""); }
  if (h.decision) { out.push("این بخش چه تصمیمی می‌دهد؟ " + h.decision); out.push(""); }
}
const p = path.join(root, "docs/tgsepma/RASAD3_USAGE_GUIDE.md");
fs.writeFileSync(p, out.join("\n"), "utf8");
console.log("topics:", order.length, "bytes:", fs.statSync(p).size);
