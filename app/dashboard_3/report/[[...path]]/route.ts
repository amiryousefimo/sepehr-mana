import {createReadStream} from "node:fs";
import {stat} from "node:fs/promises";
import {join} from "node:path";
import {Readable} from "node:stream";
import {noStore, rasadIdentity} from "@/lib/rasad-session";
import {recordLogin} from "@/lib/rasad-login-audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const root = join(process.cwd(), "reports", "rasad3");
const files = new Map(Object.entries({
  "index.html": "text/html; charset=utf-8",
  "Vazirmatn-Regular.ttf": "font/ttf",
  "company-logo.jpeg": "image/jpeg",
  "social-security-logo.png": "image/png"
}));
const policy = "default-src 'self'; frame-ancestors 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; base-uri 'none'; object-src 'none'; form-action 'self'";

export async function GET(request: Request, {params}: {params: {path?: string[]}}) {
  const identity = await rasadIdentity();
  const headers = {...noStore, "X-Content-Type-Options": "nosniff"};
  if (!identity) return Response.json({error: "برای مشاهده گزارش وارد حساب سایت شوید."}, {status: 401, headers});
  const name = params.path?.join("/") || "index.html";
  const type = files.get(name);
  if (!type) return Response.json({error: "گزارش پیدا نشد."}, {status: 404, headers});
  try {
    const path = join(root, name);
    const {size} = await stat(path);
    const body = Readable.toWeb(createReadStream(path)) as ReadableStream<Uint8Array>;
    const response = new Response(body, {headers: {...headers, "Content-Type": type, "Content-Length": String(size), "Content-Security-Policy": policy}});
    if (name === "index.html") response.headers.set("X-Rasad-Event", await recordLogin(request, "rasad", "report_open", "report_loaded", identity.username));
    return response;
  } catch {
    return Response.json({error: "گزارش موقتاً در دسترس نیست."}, {status: 503, headers});
  }
}
