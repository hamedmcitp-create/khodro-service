// ==========================================================================
// AppShell — قاب اصلی اپ
// شامل: نوار بالا (هدر)، محتوای اصلی، و نوار پایین موبایل / نوار کناری دسکتاپ
// ==========================================================================

"use client";

import { useAppStore } from "@/lib/store";
import { Dashboard } from "./views/Dashboard";
import { CarsList } from "./views/CarsList";
import { CarDetail } from "./views/CarDetail";
import { CarForm } from "./views/CarForm";
import { ServicesList } from "./views/ServicesList";
import { ServiceForm } from "./views/ServiceForm";
import { Reminders } from "./views/Reminders";
import { ServiceTypes } from "./views/ServiceTypes";
import { Settings } from "./views/Settings";
import { PairDevice } from "./views/PairDevice";
import { BottomNav } from "./BottomNav";
import { SideNav } from "./SideNav";

// عنوان هر صفحه برای نمایش در هدر
const VIEW_TITLES: Record<string, string> = {
  dashboard:      "داشبورد",
  cars:           "خودروها",
  "car-new":      "افزودن خودرو",
  "car-detail":   "جزئیات خودرو",
  "car-edit":     "ویرایش خودرو",
  services:       "تاریخچه سرویس‌ها",
  "service-new":  "ثبت سرویس",
  "service-edit": "ویرایش سرویس",
  reminders:      "یادآوری‌ها",
  "service-types": "انواع سرویس",
  settings:       "تنظیمات",
  pair:           "جفت‌شدن دستگاه",
};

export function AppShell() {
  const view = useAppStore((s) => s.view);

  // انتخاب کامپوننت ویوی فعلی
  const renderView = () => {
    switch (view.name) {
      case "dashboard":      return <Dashboard />;
      case "cars":           return <CarsList />;
      case "car-new":        return <CarForm mode="new" />;
      case "car-detail":     return <CarDetail carId={view.params.id} />;
      case "car-edit":       return <CarForm mode="edit" carId={view.params.id} />;
      case "services":       return <ServicesList />;
      case "service-new":    return <ServiceForm mode="new" presetCarId={view.params.car_id} />;
      case "service-edit":   return <ServiceForm mode="edit" serviceId={view.params.id} />;
      case "reminders":      return <Reminders />;
      case "service-types":  return <ServiceTypes />;
      case "settings":       return <Settings />;
      case "pair":           return <PairDevice />;
      default:               return <Dashboard />;
    }
  };

  // صفحاتی که نوار پایین را نشان نمی‌دهیم (مثل فرم‌های ویرایش)
  const isFullScreenView = ["car-new", "car-edit", "service-new", "service-edit", "pair"].includes(view.name);

  return (
    <div className="min-h-screen flex flex-col bg-ios-gray">
      {/* چیدمان دسکتاپ: نوار کناری + محتوا */}
      <div className="flex flex-1 w-full max-w-6xl mx-auto">
        {/* نوار کناری دسکتاپ (در موبایل پنهان) */}
        {!isFullScreenView && (
          <aside className="hidden md:block w-60 shrink-0 border-l border-border bg-card">
            <SideNav />
          </aside>
        )}

        {/* محتوای اصلی */}
        <main className="flex-1 min-w-0 pb-24 md:pb-8">
          {/* هدر با عنوان صفحه */}
          {!isFullScreenView && (
            <header className="sticky top-0 z-10 bg-ios-gray/80 backdrop-blur-md border-b border-border">
              <div className="px-4 py-3 max-w-3xl mx-auto">
                <h1 className="text-xl font-bold text-ios-black">
                  {VIEW_TITLES[view.name] || ""}
                </h1>
              </div>
            </header>
          )}

          {/* خود ویو — با padding بالا برای Safe Area */}
          <div className="pt-safe ios-fade-in" key={`${view.name}-${JSON.stringify(view.params)}`}>
            {renderView()}
          </div>
        </main>
      </div>

      {/* نوار پایین موبایل (در دسکتاپ پنهان) */}
      {!isFullScreenView && <BottomNav />}
    </div>
  );
}
