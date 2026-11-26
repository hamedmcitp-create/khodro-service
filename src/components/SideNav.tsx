// ==========================================================================
// نوار کناری دسکتاپ — در صفحات بزرگ‌تر از md نمایش داده می‌شود
// ==========================================================================

"use client";

import { useAppStore } from "@/lib/store";
import { ViewName } from "@/lib/types";
import { Home, Car, Wrench, Bell, Tag, Settings as SettingsIcon, Link2 } from "lucide-react";

interface NavItem {
  name: ViewName;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const ITEMS: NavItem[] = [
  { name: "dashboard",      label: "داشبورد",          icon: Home },
  { name: "cars",           label: "خودروها",          icon: Car },
  { name: "services",       label: "تاریخچه سرویس‌ها", icon: Wrench },
  { name: "reminders",      label: "یادآوری‌ها",       icon: Bell },
  { name: "service-types",  label: "انواع سرویس",      icon: Tag },
  { name: "settings",       label: "تنظیمات",          icon: SettingsIcon },
  { name: "pair",           label: "جفت‌شدن دستگاه",   icon: Link2 },
];

export function SideNav() {
  const view = useAppStore((s) => s.view);
  const navigate = useAppStore((s) => s.navigate);

  return (
    <div className="flex flex-col h-full p-3">
      {/* لوگو و عنوان */}
      <div className="px-3 py-4 mb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold">
            خ
          </div>
          <div>
            <h2 className="font-bold text-sm text-ios-black">سرویس خودرو</h2>
            <p className="text-[11px] text-ios-tertiary">مدیریت و یادآوری</p>
          </div>
        </div>
      </div>

      {/* آیتم‌های ناوبری */}
      <nav className="flex-1">
        <ul className="space-y-1">
          {ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = view.name === item.name;
            return (
              <li key={item.name}>
                <button
                  onClick={() => navigate(item.name)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    isActive
                      ? "bg-accent text-accent-foreground font-semibold"
                      : "text-ios-secondary hover:bg-ios-gray-dark"
                  }`}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* فوتر نسخه */}
      <div className="px-3 py-2 text-[11px] text-ios-tertiary">
        <p>نسخه ۱.۰.۰ — MVP</p>
      </div>
    </div>
  );
}
