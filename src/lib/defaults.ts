// ==========================================================================
// کاتالوگ پیش‌فرض انواع سرویس
// هنگام نصب اپ (یا وقتی کاربر دکمه «بازنشانی کاتالوگ» را بزند) این موارد
// به دیتابیس محلی اضافه می‌شوند تا کاربر نیازی به تعریف دستی نداشته باشد.
// ==========================================================================

import { ServiceType } from "./types";

interface DefaultType {
  name: string;
  icon: string;
  interval_km: number;
  interval_months: number;
  alert_threshold_km: number;
  alert_threshold_days: number;
}

export const DEFAULT_SERVICE_TYPES: DefaultType[] = [
  { name: "تعویض روغن موتور",   icon: "Droplet",      interval_km: 5000,  interval_months: 6,  alert_threshold_km: 500, alert_threshold_days: 7 },
  { name: "فیلتر روغن",         icon: "Filter",       interval_km: 5000,  interval_months: 6,  alert_threshold_km: 500, alert_threshold_days: 7 },
  { name: "فیلتر هوا",          icon: "Wind",         interval_km: 15000, interval_months: 12, alert_threshold_km: 1000, alert_threshold_days: 14 },
  { name: "لنت ترمز جلو",       icon: "Disc",         interval_km: 25000, interval_months: 24, alert_threshold_km: 2000, alert_threshold_days: 14 },
  { name: "لنت ترمز عقب",       icon: "Disc3",        interval_km: 40000, interval_months: 24, alert_threshold_km: 2000, alert_threshold_days: 14 },
  { name: "تعویض لاستیک",       icon: "CircleDot",    interval_km: 40000, interval_months: 48, alert_threshold_km: 2000, alert_threshold_days: 30 },
  { name: "تعویض باتری",        icon: "BatteryCharging", interval_km: 0,  interval_months: 24, alert_threshold_km: 0,   alert_threshold_days: 14 },
  { name: "تنظیم موتور",        icon: "Cog",          interval_km: 10000, interval_months: 12, alert_threshold_km: 1000, alert_threshold_days: 14 },
  { name: "روغن گیربکس",        icon: "Settings2",    interval_km: 40000, interval_months: 24, alert_threshold_km: 2000, alert_threshold_days: 14 },
  { name: "عوضک و تعلیق",       icon: "Anchor",       interval_km: 30000, interval_months: 24, alert_threshold_km: 2000, alert_threshold_days: 14 },
];

// ساخت کاتالوگ پیش‌فرض برای یک group_id مشخص
import { v4 as uuidv4 } from "uuid";

export function buildDefaultServiceTypes(group_id: string): ServiceType[] {
  const now = new Date().toISOString();
  return DEFAULT_SERVICE_TYPES.map((d) => ({
    id: uuidv4(),
    group_id,
    name: d.name,
    icon: d.icon,
    interval_km: d.interval_km,
    interval_months: d.interval_months,
    alert_threshold_km: d.alert_threshold_km,
    alert_threshold_days: d.alert_threshold_days,
    is_default: true,
    is_deleted: false,
    created_at: now,
    updated_at: now,
  }));
}
