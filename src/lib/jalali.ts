// ==========================================================================
// توابع کار با تاریخ شمسی (جلالی) و تبدیل به/از میلادی
// از کتابخانه jalaali-js استفاده می‌کنیم که الگوریتم تبدیل معتبر است.
// ==========================================================================

import { toJalaali, toGregorian } from "jalaali-js";

// -------------------------------------------------------------------------
// توابع کمکی تبدیل اعداد (اول تعریف می‌شوند تا بقیه فایل بتوانند استفاده کنند)
// -------------------------------------------------------------------------

// تبدیل عدد انگلیسی به فارسی: 8 → "۸"
export function toPersianDigits(input: string | number): string {
  const persian = ["۰","۱","۲","۳","۴","۵","۶","۷","۸","۹"];
  return String(input).replace(/[0-9]/g, (d) => persian[parseInt(d, 10)]);
}

// تبدیل عدد فارسی/عربی به انگلیسی: "۸" → "8" (برای پارس کردن ورودی کاربر)
export function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

// پر کردن با صفر — مثلاً 8 → "08"
function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

// -------------------------------------------------------------------------
// توابع تبدیل تاریخ
// -------------------------------------------------------------------------

// یک تاریخ میلادی ISO (2026-11-23) را به شمسی تبدیل می‌کند و رشته‌ای
// مثل «1405/08/30» برمی‌گرداند. اگر ورودی null باشد، خالی برمی‌گرداند.
export function gregorianToJalaliString(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const j = toJalaali(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  return `${pad(j.jy)}/${pad(j.jm)}/${pad(j.jd)}`;
}

// یک رشته شمسی مثل «1405/08/30» یا «۱۴۰۵/۰۸/۳۰» را به میلادی ISO تبدیل می‌کند.
// فرمت ورودی باید YYYY/MM/DD باشد (با هر جداکننده‌ای مثل / یا - یا فاصله).
// اعداد فارسی یا عربی هم پذیرفته می‌شوند و خودکار به انگلیسی تبدیل می‌شوند.
export function jalaliStringToGregorianISO(jalaliStr: string): string | null {
  if (!jalaliStr) return null;
  // اعداد فارسی/عربی را به انگلیسی تبدیل می‌کنیم تا parseInt بتواند پارس کند
  const normalized = toEnglishDigits(jalaliStr);
  const parts = normalized.split(/[/\-.]/).map((p) => p.trim());
  if (parts.length !== 3) return null;
  const jy = parseInt(parts[0], 10);
  const jm = parseInt(parts[1], 10);
  const jd = parseInt(parts[2], 10);
  if (isNaN(jy) || isNaN(jm) || isNaN(jd)) return null;
  const g = toGregorian(jy, jm, jd);
  // به UTC تاریخ میلادی تبدیل می‌کنیم
  const iso = new Date(
    Date.UTC(g.gy, g.gm - 1, g.gd, 0, 0, 0)
  ).toISOString();
  return iso;
}

// امروز را به‌صورت شمسی برمی‌گرداند
export function todayJalali(): string {
  return gregorianToJalaliString(new Date().toISOString());
}

// امروز را به‌صورت میلادی ISO (شروع روز) برمی‌گرداند
export function todayGregorianStart(): string {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)
  ).toISOString();
}

// تعداد روزهای باقی‌مانده از امروز تا تاریخ میلادی داده‌شده
// اگر تاریخ گذشته باشد، عدد منفی برمی‌گرداند.
export function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  const target = new Date(iso);
  const today = new Date(todayGregorianStart());
  const ms = target.getTime() - today.getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

// به یک تاریخ میلادی، تعداد ماه اضافه می‌کند و ISO برمی‌گرداند
export function addMonths(iso: string, months: number): string {
  const d = new Date(iso);
  const target = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, d.getUTCDate(), 0, 0, 0)
  );
  return target.toISOString();
}

// تعداد روزهای بین دو تاریخ میلادی
export function daysBetween(fromISO: string, toISO: string): number {
  const a = new Date(fromISO);
  const b = new Date(toISO);
  return Math.floor((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

// نام ماه‌های شمسی
const JALALI_MONTHS = [
  "فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور",
  "مهر","آبان","آذر","دی","بهمن","اسفند",
];

// نمایش زیبا تاریخ شمسی با نام ماه: «۱ آذر ۱۴۰۵»
export function jalaliLongString(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const j = toJalaali(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  return `${j.jd} ${JALALI_MONTHS[j.jm - 1]} ${j.jy}`;
}

// نمایش کوتاه «۱ آذر» (بدون سال)
export function jalaliShortString(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const j = toJalaali(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  return `${j.jd} ${JALALI_MONTHS[j.jm - 1]}`;
}

// نمایش «۸ ماه پیش»، «۲ روز پیش»، «همین حالا» — برای زمان نسبی
export function relativeTimeJalali(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const now = Date.now();
  const diff = now - d.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 30) return jalaliLongString(iso);
  if (days > 0) return `${days} روز پیش`;
  if (hours > 0) return `${hours} ساعت پیش`;
  if (minutes > 0) return `${minutes} دقیقه پیش`;
  return "همین حالا";
}
