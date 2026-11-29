import {createHash, timingSafeEqual} from "node:crypto";
import {NextResponse} from "next/server";
import {recordVisit, visitorAddress} from "@/lib/visit-log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = {"Cache-Control": "no-store"};

function expectedKey() {
  const secret = process.env.ADMIN_SECRET;
  return secret ? createHash("sha256").update("visit:" + secret).digest("hex") : "";
}

function allowed(request: Request) {
  const expected = expectedKey();
  if (!expected) return false;
  const given = (request.headers.get("x-visit-key") ?? "").trim();
  if (given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

function isAsset(pathname: string) {
  return /^\/(_next|api|assets)\//.test(pathname) || /\.[a-z0-9]{2,6}$/i.test(pathname);
}

export async function POST(request: Request) {
  if (!allowed(request)) return NextResponse.json({ok: false}, {status: 403, headers: noStore});
  const raw = await request.text();
  if (!raw || raw.length > 2_048) return NextResponse.json({ok: false}, {status: 400, headers: noStore});
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ok: false}, {status: 400, headers: noStore});
  }
  if (!body || typeof body !== "object" || !("path" in body) || typeof body.path !== "string") {
    return NextResponse.json({ok: false}, {status: 400, headers: noStore});
  }
  if (isAsset(body.path)) return NextResponse.json({ok: true, skipped: true}, {headers: noStore});
  const text = (value: unknown) => (typeof value === "string" ? value : "");
  const referer = "ref" in body && typeof body.ref === "string" ? body.ref : request.headers.get("referer");
  const headers = new Headers();
  const forwarded = text("fwd" in body ? body.fwd : "");
  if (forwarded) headers.set("x-forwarded-for", forwarded);
  const realIp = text("real" in body ? body.real : "");
  if (realIp) headers.set("x-real-ip", realIp);
  const cloudflare = text("cf" in body ? body.cf : "");
  if (cloudflare) headers.set("cf-connecting-ip", cloudflare);
  const address = visitorAddress(headers);
  await recordVisit({
    path: body.path,
    referer,
    userAgent: text("ua" in body ? body.ua : "") || (request.headers.get("user-agent") ?? ""),
    ip: address.ip,
    ipSource: address.ipSource
  });
  return NextResponse.json({ok: true}, {headers: noStore});
}

export async function GET() {
  return new NextResponse(null, {status: 405, headers: noStore});
}
