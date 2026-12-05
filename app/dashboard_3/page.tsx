import type {Metadata} from "next";
import {redirect} from "next/navigation";
import {SiteHeader} from "@/components/site-header";
import {content} from "@/lib/content";
import {rasadIdentity} from "@/lib/rasad-session";
import {gateHref} from "@/lib/dashboards-nav";
import {ReportFrame} from "./report-frame";
import {GuideModeButton, InlineGuide} from "../dashboard_2/inline-guide";
import styles from "../dashboard_2/dashboard.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "داشبورد ۳ | سپهر مانا",
  robots: {index: false, follow: false}
};

export default async function DashboardThreePage() {
  const identity = await rasadIdentity();
  if (!identity) redirect(gateHref("/dashboard_3"));

  return (
    <>
      <a className="skip-link" href="#main">رفتن به محتوای اصلی</a>
      <SiteHeader locale="fa" content={content.fa} page="inner" />
      <main id="main" className={styles.page} dir="rtl">
        <div className={styles.container}>
          <header className={styles.intro}>
            <div>
              <div className={styles.kicker}>داشبوردها / داشبورد ۳ <InlineGuide title="مسیر داشبورد" text="از صفحهٔ داشبوردها می‌توانید داشبورد دیگری انتخاب کنید. این صفحه نمای اجرایی و جمع‌بندی شاخص‌های کلان است." /></div>
              <div className={styles.guideRow}><h1>داشبورد ۳</h1><InlineGuide title="داشبورد ۳" text="پس از ورود، «حکمرانی» را برای دیدن آمار کل و «پروفایل فرد» را برای یک پروندهٔ نمونه انتخاب کنید. علامت سؤال کنار هر گزارش یا شاخص، روش خواندن و محاسبه را توضیح می‌دهد." /></div>
              <p>۲۵ گزارش تعاملی حکمرانی و پرونده‌های نمونه. تمام ارقام و پرونده‌ها آزمایشی‌اند.</p>
            </div>
            <div className={styles.guideRow}><GuideModeButton />{<a href="/dashboard_3/report/guide.html" target="_blank" rel="noopener">دفترچه راهنمای رصد ↗</a>}{identity.admin && <a href="/dashboard_3/access-log">مدیریت حساب‌ها و گزارش ورودها</a>}</div>
            <form className={styles.guideRow} action="/dashboards/session" method="post">
              <a className="button button--secondary" href="/dashboards/select">انتخاب داشبورد</a>
              <button className="button button--secondary" name="action" value="logout">خروج از حساب سایت</button>
              <InlineGuide title="خروج از حساب سایت" text="نشست داشبورد را پایان می‌دهد. اگر از دستگاه مشترک استفاده می‌کنید پس از پایان کار خارج شوید؛ برای دیدن دوبارهٔ گزارش، ورود لازم است." />
            </form>
          </header>
          <ReportFrame />
        </div>
      </main>
    </>
  );
}
