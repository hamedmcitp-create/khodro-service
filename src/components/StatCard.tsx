// ==========================================================================
// StatCard — کارت آمار کوچک با عنوان، مقدار و آیکون
// برای داشبورد استفاده می‌شود.
// ==========================================================================

"use client";

import { LucideIcon } from "lucide-react";

interface Props {
  label: string;
  value: string;
  icon: LucideIcon;
  tone?: "default" | "warning" | "danger";
  onClick?: () => void;
}

export function StatCard({ label, value, icon: Icon, tone = "default", onClick }: Props) {
  const toneClasses = {
    default: "text-primary bg-accent/50",
    warning: "text-amber-600 bg-amber-50",
    danger:  "text-destructive bg-red-50",
  };

  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className="ios-card p-4 text-right disabled:cursor-default w-full"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-ios-secondary mb-1">{label}</p>
          <p className="text-lg font-bold text-ios-black truncate">{value}</p>
        </div>
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${toneClasses[tone]}`}>
          <Icon size={18} />
        </div>
      </div>
    </button>
  );
}
