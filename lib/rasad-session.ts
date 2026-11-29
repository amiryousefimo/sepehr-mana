import {createHmac, timingSafeEqual} from "node:crypto";
import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {rasadAdminName, rasadAdminSession} from "@/lib/rasad-admin";
import {rasadAccountVersion} from "@/lib/rasad-account-store";

const cookieName = "rasad_session";
const lifetime = 8 * 60 * 60;
export const noStore = {"Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow"};

function signature(value: string) {
  const secret = process.env.ADMIN_SECRET;
  return secret ? createHmac("sha256", secret).update("rasad-view-v1:" + value).digest("base64url") : null;
}

function equal(left: string, right: string) {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

export async function rasadIdentity(): Promise<{username: string; admin: boolean} | null> {
  if (await rasadAdminSession()) return {username: rasadAdminName, admin: true};
  const raw = cookies().get(cookieName)?.value;
  const parts = raw?.split("~") ?? [];
  if (parts.length !== 3) return null;
  const [name, expiry, mac] = parts;
  if (name === rasadAdminName || !/^\d{10}$/.test(expiry) || Number(expiry) <= Date.now() / 1000) return null;
  const version = await rasadAccountVersion(name);
  const expected = version && signature(`${name}.${expiry}:${version}`);
  return expected && equal(mac, expected) ? {username: name, admin: false} : null;
}

export function configuredOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (origin === "https://tgsepma.com") return origin;
  if (origin && process.env.RASAD_SITE_ORIGIN && origin === process.env.RASAD_SITE_ORIGIN) return origin;
  if (origin && /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/.test(origin) && new URL(origin).host === request.headers.get("host")) return origin;
  return null;
}

export function setViewSession(response: NextResponse, origin: string, name?: string, version?: string) {
  let token = "";
  if (name) {
    const expiry = Math.floor(Date.now() / 1000) + lifetime;
    const mac = version && signature(`${name}.${expiry}:${version}`);
    if (!mac) return false;
    token = `${name}~${expiry}~${mac}`;
  }
  response.cookies.set(cookieName, token, {
    httpOnly: true, secure: origin.startsWith("https:"), sameSite: "strict", path: "/dashboard_2", maxAge: name ? lifetime : 0
  });
  return true;
}
