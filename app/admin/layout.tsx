import type {ReactNode} from "react";
import Link from "next/link";
import {Eye, LayoutDashboard, Mail, Users} from "lucide-react";
import {SignOutButton} from "@/app/admin/sign-out-button";
import {site} from "@/lib/site";
import {BrandMark} from "@/components/brand-mark";

export const metadata = {
  title: "Admin — " + site.nameEn,
  robots: {index: false, follow: false}
};

export default function AdminLayout({children}: {children: ReactNode}) {
  return (
    <div className="admin">
      <aside className="admin__sidebar">
        <BrandMark className="admin__brand" />
        <nav className="admin__nav">
          <Link href="/admin/didban" className="admin__nav-link">
            <LayoutDashboard aria-hidden="true" />
            گزارش‌های دیدبان
          </Link>
          <Link href="/dashboard_2/access-log" className="admin__nav-link">
            <LayoutDashboard aria-hidden="true" />
            گزارش ورودهای رصد
          </Link>
          <Link href="/admin" className="admin__nav-link">
            <LayoutDashboard aria-hidden="true" />
            Dashboard
          </Link>
          <Link href="/admin/visits" className="admin__nav-link">
            <Eye aria-hidden="true" />
            بازدیدکنندگان و IP
          </Link>
          <Link href="/admin/submissions" className="admin__nav-link">
            <Mail aria-hidden="true" />
            Submissions
          </Link>
          <Link href="/admin/team" className="admin__nav-link">
            <Users aria-hidden="true" />
            Team
          </Link>
        </nav>
        <div className="admin__logout-form">
          <SignOutButton />
        </div>
      </aside>
      <main className="admin__main">
        {children}
      </main>
    </div>
  );
}
