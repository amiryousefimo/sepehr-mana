import {NextResponse} from "next/server";
import {rasadAdminName, setRasadAdminSession} from "@/lib/rasad-admin";
import {validateRasadPassword} from "@/lib/rasad-account-store";
import {readAuthBody} from "@/lib/rasad-auth-forms";
import {recordLogin, type AuditReason, type AuditResult} from "@/lib/rasad-login-audit";
import {configuredOrigin, noStore, setViewSession} from "@/lib/rasad-session";
import {safeDashboardTarget} from "@/lib/dashboards-nav";

export const runtime = "nodejs";

/**
 * Single sign-in point for every dashboard. One accepted password issues the
 * shared view session, so the visitor can then open dashboard 1, 2 or 3.
 */
export async function POST(request: Request) {
  const audit = (result: AuditResult, reason: AuditReason, account: string | null = null) => recordLogin(request, "rasad", result, reason, account);
  const origin = configuredOrigin(request);
  if (!origin) {
    const ref = await audit("blocked", "invalid_origin");
    return new Response("درخواست از مبدأ نامعتبر است.", {status: 403, headers: {...noStore, "X-Rasad-Event": ref}});
  }

  const parsed = await readAuthBody(request, "application/x-www-form-urlencoded");
  if (parsed.status !== 200) {
    const ref = await audit("blocked", "invalid_form");
    return new Response("فرم ورود نامعتبر است.", {status: parsed.status, headers: {...noStore, "X-Rasad-Event": ref}});
  }

  const fields = new URLSearchParams(parsed.body);
  const next = safeDashboardTarget(fields.get("next"));

  const send = (path: string, status?: "invalid" | "unavailable" | "loggedout", ref?: string) => {
    const target = new URL(path, origin);
    if (status) target.searchParams.set("status", status);
    if (status && next && path === "/dashboards") target.searchParams.set("next", next);
    if (status && ref) target.searchParams.set("ref", ref);
    return NextResponse.redirect(target, {status: 303, headers: {...noStore, ...(ref ? {"X-Rasad-Event": ref} : {})}});
  };

  const secure = origin.startsWith("https:");

  if (fields.get("action") === "logout") {
    const response = send("/dashboards", "loggedout");
    setViewSession(response, origin);
    setRasadAdminSession(response, secure);
    response.cookies.set("admin_session", "", {path: "/", maxAge: 0, httpOnly: true, secure});
    return response;
  }

  const username = (fields.get("username") ?? "").trim().toLowerCase();
  const password = fields.get("password") ?? "";
  const account = /^[a-z0-9][a-z0-9._-]{0,40}$/.test(username) ? username : null;
  const admin = username === rasadAdminName;
  const {status: outcome, version} = await validateRasadPassword(username, password);

  if (outcome === "unavailable" || outcome === "store_unavailable") {
    const ref = await audit("unavailable", outcome === "store_unavailable" ? "account_store_unavailable" : "server_not_configured", account);
    return send("/dashboards", "unavailable", ref);
  }
  if (outcome !== "accepted") {
    const ref = await audit("rejected", outcome, account);
    return send("/dashboards", "invalid", ref);
  }

  const response = send(next ?? "/dashboards/select");
  const issued = admin ? setRasadAdminSession(response, secure, version) : setViewSession(response, origin, username, version);
  if (!issued) {
    const ref = await audit("unavailable", "session_error", account);
    return send("/dashboards", "unavailable", ref);
  }
  if (admin) setViewSession(response, origin);
  else setRasadAdminSession(response, secure);
  const ref = await audit("accepted", "credentials_verified", account);
  response.headers.set("X-Rasad-Event", ref);
  return response;
}
