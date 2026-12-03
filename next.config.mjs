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
      "/dashboard_3/report/**": ["./reports/rasad3/**/*"],
    },
  },
  async headers() {
    return [{
      source: "/dashboard_2",
      headers: [
        {key: "Content-Security-Policy", value: "frame-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"},
        {key: "Cache-Control", value: "private, no-store"}
      ]
    }, {
      source: "/dashboard_2/access-log",
      headers: [
        {key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'"},
        {key: "Cache-Control", value: "private, no-store"}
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
        source: "/dashboard_1",
        destination: "/dashboard_2",
        permanent: true,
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
