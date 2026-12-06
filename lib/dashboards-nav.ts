export const dashboardPaths = ["/dashboard_1", "/dashboard_2", "/dashboard_3", "/dashboard_4"] as const;

export type DashboardPath = (typeof dashboardPaths)[number];

/**
 * Only same-site dashboard paths may be used as a post-login destination.
 * Anything else (absolute URLs, protocol-relative URLs, other sections) falls
 * back to the dashboard chooser.
 */
export function safeDashboardTarget(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const path = value.trim();
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return null;
  return dashboardPaths.some(base => path === base || path.startsWith(base + "/")) ? path : null;
}

/** Login gate address that remembers where the visitor wanted to go. */
export function gateHref(next?: string) {
  const target = safeDashboardTarget(next);
  return target ? `/dashboards?next=${encodeURIComponent(target)}` : "/dashboards";
}

export const dashboardTitles: Record<DashboardPath, string> = {
  "/dashboard_1": "داشبورد ۱",
  "/dashboard_2": "داشبورد ۲",
  "/dashboard_3": "داشبورد ۳",
  "/dashboard_4": "داشبورد ۴"
};
