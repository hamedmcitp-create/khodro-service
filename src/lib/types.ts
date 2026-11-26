// ==========================================================================
// تعریف تایپ‌های کل اپ — تایپ یعنی «قالب داده» در TypeScript
// هر تایپ می‌گوید یک رکورد چه فیلدهایی دارد و هر فیلد چه نوعی است.
// ==========================================================================

// کد جفت‌شدن ۶ رقمی که دستگاه‌ها را به هم وصل می‌کند
export type GroupId = string;

// وضعیت رکورد: آیا حذف نرم شده؟ (soft delete برای همگام‌سازی صحیح)
export interface SoftDelete {
  is_deleted: boolean;
  created_at: string; // ISO میلادی، مثلاً 2026-11-23T10:00:00Z
  updated_at: string;
}

// --------------------------------------------------------------------------
// خودرو
// --------------------------------------------------------------------------
export interface Car extends SoftDelete {
  id: string;            // UUID شناسه یکتا
  group_id: GroupId;     // کد جفت‌شدن
  name: string;          // نام نمایشی (مثلاً «پراید سفید»)
  model: string;         // مدل (مثلاً «پراید ۱۳۱»)
  year: number;          // سال تولید شمسی
  plate: string;         // پلاک
  current_km: number;    // کیلومتر فعلی
  initial_km: number;    // کیلومتر اولیه هنگام افزودن
}

// --------------------------------------------------------------------------
// نوع سرویس + قانون یادآوری آن
// --------------------------------------------------------------------------
export interface ServiceType extends SoftDelete {
  id: string;
  group_id: GroupId;
  name: string;          // نام سرویس (مثلاً «تعویض روغن موتور»)
  icon: string;          // نام آیکون از کتابخانه lucide-react
  interval_km: number;   // فاصله کیلومتری (۰ = فقط زمانی)
  interval_months: number; // فاصله زمانی به ماه (۰ = فقط کیلومتری)
  alert_threshold_km: number;   // آستانه هشدار کیلومتری
  alert_threshold_days: number; // آستانه هشدار روزانه
  is_default: boolean;   // آیا از کاتالوگ پیش‌فرض است؟
}

// --------------------------------------------------------------------------
// سابقه سرویس انجام‌شده
// --------------------------------------------------------------------------
export interface Service extends SoftDelete {
  id: string;
  group_id: GroupId;
  car_id: string;        // شناسه خودرو
  service_type_id: string; // شناسه نوع سرویس
  service_date: string;  // تاریخ میلادی ISO (در UI به شمسی تبدیل می‌شود)
  km_at_service: number; // کیلومتر هنگام انجام سرویس
  cost: number;          // هزینه به تومان
  mechanic: string;      // تعمیرکار / مرکز سرویس
  notes: string;         // توضیحات آزاد
}

// --------------------------------------------------------------------------
// تنظیمات — یک رکورد محلی روی هر دستگاه
// --------------------------------------------------------------------------
export interface Settings {
  id: "local";           // ثابت
  group_id: GroupId | null; // اگر جفت نشده باشد null
  paired_at: string | null;
  currency: string;      // واحد پول (پیش‌فرض «تومان»)
  default_car_id: string | null;
  reminder_advance_days: number; // پیش‌فرض ۷
  reminder_advance_km: number;   // پیش‌فرض ۵۰۰
  theme: "light";        // نسخه اول فقط روشن
}

// --------------------------------------------------------------------------
// صف همگام‌سازی — فقط در IndexedDB، برای تغییرات آفلاین
// --------------------------------------------------------------------------
export interface SyncQueueItem {
  id?: number;           // авто-increment در Dexie
  table_name: "cars" | "services" | "service_types";
  record_id: string;
  operation: "insert" | "update" | "delete";
  payload: unknown;      // داده کامل رکورد
  created_at: string;
  synced_at: string | null; // تا زمان موفقیت null می‌ماند
  retry_count: number;
}

// --------------------------------------------------------------------------
// وضعیت یادآوری محاسبه‌شده برای نمایش در UI
// --------------------------------------------------------------------------
export type ReminderStatus = "normal" | "near" | "overdue" | "no_data";

export interface Reminder {
  car_id: string;
  car_name: string;
  service_type_id: string;
  service_type_name: string;
  service_type_icon: string;
  last_service_date: string | null;   // میلادی ISO
  last_service_km: number | null;
  next_km: number | null;             // کیلومتر سرویس بعدی
  next_date: string | null;           // میلادی ISO
  remaining_km: number | null;
  remaining_days: number | null;
  binding: "km" | "date" | "none";    // کدام زودتر می‌رسد
  status: ReminderStatus;
}

// --------------------------------------------------------------------------
// نتیجه محاسبه (برای تست و نمایش)
// --------------------------------------------------------------------------
export interface ReminderCalculation {
  next_km: number | null;
  next_date: string | null;
  remaining_km: number | null;
  remaining_days: number | null;
  days_to_next_km: number | null;
  binding: "km" | "date" | "none";
  status: ReminderStatus;
}

// --------------------------------------------------------------------------
// نوع ناوبری اپ (client-side state-based routing)
// --------------------------------------------------------------------------
export type ViewName =
  | "dashboard"
  | "cars"
  | "car-new"
  | "car-detail"
  | "car-edit"
  | "services"
  | "service-new"
  | "service-edit"
  | "reminders"
  | "service-types"
  | "settings"
  | "pair";

export interface ViewState {
  name: ViewName;
  params: { [key: string]: string }; // مثلاً { id: "uuid-..." }
}
