
/** @type {import('next').NextConfig} */

const nextConfig = {
  poweredByHeader: false,

  outputFileTracingRoot: process.cwd(),

  experimental: {
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;

