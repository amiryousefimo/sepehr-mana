import {createReadStream} from "node:fs";
import {readFile, stat} from "node:fs/promises";
import {join} from "node:path";
import {Readable} from "node:stream";
import {noStore, rasadIdentity} from "@/lib/rasad-session";
import {recordLogin} from "@/lib/rasad-login-audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const base = join(process.cwd(), "reports");
const root = join(base, "rasad3");
const book = join(base, "rasad");
// The executive view is a single self-contained file; the shared help book is
// served from the same origin between dashboard_2 and dashboard_3 so both
// embed the same guide. Text files are rewritten to keep every link inside
// this namespace.
const files = new Map<string, {root: string; type: string; text?: boolean}>(Object.entries({
  "index.html": {root, type: "text/html; charset=utf-8", text: true},
  "guide.html": {root, type: "text/html; charset=utf-8", text: true},
  "gov3.css": {root, type: "text/css; charset=utf-8", text: true},
  "gov3-core.js": {root, type: "text/javascript; charset=utf-8", text: true},
  "gov3-charts.js": {root, type: "text/javascript; charset=utf-8", text: true},
  "gov3-pages.js": {root, type: "text/javascript; charset=utf-8", text: true},
  "gov3-app.js": {root, type: "text/javascript; charset=utf-8", text: true},
  "help-gov3.js": {root, type: "text/javascript; charset=utf-8", text: true},
  "guide3.js": {root, type: "text/javascript; charset=utf-8", text: true},
  "map3.js": {root, type: "text/javascript; charset=utf-8", text: true},
  "gov3.json.gz": {root, type: "application/gzip"},
  "app.css": {root: book, type: "text/css; charset=utf-8", text: true},
  "rasad.css": {root: book, type: "text/css; charset=utf-8", text: true},
  "pages.js": {root: book, type: "text/javascript; charset=utf-8", text: true},
  "help-reports.js": {root: book, type: "text/javascript; charset=utf-8", text: true},
  "help.js": {root: book, type: "text/javascript; charset=utf-8", text: true},
  "help-topics.js": {root: book, type: "text/javascript; charset=utf-8", text: true},
  "guide.js": {root: book, type: "text/javascript; charset=utf-8", text: true},
  "guide-tracks.js": {root: book, type: "text/javascript; charset=utf-8", text: true},
  "guide-governance.js": {root: book, type: "text/javascript; charset=utf-8", text: true},
  "guide-profiles.js": {root: book, type: "text/javascript; charset=utf-8", text: true},
  "guide-erd.js": {root: book, type: "text/javascript; charset=utf-8", text: true},
  "guide-erd-view.js": {root: book, type: "text/javascript; charset=utf-8", text: true},
  "Vazirmatn-Regular.ttf": {root, type: "font/ttf"},
  "company-logo.jpeg": {root, type: "image/jpeg"},
  "social-security-logo.png": {root, type: "image/png"}
}));
const policy = "default-src 'self'; frame-ancestors 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; object-src 'none'; form-action 'self'";

export async function GET(request: Request, {params}: {params: {path?: string[]}}) {
  const identity = await rasadIdentity();
  const headers = {...noStore, "X-Content-Type-Options": "nosniff"};
  if (!identity) return Response.json({error: "برای مشاهده گزارش وارد حساب سایت شوید."}, {status: 401, headers});
  const name = params.path?.join("/") || "index.html";
  const entry = files.get(name);
  if (!entry) return Response.json({error: "گزارش پیدا نشد."}, {status: 404, headers});
  const type = entry.type;
  try {
    const path = join(entry.root, name);
    if (entry.text) {
      const body = (await readFile(path, "utf8"))
        .split("/dashboard_2/report/").join("/dashboard_3/report/")
        .split('href="/dashboard_2"').join('href="/dashboard_3"');
      const response = new Response(body, {headers: {...headers, "Content-Type": type, "Content-Security-Policy": policy}});
      if (name === "index.html") response.headers.set("X-Rasad-Event", await recordLogin(request, "rasad", "report_open", "report_loaded", identity.username));
      return response;
    }
    const {size} = await stat(path);
    const body = Readable.toWeb(createReadStream(path)) as ReadableStream<Uint8Array>;
    const response = new Response(body, {headers: {...headers, "Content-Type": type, "Content-Length": String(size), "Content-Security-Policy": policy}});
    if (name === "index.html") response.headers.set("X-Rasad-Event", await recordLogin(request, "rasad", "report_open", "report_loaded", identity.username));
    return response;
  } catch {
    return Response.json({error: "گزارش موقتاً در دسترس نیست."}, {status: 503, headers});
  }
}
