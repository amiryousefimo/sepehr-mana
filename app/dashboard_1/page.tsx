import type {Metadata} from "next";
import {redirect} from "next/navigation";
import {gunzipSync} from "node:zlib";
import {readFile} from "node:fs/promises";
import {join} from "node:path";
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

type Meta = {
  asOf?: string;
  dims?: Record<string, unknown[]>;
};

/** Optional context for the not-yet-configured state; never blocks the page. */
async function readMeta(): Promise<Meta | null> {
  try {
    const raw = await readFile(join(process.cwd(), "reports", "rasad", "meta.json.gz"));
    return JSON.parse(gunzipSync(raw).toString("utf8")) as Meta;
  } catch {
    return null;
  }
}

export default async function DashboardOnePage() {
  const identity = await rasadIdentity();
  if (!identity) redirect(gateHref("/dashboard_1"));

  const embedUrl = readPowerBiEmbed(process.env.POWERBI_EMBED_URL);
  const reportTitle = process.env.POWERBI_REPORT_TITLE?.trim().slice(0, 100) || "داشبورد ۱";
  const meta = embedUrl ? null : await readMeta();
  const count = (name: string) => (Array.isArray(meta?.dims?.[name]) ? meta!.dims![name].length : null);
  const facts = meta ? [
    {label: "دوره‌های داده", value: count("Period")},
    {label: "شعبه‌ها", value: count("BranchDirectory")},
    {label: "مناطق", value: count("Region")},
    {label: "نوع سابقه", value: count("HistoryType")}
  ].filter(fact => fact.value !== null) : [];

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
              <p>گزارش مدیریتی این داشبورد در قاب مستقل نمایش داده می‌شود.</p>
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

          {embedUrl ? <ReportFrame src={embedUrl} title={reportTitle} /> : (
            <section className={styles.empty} aria-labelledby="report-unavailable">
              <h2 id="report-unavailable">گزارش این داشبورد هنوز وصل نشده است</h2>
              <p>
                برای نمایش، آدرس Secure Embed گزارش Power BI در تنظیمات سرور در متغیر
                <bdi> POWERBI_EMBED_URL </bdi>
                قرار می‌گیرد. تا آن زمان، دادهٔ تحلیلی و دو داشبورد دیگر در دسترس‌اند.
              </p>
              {facts.length > 0 && (
                <ul className={styles.facts}>
                  {facts.map(fact => (
                    <li key={fact.label}>
                      <span>{fact.value!.toLocaleString("fa-IR")}</span>
                      {fact.label}
                    </li>
                  ))}
                </ul>
              )}
              <div className={styles.row}>
                <a className="button button--secondary" href="/dashboards/select">بازگشت به فهرست داشبوردها</a>
              </div>
            </section>
          )}
        </div>
      </main>
    </>
  );
}
