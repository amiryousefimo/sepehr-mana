import {createReadStream} from "node:fs";
import {readFile, stat} from "node:fs/promises";
import {join} from "node:path";
import {Readable} from "node:stream";
import {noStore, rasadIdentity} from "@/lib/rasad-session";
import {recordLogin} from "@/lib/rasad-login-audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const root = join(process.cwd(), "reports", "rasad4");
const docsRoot = join(process.cwd(), "docs", "tgsepma");

/**
 * داشبورد ۴ یک صفحهٔ خودبسنده است؛ داده، فونت و نمودارها داخل همان فایل
 * هستند و مرورگر هیچ درخواستی به پایگاه داده نمی‌فرستد. فقط همین چند فایل
 * از فهرست سفید و تنها برای نشست معتبر سرو می‌شوند.
 */
const files = new Map<string, {type: string; text?: boolean; dir?: string; file?: string}>(Object.entries({
  "index.html": {type: "text/html; charset=utf-8", text: true},
  "guide4.html": {type: "text/html; charset=utf-8", text: true},
  "rasad4.css": {type: "text/css; charset=utf-8", text: true},
  "rasad4-help.js": {type: "text/javascript; charset=utf-8", text: true},
  "social-security-logo.png": {type: "image/png"},
  "company-logo.jpeg": {type: "image/jpeg"},
  "erd4.svg": {type: "image/svg+xml"},
  "erd4.png": {type: "image/png"},
  "erd-powerbi.md": {type: "text/markdown; charset=utf-8", text: true, dir: docsRoot, file: "ERD_POWERBI_DASHBOARD4.md"}
}));

const policy = "default-src 'self'; frame-ancestors 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; base-uri 'none'; object-src 'none'; form-action 'self'";

export async function GET(request: Request, {params}: {params: {path?: string[]}}) {
  const identity = await rasadIdentity();
  const headers = {...noStore, "X-Content-Type-Options": "nosniff"};
  if (!identity) return Response.json({error: "برای مشاهده گزارش وارد حساب سایت شوید."}, {status: 401, headers});

  const name = params.path?.join("/") || "index.html";
  const entry = files.get(name);
  if (!entry) return Response.json({error: "گزارش پیدا نشد."}, {status: 404, headers});

  try {
    const path = join(entry.dir || root, entry.file || name);
    if (entry.text) {
      const body = await readFile(path, "utf8");
      const response = new Response(body, {headers: {...headers, "Content-Type": entry.type, "Content-Security-Policy": policy}});
      if (name === "index.html") response.headers.set("X-Rasad-Event", await recordLogin(request, "rasad", "report_open", "report_loaded", identity.username));
      return response;
    }
    const {size} = await stat(path);
    const body = Readable.toWeb(createReadStream(path)) as ReadableStream<Uint8Array>;
    return new Response(body, {headers: {...headers, "Content-Type": entry.type, "Content-Length": String(size), "Content-Security-Policy": policy}});
  } catch {
    return Response.json({error: "گزارش موقتاً در دسترس نیست."}, {status: 503, headers});
  }
}
