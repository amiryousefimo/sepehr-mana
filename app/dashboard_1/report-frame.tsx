"use client";

import {useEffect, useState} from "react";
import styles from "./dashboard.module.css";

type FrameState = "loading" | "loaded" | "slow" | "failed";
type Kind = "powerbi" | "local";

export function ReportFrame({src, title, kind = "powerbi"}: {src: string; title: string; kind?: Kind}) {
  const [mounted, setMounted] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<FrameState>("loading");
  const remote = kind === "powerbi";

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!mounted || state !== "loading") return;
    const timer = window.setTimeout(() => setState("slow"), remote ? 15000 : 25000);
    return () => window.clearTimeout(timer);
  }, [mounted, state, attempt, remote]);

  const retry = () => {
    setState("loading");
    setAttempt(previous => previous + 1);
  };
  const showRecovery = state === "slow" || state === "failed";

  return (
    <section aria-label="گزارش تعاملی">
      <div className={styles.viewer}>
        <div className={styles.frame} aria-busy={state === "loading"}>
          {mounted && (
            <iframe
              key={attempt}
              title={remote ? title + " — Power BI" : title}
              src={src}
              allowFullScreen
              referrerPolicy="no-referrer"
              onLoad={() => setState("loaded")}
              onError={() => setState("failed")}
            />
          )}
        </div>
        <div className={state === "loading" ? undefined : styles.status} role="status">
          {state === "loading" && (
            <p className={styles.loading}>{remote ? "در حال بارگذاری Power BI…" : "در حال آماده‌سازی گزارش…"}</p>
          )}
          {state === "slow" && (remote
            ? "پاسخ Power BI طول کشیده است. کمی صبر کنید یا گزارش را در تب جدید باز کنید."
            : "بارگذاری گزارش طول کشیده است. دوباره تلاش کنید.")}
          {state === "failed" && (remote
            ? "ارتباط با Power BI برقرار نشد. دوباره تلاش کنید یا گزارش را در تب جدید باز کنید."
            : "گزارش باز نشد. دوباره تلاش کنید.")}
        </div>
      </div>
      {showRecovery && <button className="button button--secondary" type="button" onClick={retry}>تلاش دوباره</button>}
      <p className={styles.help}>
        {remote
          ? "اگر صفحهٔ ورود باز نمی‌شود، گزارش را در تب جدید باز کنید. اگر Power BI خطای دسترسی نشان می‌دهد، از مالک گزارش بخواهید به حساب سازمانی شما مجوز بدهد."
          : "این گزارش از بستهٔ دادهٔ محلی خوانده می‌شود؛ با دکمهٔ «نیاز به راهنمایی دارم» داخل گزارش، توضیح هر بخش را ببینید."}
      </p>
    </section>
  );
}
