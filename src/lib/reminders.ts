// ==========================================================================
// منطق محاسبه سرویس بعدی
//
// الگوریتم در ۵ گام (طبق مرحله طراحی):
//   1. محاسبه next_km و next_date از آخرین سرویس
//   2. محاسبه remaining_km و remaining_days
//   3. تخمین اینکه کدام زودتر می‌رسد (با نرخ رانندگی فعلی)
//   4. تعیین وضعیت: عادی / نزدیک / عقب‌افتاده / بدون داده
//   5. در صورت نیاز، تولید یادآوری
// ==========================================================================

import { Car, Reminder, ReminderCalculation, ReminderStatus, Service, ServiceType } from "./types";
import { addMonths, daysBetween, daysUntil, todayGregorianStart } from "./jalali";

// تایپ ورودی تابع محاسبه — همه چیزهایی که نیاز داریم
export interface CalcInput {
  car: Car;                          // خودرو با current_km به‌روز
  serviceType: ServiceType;          // نوع سرویس + قانون یادآوری
  lastService: Service | null;       // آخرین سرویس انجام‌شده (یا null)
}

// تابع اصلی محاسبه
export function calculateNextService(input: CalcInput): ReminderCalculation {
  const { car, serviceType, lastService } = input;

  // اگر هیچ سرویسی ثبت نشده → وضعیت «بدون داده»
  if (!lastService) {
    return {
      next_km: null,
      next_date: null,
      remaining_km: null,
      remaining_days: null,
      days_to_next_km: null,
      binding: "none",
      status: "no_data",
    };
  }

  const today = todayGregorianStart();

  // گام ۱ — محاسبه نقاط سرویس بعدی
  const next_km = serviceType.interval_km > 0
    ? lastService.km_at_service + serviceType.interval_km
    : null;

  const next_date = serviceType.interval_months > 0
    ? addMonths(lastService.service_date, serviceType.interval_months)
    : null;

  // گام ۲ — محاسبه باقی‌مانده
  const remaining_km = next_km !== null ? next_km - car.current_km : null;
  const remaining_days = next_date !== null ? daysUntil(next_date) : null;

  // گام ۳ — تخمین اینکه کدام زودتر می‌رسد
  const days_since_last = daysBetween(lastService.service_date, today);
  const km_since_last = car.current_km - lastService.km_at_service;
  const avg_daily_km = days_since_last > 0 ? km_since_last / days_since_last : 0;

  let days_to_next_km: number | null = null;
  if (remaining_km !== null && avg_daily_km > 0) {
    days_to_next_km = Math.ceil(remaining_km / avg_daily_km);
  }

  // تعیین این که کدام «زودتر می‌رسد»
  let binding: "km" | "date" | "none" = "none";
  if (days_to_next_km !== null && remaining_days !== null) {
    binding = days_to_next_km <= remaining_days ? "km" : "date";
  } else if (days_to_next_km !== null) {
    binding = "km";
  } else if (remaining_days !== null) {
    binding = "date";
  }

  // گام ۴ — تعیین وضعیت
  const status = computeStatus({
    remaining_km,
    remaining_days,
    alert_threshold_km: serviceType.alert_threshold_km,
    alert_threshold_days: serviceType.alert_threshold_days,
  });

  return {
    next_km,
    next_date,
    remaining_km,
    remaining_days,
    days_to_next_km,
    binding,
    status,
  };
}

// تابع محاسبه وضعیت (مجزا تا بتوانیم در تست هم استفاده کنیم)
export function computeStatus(args: {
  remaining_km: number | null;
  remaining_days: number | null;
  alert_threshold_km: number;
  alert_threshold_days: number;
}): ReminderStatus {
  const { remaining_km, remaining_days, alert_threshold_km, alert_threshold_days } = args;
  // اگر یکی از این‌ها منفی یا صفر باشد → عقب‌افتاده
  if ((remaining_km !== null && remaining_km <= 0) ||
      (remaining_days !== null && remaining_days <= 0)) {
    return "overdue";
  }
  // اگر زیر آستانه هشدار باشد → نزدیک
  if ((remaining_km !== null && remaining_km <= alert_threshold_km) ||
      (remaining_days !== null && remaining_days <= alert_threshold_days)) {
    return "near";
  }
  return "normal";
}

// -------------------------------------------------------------------------
// ساخت لیست یادآوری‌ها برای همه (خودرو × نوع سرویس)
// برای هر ترکیب که حداقل یک سرویس قبلی دارد، یک Reminder می‌سازیم.
// -------------------------------------------------------------------------
export async function buildAllReminders(args: {
  cars: Car[];
  serviceTypes: ServiceType[];
  services: Service[];
}): Promise<Reminder[]> {
  const { cars, serviceTypes, services } = args;
  const reminders: Reminder[] = [];

  for (const car of cars) {
    for (const st of serviceTypes) {
      // آخرین سرویس این (خودرو، نوع) را پیدا می‌کنیم
      const last = services
        .filter((s) => s.car_id === car.id && s.service_type_id === st.id && !s.is_deleted)
        .sort((a, b) => b.service_date.localeCompare(a.service_date))[0] || null;

      const calc = calculateNextService({ car, serviceType: st, lastService: last });

      // اگر هیچ داده‌ای نیست و نوع سرویس فقط زمانی است، آن را نمایش نده
      // (مگر اینکه بخواهیم «هنوز ثبت نشده» نشان دهیم — تصمیم: نمایش بده)
      reminders.push({
        car_id: car.id,
        car_name: car.name,
        service_type_id: st.id,
        service_type_name: st.name,
        service_type_icon: st.icon,
        last_service_date: last?.service_date || null,
        last_service_km: last?.km_at_service || null,
        next_km: calc.next_km,
        next_date: calc.next_date,
        remaining_km: calc.remaining_km,
        remaining_days: calc.remaining_days,
        binding: calc.binding,
        status: calc.status,
      });
    }
  }

  return reminders;
}

// -------------------------------------------------------------------------
// متن فارسی وضعیت
// -------------------------------------------------------------------------
export function statusLabel(status: ReminderStatus): string {
  switch (status) {
    case "normal":   return "عادی";
    case "near":     return "نزدیک";
    case "overdue":  return "عقب‌افتاده";
    case "no_data":  return "بدون سرویس قبلی";
  }
}

// متن توضیحی کوتاه برای نمایش در کارت یادآوری
export function reminderShortText(r: Reminder): string {
  if (r.status === "no_data") return "هنوز سرویسی ثبت نشده";
  const parts: string[] = [];
  if (r.remaining_km !== null) parts.push(`${Math.abs(r.remaining_km).toLocaleString("fa-IR")} کیلومتر`);
  if (r.remaining_days !== null) parts.push(`${Math.abs(r.remaining_days).toLocaleString("fa-IR")} روز`);
  const bindingText = r.binding === "km" ? "(کیلومتر زودتر می‌رسد)" : r.binding === "date" ? "(زمان زودتر می‌رسد)" : "";
  const prefix = r.status === "overdue" ? "عقب‌افتاده به‌اندازه" : "باقی‌مانده";
  return `${prefix}: ${parts.join(" یا ")} ${bindingText}`;
}
