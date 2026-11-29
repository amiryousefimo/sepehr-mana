import {NextResponse} from "next/server";
import {RasadAccountError, rotateRasadPassword} from "@/lib/rasad-account-store";
import {rasadAdminSessionVersion, setRasadAdminSession} from "@/lib/rasad-admin";
import {readAuthBody} from "@/lib/rasad-auth-forms";
import {recordLogin, type AuditReason, type AuditResult} from "@/lib/rasad-login-audit";
import {configuredOrigin, noStore, setViewSession} from "@/lib/rasad-session";

export const runtime = "nodejs";

const keys = ["username", "currentPassword", "newPassword", "confirmPassword"] as const;
const usernamePattern = /^[a-z0-9][a-z0-9._-]{0,40}$/;
const attempted = new Map<string, {until: number; count: number}>();
const attemptWindow = 5 * 60 * 1000;
const attemptLimit = 8;

function reserveAttempt(version: string) {
  const now = Date.now();
  for (const [key, entry] of attempted) if (entry.until <= now) attempted.delete(key);
  const entry = attempted.get(version) ?? {until: now + attemptWindow, count: 0};
  if (entry.count >= attemptLimit) return false;
  entry.count++;
  attempted.set(version, entry);
  return true;
}

type FormStatus = "updated" | "invalid-current" | "password-mismatch" | "password-policy" |
  "unknown-account" | "unavailable" | "invalid-request" | "rate-limited";

export async function POST(request: Request) {
  const audit = (result: AuditResult, reason: AuditReason, account: string | null = null) =>
    recordLogin(request, "rasad-accounts", result, reason, account);
  const origin = configuredOrigin(request);
  if (!origin) {
    const ref = await audit("blocked", "invalid_origin");
    return new Response("درخواست از مبدأ نامعتبر است.", {status: 403, headers: {...noStore, "X-Rasad-Event": ref}});
  }
  const sessionVersion = await rasadAdminSessionVersion();
  if (!sessionVersion) {
    const ref = await audit("blocked", "admin_required");
    return new Response("دسترسی مدیر رصد لازم است.", {status: 403, headers: {...noStore, "X-Rasad-Event": ref}});
  }

  const redirect = (status: FormStatus, ref: string, admin = false) => {
    const target = new URL(admin ? "/dashboard_2" : "/dashboard_2/access-log", origin);
    target.searchParams.set("accountStatus", status);
    if (!admin) target.hash = "account-management";
    return NextResponse.redirect(target, {status: 303, headers: {...noStore, "X-Rasad-Event": ref}});
  };
  const parsed = await readAuthBody(request, "application/x-www-form-urlencoded", 8192);
  if (parsed.status !== 200) return redirect("invalid-request", await audit("blocked", "invalid_form"));
  const fields = new URLSearchParams(parsed.body);
  if (keys.some(key => fields.getAll(key).length !== 1) || [...fields.keys()].length !== keys.length) {
    return redirect("invalid-request", await audit("blocked", "invalid_form"));
  }
  const username = fields.get("username") ?? "";
  const currentPassword = fields.get("currentPassword") ?? "";
  const newPassword = fields.get("newPassword") ?? "";
  const confirmPassword = fields.get("confirmPassword") ?? "";
  if (!usernamePattern.test(username) || !currentPassword) {
    return redirect("invalid-request", await audit("blocked", "invalid_form"));
  }
  if (newPassword !== confirmPassword) {
    return redirect("password-mismatch", await audit("rejected", "password_confirmation", username));
  }
  if (!reserveAttempt(sessionVersion)) {
    return redirect("rate-limited", await audit("blocked", "rotation_rate_limited", "admin"));
  }

  try {
    const changed = await rotateRasadPassword(username, newPassword, {currentPassword, sessionVersion});
    attempted.delete(sessionVersion);
    const isAdmin = changed.role === "admin";
    const response = redirect("updated", await audit("password_changed", "password_rotated", username), isAdmin);
    if (isAdmin) {
      setRasadAdminSession(response, origin.startsWith("https:"));
      setViewSession(response, origin);
    }
    return response;
  } catch (error) {
    const code = error instanceof RasadAccountError ? error.code : "store_unavailable";
    if (code === "wrong_password") return redirect("invalid-current", await audit("rejected", "wrong_password", "admin"));
    if (code === "unknown_account") return redirect("unknown-account", await audit("rejected", "unknown_account", username));
    if (code === "invalid_password") return redirect("password-policy", await audit("rejected", "password_policy", username));
    return redirect("unavailable", await audit("unavailable", "account_store_unavailable", username));
  }
}
