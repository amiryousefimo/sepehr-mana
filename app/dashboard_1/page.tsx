import type {Metadata} from "next";
import {redirect} from "next/navigation";
import {SiteHeader} from "@/components/site-header";
import {content} from "@/lib/content";
import {readPowerBiEmbed} from "@/lib/powerbi-embed";
import {rasadIdentity} from "@/lib/rasad-session";
import {gateHref} from "@/lib/dashboards-nav";
import {ReportFrame} from "./report-frame";
import styles from "./dashboard.module.css";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "داشبورد ۱ | سپهر مانا",
  robots: {index: false, follow: false}
};

/**
 * نسخهٔ وب معادل گزارش Power BI. تا وقتی آدرس Secure Embed روی سرور تنظیم
 * نشده باشد، همین گزارش از بستهٔ دادهٔ محلی و بدون حساب مایکروسافت نمایش
 * داده می‌شود؛ پس صفحه هرگز به حالت «وصل نشده» نمی‌افتد.
 */
const localReport = "/dashboard_3/report/index.html";

export default async function DashboardOnePage() {
  const identity = await rasadIdentity();
  if (!identity) redirect(gateHref("/dashboard_1"));

  const embedUrl = readPowerBiEmbed(process.env.POWERBI_EMBED_URL);
  const reportTitle = process.env.POWERBI_REPORT_TITLE?.trim().slice(0, 100) || "داشبورد ۱";

  return (
    <>
      <a className="skip-link" href="#main">رفتن به محتوای اصلی</a>
      <SiteHeader locale="fa" content={content.fa} page="inner" />
      <main id="main" className={styles.page} dir="rtl">
        <div className={styles.container}>
          <header className={styles.intro}>
            <div>
              <p className={styles.kicker}>داشبوردها / داشبورد ۱</p>
              <h1>{reportTitle}</h1>
              <p>گزارش مدیریتی حکمرانی مالی در قاب مستقل نمایش داده می‌شود.</p>
            </div>
            <div className={styles.row}>
              <a className="button button--secondary" href="/dashboards/select">انتخاب داشبورد</a>
              <form action="/dashboards/session" method="post">
                <button className="button button--secondary" name="action" value="logout">خروج از حساب سایت</button>
              </form>
              {embedUrl && (
                <a className="button button--primary" href={embedUrl} target="_blank" rel="noopener noreferrer">
                  باز کردن در پنجرهٔ جدا ↗
                </a>
              )}
            </div>
          </header>

          {embedUrl ? (
            <ReportFrame src={embedUrl} title={reportTitle} kind="powerbi" />
          ) : (
            <>
              <p className={styles.note}>
                نسخهٔ وب همان گزارش؛ همهٔ فصل‌ها، فیلترها و راهنماها داخل همین قاب کار می‌کنند و برای دیدنشان به حساب
                مایکروسافت نیازی نیست. اگر آدرس Secure Embed روی سرور تنظیم شود، همین صفحه گزارش Power BI را نشان می‌دهد.
              </p>
              <ReportFrame src={localReport} title={reportTitle} kind="local" />
            </>
          )}
        </div>
      </main>
    </>
  );
}
