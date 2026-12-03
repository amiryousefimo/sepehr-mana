import {ArrowUpLeft, Languages, Menu} from "lucide-react";
import {BrandMark} from "@/components/brand-mark";
import type {SiteContent} from "@/lib/content";
import type {Locale} from "@/lib/site";

type NavItem = {
  id: string;
  label: string;
  href?: string;
};

export function SiteHeader({
  locale,
  content,
  page = "inner"
}: {
  locale: Locale;
  content: SiteContent;
  page?: "home" | "collaboration" | "projects" | "surveys" | "dashboards" | "inner";
}) {
  const otherLocale = locale === "fa" ? "en" : "fa";
  const homeHref = `/${locale}`;
  const surveysHref = `/${locale}/surveys`;
  const overlayHeader =
    page === "home" || page === "collaboration" || page === "projects";
  const otherLocaleHref =
    page === "dashboards"
      ? `/${otherLocale}/dashboards`
      : page === "collaboration"
      ? `/${otherLocale}/collaboration`
      : page === "surveys"
        ? `/${otherLocale}/surveys`
        : page === "projects"
          ? `/${otherLocale}/projects`
          : `/${otherLocale}`;

  const navigation: NavItem[] = [
    {id: "dashboards", label: locale === "fa" ? "داشبوردها" : "Dashboards", href: `/${locale}/dashboards`},
    {id: "hackaton", label: locale === "fa" ? "رویداد هکاتون" : "Hackathon", href: "/hackaton"},
    {id: "oil-club", label: locale === "fa" ? "باشگاه مشتریان" : "Oil Club", href: "/oil-club/"},
    {id: "analysis", label: locale === "fa" ? "تحلیل و طراحی" : "Analysis & design", href: `/${locale}/analysis-and-design`},
    {id: "services", label: content.nav.services},
    {id: "solutions", label: content.nav.solutions},
    {id: "approach", label: content.nav.approach},
    {id: "about", label: content.nav.about},
    {id: "team", label: content.nav.team},
    {id: "surveys", label: content.nav.surveys, href: surveysHref}
  ];

  function navHref(item: NavItem) {
    if (item.href) return item.href;
    return page === "home" ? `#${item.id}` : `${homeHref}#${item.id}`;
  }

  return (
    <header
      className={`site-header${overlayHeader ? "" : " site-header--solid"}`}
    >
      <div className="shell site-header__inner">
        <a className="site-header__brand" href={homeHref} aria-label={content.meta.title}>
          <BrandMark />
        </a>

        <nav className="desktop-nav" aria-label={content.nav.menu}>
          {navigation.map((item) => (
            <a
              href={navHref(item)}
              key={item.id}
              aria-current={(page === "surveys" && item.id === "surveys") || (page === "dashboards" && item.id === "dashboards") ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="site-header__actions">
          <a className="language-link" href={otherLocaleHref} hrefLang={otherLocale}>
            <Languages aria-hidden="true" />
            <span>{content.nav.language}</span>
          </a>
          <a
            className="button button--small button--primary header-cta"
            href={`/${locale}/collaboration`}
            aria-current={page === "collaboration" ? "page" : undefined}
          >
            {content.nav.cta}
            <ArrowUpLeft aria-hidden="true" />
          </a>
          <details className="mobile-menu">
            <summary aria-label={content.nav.menu}>
              <Menu aria-hidden="true" />
            </summary>
            <nav aria-label={content.nav.menu}>
              {navigation.map((item) => (
                <a href={navHref(item)} key={item.id}>
                  {item.label}
                </a>
              ))}
              <a href={otherLocaleHref} hrefLang={otherLocale}>
                {content.nav.language}
              </a>
              <a href={`/${locale}/collaboration`}>{content.nav.cta}</a>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
