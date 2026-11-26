import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

// ==========================================================================
// لایه ریشه — RTL، فونت Vazirmatn، متادیتای PWA
// html دارای lang="fa" و dir="rtl" است تا کل اپ راست‌به‌چپ باشد.
// فونت Vazirmatn از CDN بارگذاری می‌شود (پس از اولین بازدید، Service Worker
// آن را کش می‌کند تا آفلاین هم در دسترس باشد).
// ==========================================================================

export const metadata: Metadata = {
  title: "سرویس و نگهداری خودرو",
  description: "مدیریت سرویس‌های خودرو، یادآوری موعد بعدی و تاریخچه کامل.",
  manifest: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/manifest.json`,
  applicationName: "سرویس خودرو",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "سرویس خودرو",
  },
  icons: {
    icon: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/icon-192.png`,
    apple: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/icon-192.png`,
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#10b981",
  viewportFit: "cover", // برای احترام به Safe Area در iOS
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        {/* فونت Vazirmatn از CDN — بعد از اولین بارگیری، Service Worker کش می‌کند */}
        <link
          rel="preconnect"
          href="https://cdn.jsdelivr.net"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/fontsource/fonts/vazirmatn:variable/full.css"
        />
      </head>
      <body className="font-vazir antialiased bg-ios-gray text-ios-black">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
