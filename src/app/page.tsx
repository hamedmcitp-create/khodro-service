// ==========================================================================
// صفحه اصلی — تنها مسیر قابل‌مشاهده اپ
//
// ساختار: یک AppShell که نوار پایین موبایل و نوار کناری دسکتاپ را نگه
// می‌دارد و بر اساس view در store، یکی از ۱۰ ویو را نمایش می‌دهد.
// ==========================================================================

"use client";

import { useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import { useAppStore } from "@/lib/store";
import { getDB, getSettings, ensureDefaultServiceTypes } from "@/lib/db";
import { startAutoSync } from "@/lib/sync";

export default function Home() {
  const initialized = useAppStore((s) => s.initialized);
  const setInitialized = useAppStore((s) => s.setInitialized);

  // بارگذاری اولیه — ساخت دیتابیس و نصب کاتالوگ پیش‌فرض اگر لازم باشد
  useEffect(() => {
    (async () => {
      try {
        const settings = await getSettings();
        // اگر کاربر هنوز کد جفت‌شدن ندارد، یک کد موقت تولید و ذخیره می‌کنیم
        // (در نسخه اول، همه داده‌های محلی با یک group_id پیش‌فرض تگ‌گذاری می‌شوند)
        if (!settings.group_id) {
          // تولید کد موقت برای دستگاه محلی (کاربر می‌تواند با PairDevice آن را با دستگاه دیگر به اشتراک بگذارد)
          const code = Math.random().toString().slice(2, 8);
          await getDB().settings.put({
            ...settings,
            group_id: code,
            paired_at: new Date().toISOString(),
          });
          await ensureDefaultServiceTypes(code);
        } else {
          await ensureDefaultServiceTypes(settings.group_id);
        }

        // ثبت Service Worker برای PWA
        // basePath را در نظر می‌گیریم تا روی GitHub Pages هم کار کند
        if ("serviceWorker" in navigator) {
          try {
            const swPath = `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/sw.js`;
            await navigator.serviceWorker.register(swPath);
          } catch (err) {
            console.warn("Service Worker registration failed", err);
          }
        }

        // شروع همگام‌سازی خودکار (اگر Supabase تنظیم شده باشد)
        startAutoSync();

        setInitialized(true);
      } catch (err) {
        console.error("Initialization failed", err);
        setInitialized(true); // در هر حال اپ را نمایش بده
      }
    })();
  }, [setInitialized]);

  if (!initialized) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-ios-gray">
        <div className="text-center">
          <div className="inline-block w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="mt-4 text-ios-secondary text-sm">در حال بارگذاری...</p>
        </div>
      </div>
    );
  }

  return <AppShell />;
}
