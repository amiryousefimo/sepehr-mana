import {NextResponse} from "next/server";
import type {NextFetchEvent, NextRequest} from "next/server";

async function visitKey() {
  const secret = process.env.ADMIN_SECRET ?? "";
  if (!secret) return "";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("visit:" + secret));
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function shouldRecord(request: NextRequest) {
  const {pathname, search} = request.nextUrl;
  if (pathname.startsWith("/_next") || pathname.startsWith("/api/")) return false;
  if (/\.[a-z0-9]{2,6}$/i.test(pathname)) return false;
  if (search.includes("_rsc")) return false;
  if (request.method !== "GET") return false;
  if (request.headers.get("next-router-prefetch") || request.headers.get("purpose") === "prefetch") return false;
  if ((request.headers.get("accept") ?? "").includes("application/x-component")) return false;
  return true;
}

export function middleware(request: NextRequest, event: NextFetchEvent) {
  const {pathname} = request.nextUrl;

  if (shouldRecord(request)) {
    const accept = request.headers.get("accept") ?? "";
    if (accept.includes("text/html")) {
      event.waitUntil((async () => {
        const key = await visitKey();
        if (!key) return;
        const target = new URL("/api/visit", request.nextUrl.origin);
        await fetch(target, {
          method: "POST",
          headers: {"content-type": "application/json", "x-visit-key": key},
          body: JSON.stringify({
            path: pathname,
            ref: request.headers.get("referer"),
            ua: request.headers.get("user-agent") ?? "",
            fwd: request.headers.get("x-forwarded-for") ?? "",
            real: request.headers.get("x-real-ip") ?? "",
            cf: request.headers.get("cf-connecting-ip") ?? ""
          })
        }).catch(() => undefined);
      })());
    }
  }

  // Allow the login page and its API through unauthenticated
  if (!pathname.startsWith("/admin") || pathname.startsWith("/admin/login")) {
    return NextResponse.next();
  }

  const session = request.cookies.get("admin_session")?.value;
  const secret = process.env.ADMIN_SECRET ?? "";

  if (!secret || session !== secret) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"]
};
