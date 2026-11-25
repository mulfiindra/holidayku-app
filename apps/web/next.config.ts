import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: "security",
  },
  turbopack: {
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Izinkan akses origin dari IP lokal (termasuk port) agar bisa diakses lancar via HP / device lain di satu WiFi
  allowedDevOrigins: [
    "192.168.1.2",
    "192.168.1.2:3000",
    "192.168.1.4",
    "192.168.1.4:3000",
    "192.168.10.160",
    "192.168.10.160:3000",
    "192.168.200.60",
    "192.168.200.60:3000",
    "192.168.*",
    "10.*",
    "*.local",
    "localhost:3000",
  ],
};

export default nextConfig;
