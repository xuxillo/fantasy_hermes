/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const dest = process.env.NEXT_PUBLIC_BACKEND_URL || process.env.BACKEND_URL || "https://backendfanta-production.up.railway.app";
    return [
      {
        source: '/api/fantasy/:path*',
        destination: `${dest}/:path*`,
      },
      {
        source: '/sofascore/:path*',
        destination: `${dest}/sofascore-proxy/:path*`,
      },
      {
        source: '/sofa/:path*',
        destination: `${dest}/sofa/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;