import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Yeni Next.js versiyonlarında bu ayar direkt ana blokta yer alır
  allowedDevOrigins: ['192.168.1.118', 'localhost:3000', '192.168.1.15'],
  
  logging: {
    fetches: {
      fullUrl: true,
    },
  }
};

export default nextConfig;