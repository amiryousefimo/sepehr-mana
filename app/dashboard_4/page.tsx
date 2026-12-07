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
  title: "داشبورد ۴ | سپهر مانا",
  robots: {index: false, follow: false}
};

export default async function DashboardFourPage() {
  const identity = await rasadIdentity();
  if (!identity) redirect(gateHref("/dashboard_4"));

  return (
    <>
      <a className="skip-link" href="#main">رفتن به محتوای اصلی</a>
      <SiteHeader locale="fa" content={content.fa} page="inner" />
      <main id="main" className={styles.page} dir="rtl">
        <div className={styles.container}>
          <header className={styles.intro}>
            <div>
              <div className={styles.kicker}>داشبوردها / داشبورد ۴ <InlineGuide title="مسیر داشبورد" text="از صفحهٔ داشبوردها می‌توانید داشبورد دیگری انتخاب کنید. این صفحه نسخهٔ کامل حکمرانی مالی با چهارده صفحهٔ تحلیلی و سالنامهٔ رسمی است." /></div>
              <div className={styles.guideRow}><h1>داشبورد ۴</h1><InlineGuide title="داشبورد ۴" text="چهارده صفحهٔ تحلیلی از نمای کلان تا تعاریف و کیفیت داده. با فهرست کنار گزارش بین صفحه‌ها جابه‌جا شوید و با دکمهٔ «نیاز به راهنمایی دارم» یا «راهنمای این صفحه» توضیح سه‌سطحی هر صفحه را ببینید." /></div>
              <p>حکمرانی مالی، سالنامهٔ رسمی و ریسک طرح‌ها. تمام ارقام آزمایشی‌اند.</p>
            </div>
            <div className={styles.guideRow}><GuideModeButton />{<a href="/dashboard_4/report/guide4.html" target="_blank" rel="noopener">دفترچه راهنمای داشبورد ۴ ↗</a>}{identity.admin && <a href="/dashboard_4/access-log">مدیریت حساب‌ها و گزارش ورودها</a>}</div>
            <form className={styles.guideRow} action="/dashboards/session" method="post">
              <a className="button button--secondary" href="/dashboards/select">انتخاب داشبورد</a>
              <button className="button button--secondary" name="action" value="logout">خروج از حساب سایت</button>
              <InlineGuide title="خروج از حساب سایت" text="نشست داشبورد را پایان می‌دهد. اگر از دستگاه مشترک استفاده می‌کنید پس از پایان کار خارج شوید." />
            </form>
          </header>
          <ReportFrame />
        </div>
      </main>
    </>
  );
}
