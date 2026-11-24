/** @type {import('next').NextConfig} */
const nextConfig = {
  // The plans run in the browser, so the site is built as plain static files (the `out/` folder),
  // which Cloudflare Pages (or any static host) can serve as they are.
  output: 'export',
  // Pin the project root to this folder (a stray package-lock.json in the home folder otherwise confuses Next.js)
  turbopack: { root: import.meta.dirname },
  // esbuild bundles the page code for "Download this HTML" (src/app/plan-app.js/route.js); it runs as it is, not bundled
  serverExternalPackages: ['esbuild']
};

export default nextConfig;
