import {createHash, createHmac, randomBytes, timingSafeEqual} from "node:crypto";
import {cookies} from "next/headers";
import type {NextResponse} from "next/server";
import {rasadAccountVersion, rasadAdminAccount} from "@/lib/rasad-account-store";

export const rasadAdminName = rasadAdminAccount;
const adminCookie = "rasad_admin";
const lifetime = 8 * 60 * 60;

export function secureEqual(left: string, right: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(left), digest(right));
}

export function checkAdminPassword(password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !process.env.ADMIN_SECRET) return "unavailable";
  return secureEqual(password, expected) ? "accepted" : "wrong_password";
}

function legacySignature(payload: string) {
  const secret = process.env.ADMIN_SECRET;
  const password = process.env.ADMIN_PASSWORD;
  return secret && password
    ? createHmac("sha256", secret).update("rasad-admin-v1:").update(password).update(":").update(payload).digest("base64url")
    : null;
}

function signature(payload: string, version: string) {
  const secret = process.env.ADMIN_SECRET;
  return secret ? createHmac("sha256", secret).update("rasad-admin-v2:").update(version).update(":").update(payload).digest("base64url") : null;
}

export function siteAdminSession() {
  const value = cookies().get("admin_session")?.value;
  const secret = process.env.ADMIN_SECRET;
  return !!value && !!secret && secureEqual(value, secret);
}

export async function rasadAdminSessionVersion() {
  const value = cookies().get(adminCookie)?.value;
  const siteAdmin = siteAdminSession();
  if (!value && !siteAdmin) return null;
  const version = await rasadAccountVersion(rasadAdminName);
  if (!version) return null;
  const bootstrap = version.startsWith("bootstrap:");
  if (siteAdmin && bootstrap) return version;
  if (!value) return null;
  const modern = value.startsWith("r2.");
  if (!modern && !bootstrap) return null;
  const [expiry, nonce, mac] = (modern ? value.slice(3) : value).split(".");
  if (!/^\d{10}$/.test(expiry) || Number(expiry) <= Date.now() / 1000 ||
      !/^[A-Za-z0-9_-]{22}$/.test(nonce ?? "") || !/^[A-Za-z0-9_-]{43}$/.test(mac ?? "") ||
      value !== `${modern ? "r2." : ""}${expiry}.${nonce}.${mac}`) return null;
  const payload = `${expiry}.${nonce}`;
  const expected = modern ? signature(payload, version) : legacySignature(payload);
  return expected && secureEqual(mac, expected) ? version : null;
}

export async function rasadAdminSession() {
  return !!await rasadAdminSessionVersion();
}

export function setRasadAdminSession(response: NextResponse, secure: boolean, version?: string) {
  let token = "";
  if (version) {
    const payload = `${Math.floor(Date.now() / 1000) + lifetime}.${randomBytes(16).toString("base64url")}`;
    const mac = signature(payload, version);
    if (!mac) return false;
    token = "r2." + payload + "." + mac;
  }
  response.cookies.set(adminCookie, token, {
    httpOnly: true, secure, sameSite: "strict", path: "/dashboard_2", maxAge: version ? lifetime : 0
  });
  return true;
}
