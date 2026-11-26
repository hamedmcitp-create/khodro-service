// ==========================================================================
// نوار پایین موبایل — شبیه نوار تب در iOS
// ۵ تب اصلی: داشبورد، خودروها، تاریخچه، یادآوری‌ها، تنظیمات
// ==========================================================================

"use client";

import { useAppStore } from "@/lib/store";
import { ViewName } from "@/lib/types";
import { Home, Car, Wrench, Bell, Settings as SettingsIcon } from "lucide-react";

interface Tab {
  name: ViewName;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const TABS: Tab[] = [
  { name: "dashboard", label: "داشبورد",   icon: Home },
  { name: "cars",      label: "خودروها",   icon: Car },
  { name: "services",  label: "تاریخچه",   icon: Wrench },
  { name: "reminders", label: "یادآوری‌ها", icon: Bell },
  { name: "settings",  label: "تنظیمات",   icon: SettingsIcon },
];

export function BottomNav() {
  const view = useAppStore((s) => s.view);
  const navigate = useAppStore((s) => s.navigate);

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-20 bg-white/95 backdrop-blur-md border-t border-border pb-safe"
      aria-label="ناوبری اصلی"
    >
      <div className="flex justify-around items-stretch max-w-md mx-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = view.name === tab.name;
          return (
            <button
              key={tab.name}
              onClick={() => navigate(tab.name)}
              className={`flex flex-col items-center justify-center gap-1 py-2 px-3 flex-1 min-h-[50px] transition-colors ${
                isActive ? "text-primary" : "text-ios-tertiary"
              }`}
              aria-label={tab.label}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon size={22} />
              <span className={`text-[10px] ${isActive ? "font-semibold" : ""}`}>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
