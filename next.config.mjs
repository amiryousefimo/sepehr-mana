import createNextIntlPlugin from "next-intl/plugin";

const didbanFiles = ["./didban/*.py", "./didban/bank.json", "./didban/static/**/*", "./didban/vendor/**/*"];
const nextConfig = {
  output: "standalone",
  experimental: {
    outputFileTracingIncludes: {
      "/didban/**": didbanFiles,
      "/api/admin/didban": didbanFiles,
      "/api/admin/didban/**": didbanFiles,
      "/dashboard_2/report/**": ["./reports/rasad/**/*"],
      "/dashboard_3/report/**": ["./reports/rasad3/**/*", "./reports/rasad/**/*"],
      "/dashboard_4/report/**": ["./reports/rasad4/**/*"],
      "/dashboard_1": ["./reports/rasad/meta.json.gz"],
    },
  },
  async headers() {
    return [{
      source: "/dashboard_1",
      headers: [
        {key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-src 'self' https://app.powerbi.com; frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"},
        {key: "Cache-Control", value: "private, no-store"},
        {key: "X-Robots-Tag", value: "noindex, nofollow"}
      ]
    }, {
      source: "/dashboard_2",
      headers: [
        {key: "Content-Security-Policy", value: "frame-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"},
        {key: "Cache-Control", value: "private, no-store"},
        {key: "X-Robots-Tag", value: "noindex, nofollow"}
      ]
    }, {
      source: "/dashboard_2/access-log",
      headers: [
        {key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'"},
        {key: "Cache-Control", value: "private, no-store"},
        {key: "X-Robots-Tag", value: "noindex, nofollow"}
      ]
    }, {
      source: "/dashboard_3",
      headers: [
        {key: "Content-Security-Policy", value: "frame-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"},
        {key: "Cache-Control", value: "private, no-store"},
        {key: "X-Robots-Tag", value: "noindex, nofollow"}
      ]
    }, {
      source: "/dashboards",
      headers: [
        {key: "Cache-Control", value: "private, no-store"},
        {key: "X-Robots-Tag", value: "noindex, nofollow"}
      ]
    }, {
      source: "/dashboards/:path*",
      headers: [
        {key: "Cache-Control", value: "private, no-store"},
        {key: "X-Robots-Tag", value: "noindex, nofollow"}
      ]
    }];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cms.mhka.cloud",
        pathname: "/api/media/**",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/",
        destination: "/fa",
        permanent: false,
      },
      {
        source: "/dashboard-demo",
        destination: "/dashboards",
        permanent: false,
      },
      {
        source: "/dashboard-demo/:path*",
        destination: "/dashboards",
        permanent: false,
      },
      {
        source: "/dashboard_1/report",
        destination: "/dashboard_1",
        permanent: false,
      },
      {
        source: "/:locale(fa|en)/dashboards",
        destination: "/dashboards",
        permanent: false,
      },
      {
        source: "/:locale(fa|en)/dashboards/:path*",
        destination: "/dashboards/:path*",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/hackaton",
        destination: "/hackaton/index.html",
      },
      {
        source: "/hackaton/",
        destination: "/hackaton/index.html",
      },
      {
        source: "/oil-club",
        destination: "/oil-club/index.html",
      },
      {
        source: "/oil-club/:path*",
        destination: "/oil-club/index.html",
      },
    ];
  },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
