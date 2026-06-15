import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Mevcut ayarlarınız
  allowedDevOrigins: ['192.168.1.118', 'localhost:3000', '192.168.1.15'],
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
  
  // TypeScript hatalarını yok say
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;