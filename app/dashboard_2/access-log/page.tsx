import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {listRasadAccounts, rasadAccountWritesConfigured, rasadPasswordMaximum, rasadPasswordMinimum} from "@/lib/rasad-account-store";
import {rasadAdminSession} from "@/lib/rasad-admin";
import {auditDays, readLoginAudit, type AuditReason, type AuditResult} from "@/lib/rasad-login-audit";
import styles from "./access-log.module.css";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {title: "مدیریت حساب‌ها و گزارش ورودها | رصد", robots: {index: false, follow: false}};

const resultNames: Record<AuditResult, string> = {
  accepted: "ورود موفق", rejected: "ورود ناموفق", blocked: "درخواست رد شد",
  unavailable: "سرویس ورود آماده نبود", report_open: "گزارش باز شد",
  password_changed: "گذرواژه تغییر کرد"
};
const reasonNames: Record<AuditReason, string> = {
  credentials_verified: "اعتبار حساب تأیید و نشست صادر شد",
  wrong_password: "حساب شناخته شد؛ گذرواژه مطابقت نداشت",
  unknown_account: "نام کاربری در حساب‌های رصد پیدا نشد",
  invalid_origin: "مبدأ درخواست مجاز نبود؛ گذرواژه بررسی نشد",
  invalid_form: "فرمت یا حجم درخواست نامعتبر بود؛ گذرواژه بررسی نشد",
  server_not_configured: "تنظیمات ورود مدیر در سرور کامل نبود",
  session_error: "گذرواژه تأیید شد؛ سرور نتوانست نشست بسازد",
  report_loaded: "HTML گزارش برای یک نشست معتبر ارسال شد",
  password_rotated: "گذرواژهٔ حساب با درخواست مدیر تغییر کرد",
  admin_required: "نشست معتبر مدیر رصد در دسترس نبود",
  password_policy: "گذرواژهٔ پیشنهادی شرایط لازم را نداشت",
  password_confirmation: "گذرواژهٔ پیشنهادی و تکرار آن یکسان نبود",
  account_store_unavailable: "ذخیره‌گاه حساب‌ها برای تغییر گذرواژه در دسترس نبود",
  rotation_rate_limited: "تعداد درخواست‌های تغییر گذرواژه از حد مجاز گذشت"
};
const ipLabels = {
  trusted_header: "پراکسی تنظیم‌شده", forwarded_hint: "گزارش پراکسی؛ تأیید نشده", unknown: "در دسترس نیست"
};
const formatter = new Intl.DateTimeFormat("fa-IR", {dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Tehran"});
const accountMessages: Record<string, string> = {
  updated: "گذرواژهٔ حساب انتخاب‌شده تغییر کرد. برای ورود بعدی از گذرواژهٔ جدید استفاده شود.",
  "invalid-current": "گذرواژهٔ فعلی مدیر درست نیست. آن را دوباره وارد کنید.",
  "password-mismatch": "گذرواژهٔ جدید و تکرار آن یکسان نیستند.",
  "password-policy": `گذرواژهٔ جدید باید بین ${rasadPasswordMinimum.toLocaleString("fa-IR")} و ${rasadPasswordMaximum.toLocaleString("fa-IR")} نویسه داشته باشد و شامل نویسهٔ کنترلی یا فقط فاصله نباشد.`,
  "unknown-account": "این حساب در فهرست حساب‌های رصد پیدا نشد. دوباره حساب را انتخاب کنید.",
  unavailable: "ذخیرهٔ گذرواژه در حال حاضر ممکن نیست. کمی بعد دوباره تلاش کنید.",
  "invalid-request": "درخواست تغییر گذرواژه معتبر نبود. فرم را دوباره باز کنید و از همین صفحه اقدام کنید.",
  "rate-limited": "تعداد تلاش‌ها زیاد است. کمی صبر کنید و دوباره تلاش کنید."
};
const roleNames = {admin: "مدیر رصد", viewer: "مشاهده‌گر"};

function AccountManagement({accounts, canWrite, status}: {
  accounts: Awaited<ReturnType<typeof listRasadAccounts>> | null; canWrite: boolean; status?: string;
}) {
  const message = canWrite && status && Object.hasOwn(accountMessages, status) ? accountMessages[status] : undefined;
  return (
    <section id="account-management" className={styles.panel} aria-labelledby="account-title">
      <header className={styles.sectionHead}>
        <h2 id="account-title">مدیریت حساب‌های رصد</h2>
        <p>{canWrite ? "حسابی را از فهرست انتخاب کنید. برای تعیین گذرواژهٔ جدید، گذرواژهٔ فعلی حساب مدیر رصد را وارد کنید." : "نام، نقش و وضعیت گذرواژهٔ حساب‌های ثبت‌شدهٔ رصد را اینجا ببینید."}</p>
      </header>
      {!canWrite && <p className={styles.notice} role="status">فضای ذخیره‌سازی پایدار برای تغییر گذرواژه روی سرور تنظیم نشده است.</p>}
      {message && <p className={status === "updated" ? styles.success : styles.notice} role={status === "updated" ? "status" : "alert"}>{message}</p>}
      {accounts === null ? <p className={styles.notice} role="alert">فهرست حساب‌ها موقتاً در دسترس نیست. در این وضعیت تغییر گذرواژه ممکن نیست.</p>
        : !accounts.length ? <p className={styles.info}>حسابی برای مدیریت پیدا نشد.</p>
        : (
          <div className={canWrite ? styles.accountsGrid : undefined}>
            <div className={styles.scroll}>
              <table className={styles.table}>
                <caption className={styles.caption}>حساب‌های ثبت‌شده</caption>
                <thead><tr><th scope="col">نام کاربری</th><th scope="col">نقش</th><th scope="col">وضعیت گذرواژه</th></tr></thead>
                <tbody>
                  {accounts.map(account => (
                    <tr key={account.username}>
                      <th className={styles.accountName} scope="row"><bdi>{account.username}</bdi></th>
                      <td>{roleNames[account.role]}</td>
                      <td>{account.rotatedAt
                        ? <>آخرین تغییر<small><time dateTime={account.rotatedAt}>{formatter.format(new Date(account.rotatedAt))}</time></small></>
                        : "تغییر ثبت نشده"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {canWrite && <form className={styles.accountForm} action="/dashboard_2/access-log/accounts" method="post" aria-labelledby="password-title">
              <h3 id="password-title">تعیین گذرواژهٔ جدید</h3>
              <label>حساب موردنظر
                <select name="username" defaultValue="" required>
                  <option value="" disabled>انتخاب حساب</option>
                  {accounts.map(account => <option key={account.username} value={account.username} dir="ltr">{account.username} · {roleNames[account.role]}</option>)}
                </select>
              </label>
              <label>گذرواژهٔ فعلی مدیر رصد
                <input name="currentPassword" type="password" dir="ltr" autoComplete="current-password" maxLength={512} required />
              </label>
              <label>گذرواژهٔ جدید
                <input name="newPassword" type="password" dir="ltr" autoComplete="new-password" aria-describedby="password-help" maxLength={rasadPasswordMaximum * 2} required />
              </label>
              <p id="password-help">از یک عبارت طولانی و منحصربه‌فرد استفاده کنید؛ بین {rasadPasswordMinimum.toLocaleString("fa-IR")} و {rasadPasswordMaximum.toLocaleString("fa-IR")} نویسه.</p>
              <label>تکرار گذرواژهٔ جدید
                <input name="confirmPassword" type="password" dir="ltr" autoComplete="new-password" maxLength={rasadPasswordMaximum * 2} required />
              </label>
              <p id="password-session-note">تغییر گذرواژه فقط نشست‌های همین حساب را در رصد پایان می‌دهد. دارندهٔ حساب باید دوباره وارد رصد شود. تغییر گذرواژهٔ مدیر رصد روی گذرواژه یا نشست پنل مدیریت اصلی سایت اثری ندارد.</p>
              <button type="submit" className="button button--primary" aria-describedby="password-session-note">ذخیرهٔ گذرواژهٔ جدید</button>
            </form>}
          </div>
        )}
    </section>
  );
}

export default async function RasadAccessLog({searchParams}: {searchParams: Record<string, string | string[] | undefined>}) {
  if (!await rasadAdminSession()) notFound();
  const query = (key: string, validate: RegExp) => {
    const raw = searchParams[key];
    return typeof raw === "string" && validate.test(raw.trim().toLowerCase()) ? raw.trim().toLowerCase() : undefined;
  };
  const result = typeof searchParams.result === "string" && Object.hasOwn(resultNames, searchParams.result) ? searchParams.result : undefined;
  const account = query("account", /^[a-z0-9][a-z0-9._-]{0,40}$/);
  const ref = query("ref", /^[a-f0-9-]{36}$/);
  const accountStatus = typeof searchParams.accountStatus === "string" ? searchParams.accountStatus : undefined;
  const canWrite = rasadAccountWritesConfigured();
  const [audit, accounts] = await Promise.all([readLoginAudit({result, account, ref}), listRasadAccounts().catch(() => null)]);
  return (
    <main className={styles.page} dir="rtl">
      <div className={styles.inner}>
        <header className={styles.head}>
          <span>فقط مدیران · داشبورد ۲</span>
          <h1>مدیریت حساب‌ها و گزارش ورودها</h1>
          <p>گذرواژهٔ حساب‌های رصد را به‌روز کنید یا رویدادهای ورود را بررسی کنید.</p>
          <nav className={styles.jumpLinks} aria-label="بخش‌های مدیریت رصد">
            <a href="/dashboard_2">بازگشت به رصد</a><a href="#account-management">حساب‌ها</a><a href="#login-events">گزارش ورودها</a>
          </nav>
        </header>
        <AccountManagement accounts={accounts} canWrite={canWrite} status={accountStatus} />
        <section id="login-events" className={styles.panel} aria-labelledby="login-events-title">
          <header className={styles.sectionHead}>
            <h2 id="login-events-title">گزارش ورودها</h2>
            <p>تلاش‌های رسیده به سرور و بازشدن گزارش تا {auditDays.toLocaleString("fa-IR")} روز نمایش داده می‌شوند. برای پیگیری ورود ناموفق، شناسه‌ای را که کاربر دیده جست‌وجو کنید.</p>
          </header>
          <form className={styles.filters} method="get" action="/dashboard_2/access-log#login-events">
            <label>نتیجه<select name="result" defaultValue={result ?? ""}><option value="">همهٔ رویدادها</option>
              {Object.entries(resultNames).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </select></label>
            <label>نام حساب<input dir="ltr" name="account" defaultValue={account} maxLength={41} placeholder="admin" /></label>
            <label>شناسهٔ پیگیری<input dir="ltr" name="ref" defaultValue={ref} maxLength={36} /></label>
            <button className="button button--primary">جست‌وجو</button>
            <a href="/dashboard_2/access-log#login-events">پاک‌کردن فیلترها</a>
          </form>
          <p className={styles.info}>ساعت به وقت تهران است. در حساب مشترک <bdi>admin</bdi> این جدول حساب و IP را نشان می‌دهد؛ نام شخص را از آن نمی‌توان فهمید. «بازشدن گزارش» با «درست بودن گذرواژه» دو رخداد جداست. چیزی که به سرور نرسد در این فهرست دیده نمی‌شود.</p>
          {audit.unavailable && <p role="alert" className={styles.notice}>ذخیره‌گاه رویدادها موقتاً در دسترس نیست. نتیجهٔ خالی در این وضعیت نشان نمی‌دهد که کسی تلاش نکرده است.</p>}
          {audit.partial && <p className={styles.notice}>نمایش محدود به جدیدترین بخش فایل‌ها و ۲۰۰ نتیجه است. برای پیدا کردن رویداد مشخص، نام حساب یا شناسهٔ پیگیری را جست‌وجو کنید.</p>}
          {!audit.events.length && !audit.unavailable && <p className={styles.info}>با این فیلترها رویدادی پیدا نشد.</p>}
          {!!audit.events.length && <div className={styles.scroll}>
            <table className={styles.table}>
              <caption className={styles.caption}>تازه‌ترین رویدادهای مطابق جست‌وجو</caption>
              <thead><tr><th scope="col">زمان</th><th scope="col">حساب</th><th scope="col">IP و منبع آن</th><th scope="col">مسیر</th><th scope="col">نتیجه و علت</th><th scope="col">شناسهٔ پیگیری</th></tr></thead>
              <tbody>{audit.events.map(event => <tr key={event.id}>
                <td><time dateTime={event.time}>{formatter.format(new Date(event.time))}</time></td>
                <td><bdi>{event.account ?? "—"}</bdi></td>
                <td><bdi>{event.ip ?? "—"}</bdi><small>{ipLabels[event.ipSource]}</small></td>
                <td>{event.source === "site-admin" ? "ورود مدیر سایت" : event.source === "rasad-accounts" ? "مدیریت حساب‌های رصد" : "داشبورد رصد"}</td>
                <td><strong data-outcome={event.result}>{resultNames[event.result]}</strong><small>{reasonNames[event.reason]}</small></td>
                <td><a href={`/dashboard_2/access-log?ref=${event.id}#login-events`}><bdi>{event.id}</bdi></a></td>
              </tr>)}</tbody>
            </table>
          </div>}
        </section>
      </div>
    </main>
  );
}
