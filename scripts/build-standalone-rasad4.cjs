const fs=require("fs"),path=require("path");
const src=path.resolve("reports/rasad4");
/* ساخت نسخهٔ تک‌فایلی داشبورد ۴: CSS و جاوااسکریپت و لوگوها داخل HTML می‌روند
   تا فایل با دوبار کلیک، بدون سرور و بدون ورود، باز شود.
   اجرا: node scripts/build-standalone-rasad4.cjs [پوشهٔ خروجی] */
const out=path.resolve(process.argv[2]||"dist/rasad4-standalone");
fs.mkdirSync(out,{recursive:true});
const b64=(f,m)=>`data:${m};base64,`+fs.readFileSync(path.join(src,f)).toString("base64");
const css=fs.readFileSync(path.join(src,"rasad4.css"),"utf8");
const js=fs.readFileSync(path.join(src,"rasad4-help.js"),"utf8");
const assets={
 "/dashboard_4/report/social-security-logo.png":b64("social-security-logo.png","image/png"),
 "/dashboard_4/report/company-logo.jpeg":b64("company-logo.jpeg","image/jpeg"),
 "/dashboard_4/report/erd4.svg":b64("erd4.svg","image/svg+xml")
};
function build(file){
  let h=fs.readFileSync(path.join(src,file),"utf8");
  h=h.replace('<link rel="stylesheet" href="/dashboard_4/report/rasad4.css">','<style>\n'+css+'\n</style>');
  h=h.replace('<script src="/dashboard_4/report/rasad4-help.js"></script>','<script>\n'+js+'\n</script>');
  for(const [k,v] of Object.entries(assets)) h=h.split(k).join(v);
  h=h.split("/dashboard_4/report/guide4.html").join("guide4.html");
  h=h.split("/dashboard_4/report/index.html").join("index.html");
  h=h.split("/dashboard_4/report/erd4.png").join("erd4.png");
  h=h.split("/dashboard_4/report/erd-powerbi.md").join("ERD_POWERBI_DASHBOARD4.md");
  h=h.split('href="/dashboards/select"').join('href="index.html"');
  fs.writeFileSync(path.join(out,file),h,"utf8");
  return [file,h.length];
}
console.log(build("index.html"),build("guide4.html"));
fs.copyFileSync(path.join(src,"erd4.png"),path.join(out,"erd4.png"));
fs.copyFileSync(path.resolve("docs/tgsepma/ERD_POWERBI_DASHBOARD4.md"),path.join(out,"ERD_POWERBI_DASHBOARD4.md"));
console.log(fs.readdirSync(out).map(f=>f+" "+fs.statSync(path.join(out,f)).size).join("\n"));
