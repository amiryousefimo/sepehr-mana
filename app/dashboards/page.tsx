import type {Metadata} from "next";
import {redirect} from "next/navigation";
import {rasadIdentity} from "@/lib/rasad-session";
import {safeDashboardTarget} from "@/lib/dashboards-nav";
import styles from "./dashboards.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "داشبوردها | تکاپوگران سپهر مانا",
  robots: {index: false, follow: false, nocache: true}
};

const messages: Record<string, string> = {
  invalid: "نام کاربری یا گذرواژه درست نیست. دوباره تلاش کنید.",
  unavailable: "ورود در این لحظه ممکن نیست. کمی بعد دوباره تلاش کنید.",
  loggedout: "از حساب خارج شدید."
};

export default async function DashboardsGate({searchParams}: {searchParams: {status?: string; ref?: string; next?: string}}) {
  const next = safeDashboardTarget(searchParams.next);
  if (await rasadIdentity()) redirect(next ?? "/dashboards/select");

  const status = typeof searchParams.status === "string" ? searchParams.status : "";
  const message = Object.hasOwn(messages, status) ? messages[status] : "";
  const reference = typeof searchParams.ref === "string" && /^[a-f0-9-]{36}$/.test(searchParams.ref) ? searchParams.ref : "";

  return (
    <main className={styles.shell} dir="rtl">
      <div className={styles.wrap}>
        <div className={styles.brand}>
          <span className={styles.brandMark}><img src="/company-logo.jpeg" alt="تکاپوگران سپهر مانا" /></span>
          <span className={styles.brandText}>
            <strong>تکاپوگران سپهر مانا</strong>
            <span>داشبوردهای تحلیلی</span>
          </span>
        </div>

        <section className={`${styles.card} ${styles.loginCard}`} aria-labelledby="gate-title">
          <p className={styles.eyebrow}>دسترسی خصوصی</p>
          <h1 id="gate-title">ورود به داشبوردها</h1>
          <p className={styles.sub}>برای دیدن داشبوردها، نام کاربری و گذرواژهٔ خود را وارد کنید. پس از ورود، داشبورد مورد نظر را انتخاب می‌کنید.</p>

          <form className={styles.form} action="/dashboards/session" method="post">
            {next && <input type="hidden" name="next" value={next} />}
            <div className={styles.field}>
              <label htmlFor="gate-username">نام کاربری</label>
              <input id="gate-username" name="username" autoComplete="username" dir="ltr" required maxLength={41} autoFocus />
            </div>
            <div className={styles.field}>
              <label htmlFor="gate-password">گذرواژه</label>
              <input id="gate-password" name="password" type="password" autoComplete="current-password" dir="ltr" required />
            </div>
            {message && (
              <p className={styles.error} role="alert">
                {message}
                {reference && <> شناسهٔ پیگیری: <code>{reference}</code></>}
              </p>
            )}
            <button className={styles.submit} type="submit">ورود</button>
          </form>

          <p className={styles.aside}>حساب ندارید؟ برای دریافت دسترسی، از <a href="/fa">صفحهٔ اصلی سایت</a> با ما در تماس باشید.</p>
        </section>
      </div>
    </main>
  );
}
