import type {Metadata} from "next";
import {redirect} from "next/navigation";
import {rasadIdentity} from "@/lib/rasad-session";
import styles from "../dashboards.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "انتخاب داشبورد | تکاپوگران سپهر مانا",
  robots: {index: false, follow: false, nocache: true}
};

const dashboards = [
  {
    href: "/dashboard_1",
    title: "داشبورد ۱",
    lead: "گزارش مدیریتی",
    body: "نمای کلان برای جلسه‌های مدیریتی؛ یک گزارش تحلیلی آماده در قاب مستقل."
  },
  {
    href: "/dashboard_2",
    title: "داشبورد ۲",
    lead: "تحلیل تعاملی",
    body: "گزارش‌های تعاملی، پروفایل پرونده‌ها و دفترچهٔ راهنمای کامل با فیلترهای آزاد."
  },
  {
    href: "/dashboard_3",
    title: "داشبورد ۳",
    lead: "نمای اجرایی",
    body: "جمع‌بندی شاخص‌های کلان و مسیر منابع و مصارف برای مرور سریع مدیریتی."
  },
  {
    href: "/dashboard_4",
    title: "داشبورد ۴",
    lead: "نسخهٔ کامل",
    body: "چهارده صفحهٔ تحلیلی از خلاصهٔ اجرایی و نقدینگی تا ریسک، سناریو و تعاریف کیفیت داده، همراه با سالنامهٔ رسمی و راهنمای سه‌سطحی."
  }
];

export default async function DashboardsSelectPage() {
  const identity = await rasadIdentity();
  if (!identity) redirect("/dashboards?next=/dashboards/select");

  return (
    <main className={styles.shell} dir="rtl">
      <div className={styles.wrap}>
        <div className={styles.topbar}>
          <div className={styles.brand}>
            <span className={styles.brandMark}><img src="/company-logo.jpeg" alt="تکاپوگران سپهر مانا" /></span>
            <span className={styles.brandText}>
              <strong>تکاپوگران سپهر مانا</strong>
              <span>داشبوردهای تحلیلی</span>
            </span>
          </div>
          <div className={styles.actions}>
            {identity.admin && <a className={styles.ghost} href="/dashboard_2/access-log">مدیریت حساب‌ها و گزارش ورودها</a>}
            <form action="/dashboards/session" method="post">
              <button className={styles.ghost} name="action" value="logout">خروج</button>
            </form>
          </div>
        </div>

        <section className={styles.card} aria-labelledby="select-title">
          <p className={styles.eyebrow}>خوش آمدید، {identity.username}</p>
          <h1 id="select-title">کدام داشبورد را باز می‌کنید؟</h1>
          <p className={styles.sub}>
            هر داشبورد مستقل است و در صفحهٔ خودش باز می‌شود. با یک بار ورود به همهٔ داشبوردها دسترسی دارید و لازم نیست دوباره وارد شوید.
          </p>

          <div className={styles.grid}>
            {dashboards.map((item, index) => (
              <a key={item.href} className={styles.dash} href={item.href}>
                <span className={styles.num}>{["۱", "۲", "۳", "۴"][index]}</span>
                <h2>{item.title}</h2>
                <p><b className={styles.lead}>{item.lead}</b> — {item.body}</p>
                <span className={styles.open}>باز کردن داشبورد ←</span>
              </a>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
