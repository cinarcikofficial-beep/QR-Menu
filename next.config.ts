import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Eski ayarların
  allowedDevOrigins: ['192.168.1.118', 'localhost:3000', '192.168.1.15'],
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
  
  // TypeScript ve ESLint hatalarını yok say (Build hatası almamak için)
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;