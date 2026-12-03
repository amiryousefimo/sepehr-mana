import type {Metadata} from "next";
import Link from "next/link";
import {Eye, LogIn, RefreshCw} from "lucide-react";
import {readLoginAudit, type AuditResult} from "@/lib/rasad-login-audit";
import {readVisits, visitDays} from "@/lib/visit-log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "گزارش بازدیدها | پنل مدیریت",
  robots: {index: false, follow: false}
};

const timeFormat = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "short",
  timeStyle: "medium",
  timeZone: "Asia/Tehran"
});

const loginLabels: Record<AuditResult, string> = {
  accepted: "ورود موفق",
  rejected: "گذرواژه اشتباه",
  blocked: "درخواست رد شد",
  unavailable: "سرویس آماده نبود",
  report_open: "باز شدن گزارش",
  password_changed: "تغییر گذرواژه"
};

function stamp(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : timeFormat.format(date);
}

function dayKey(offset: number) {
  return new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10);
}

function isToday(iso: string) {
  return iso.slice(0, 10) === dayKey(0);
}

export default async function AdminVisitsPage() {
  const [visits, logins] = await Promise.all([readVisits(), readLoginAudit({})]);
  const today = visits.events.filter(v => isToday(v.time));
  const uniqueToday = new Set(today.map(v => v.ip ?? "unknown")).size;
  const uniqueAll = new Set(visits.events.map(v => v.ip ?? "unknown")).size;
  const failedLogins = logins.events.filter(e => e.result === "rejected" || e.result === "blocked").length;

  return (
    <div className="admin-page" dir="rtl">
      <header className="admin-page__header">
        <div>
          <h1>گزارش بازدید سایت</h1>
          <p className="admin-pill admin-pill--muted">
            ساعت و نشانی IP بازدیدکنندگان، {visitDays} روز نگهداری می‌شود.
          </p>
        </div>
        <div className="admin-page__actions">
          <Link href="/admin/visits" className="admin-btn admin-btn--ghost">
            <RefreshCw aria-hidden="true" /> به‌روزرسانی
          </Link>
        </div>
      </header>

      <section className="admin-stat-grid">
        <article className="admin-stat-card">
          <span>بازدید امروز</span>
          <strong>{today.length.toLocaleString("fa-IR")}</strong>
        </article>
        <article className="admin-stat-card">
          <span>بازدیدکننده یکتای امروز</span>
          <strong>{uniqueToday.toLocaleString("fa-IR")}</strong>
        </article>
        <article className="admin-stat-card">
          <span>یکتای {visitDays} روز</span>
          <strong>{uniqueAll.toLocaleString("fa-IR")}</strong>
        </article>
        <article className="admin-stat-card">
          <span>ورود ناموفق به پنل</span>
          <strong className={failedLogins ? "admin-stat-card__value--ok" : undefined}>
            {failedLogins.toLocaleString("fa-IR")}
          </strong>
        </article>
      </section>

      <h2>
        <Eye aria-hidden="true" /> آخرین بازدیدها
      </h2>
      {visits.unavailable && <p className="admin-status admin-status--err">بخشی از فایل‌های لاگ خوانده نشد.</p>}
      {!visits.events.length ? (
        <p className="admin-empty">هنوز بازدیدی ثبت نشده است. اولین بازدید چند ثانیه پس از انتشار ثبت می‌شود.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>زمان (تهران)</th>
                <th>مسیر</th>
                <th>IP</th>
                <th>دقت IP</th>
                <th>مرورگر</th>
                <th>مبدأ</th>
              </tr>
            </thead>
            <tbody>
              {visits.events.map((event, index) => (
                <tr key={event.time + event.path + index}>
                  <td dir="ltr">{stamp(event.time)}</td>
                  <td dir="ltr">{event.path}</td>
                  <td dir="ltr">{event.ip ?? "نامشخص"}</td>
                  <td>
                    <span className={event.ipSource === "unknown" ? "admin-pill admin-pill--muted" : "admin-pill admin-pill--ok"}>
                      {event.ipSource === "cloudflare" ? "کلادفلر" : event.ipSource === "real_ip" ? "هدر پروکسی"
                        : event.ipSource === "forwarded_client" ? "زنجیره پروکسی" : "نامشخص"}
                    </span>
                  </td>
                  <td>{event.browser}</td>
                  <td dir="ltr">{event.referer ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>
        <LogIn aria-hidden="true" /> ورودهای پنل مدیریت
      </h2>
      {!logins.events.length ? (
        <p className="admin-empty">ورودی ثبت نشده است.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>زمان (تهران)</th>
                <th>نتیجه</th>
                <th>IP</th>
                <th>حساب</th>
              </tr>
            </thead>
            <tbody>
              {logins.events.slice(0, 100).map(event => (
                <tr key={event.id}>
                  <td dir="ltr">{stamp(event.time)}</td>
                  <td>
                    <span className={event.result === "accepted" ? "admin-pill admin-pill--ok" : "admin-pill admin-pill--muted"}>
                      {loginLabels[event.result] ?? event.result}
                    </span>
                  </td>
                  <td dir="ltr">{event.ip ?? "نامشخص"}</td>
                  <td dir="ltr">{event.account ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="admin-pill admin-pill--muted">
        IP از هدر <code>x-forwarded-for</code> خوانده می‌شود. اگر سرور پشت پروکسی دیگری باشد، مقدار ممکن است آی‌پی پروکسی را نشان دهد.
      </p>
    </div>
  );
}
