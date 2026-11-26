import type { NextConfig } from "next";

// basePath از متغیر محیطی خوانده می‌شود — برای GitHub Pages باید 
// NEXT_PUBLIC_BASE_PATH=/khodro-service تنظیم شود (نام مخزن)
// برای دامنه ریشه (مثلاً user.github.io یا دامنه شخصی)، خالی بگذار
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  // استاتیک export — برای GitHub Pages، Cloudflare Pages، Surge.sh و...
  output: "export",
  // GitHub Pages از Next.js Image Optimization پشتیبانی نمی‌کند
  images: {
    unoptimized: true,
  },
  // basePath را برای استقرار در زیرمسیر تنظیم کن
  basePath: basePath,
  //.trailingSlash برای سازگاری با GitHub Pages
  trailingSlash: true,
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
