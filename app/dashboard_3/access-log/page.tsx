import {redirect} from "next/navigation";

export const dynamic = "force-dynamic";

export default function DashboardThreeAccessLog() {
  redirect("/dashboard_2/access-log");
}
