import type { NextConfig } from "next";

const PUBLISHED_CONTENT = [
  "./content/*.md",
  "./content/blog/**/*",
  "./content/projects/**/*",
];

// Projects that are no longer on the site.
const REMOVED_PROJECTS = "book-traveler|ai-financial-agent|auto-apply-extension|study-abroad-platform";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/game", destination: "/", permanent: false },
      { source: `/projects/:slug(${REMOVED_PROJECTS})`, destination: "/projects", permanent: false },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.scdn.co",
      },
      {
        protocol: "https",
        hostname: "lastfm.freetls.fastly.net",
      },
      {
        protocol: "https",
        hostname: "lastfm.freetls.fastly.com",
      },
    ],
  },
  // The chat and the terminal read content/ at run time, so the files must be
  // part of the server bundle.
  outputFileTracingIncludes: {
    "/api/chat": PUBLISHED_CONTENT,
    "/api/terminal/fs": PUBLISHED_CONTENT,
  },
  // Posts that are not out yet are never deployed with a function.
  outputFileTracingExcludes: {
    "/*": ["./content/scheduled/**/*"],
  },
};

export default nextConfig;
