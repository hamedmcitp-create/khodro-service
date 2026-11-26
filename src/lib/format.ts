// ==========================================================================
// توابع قالب‌بندی: اعداد، پول، کیلومتر، ...
// ==========================================================================

import { toPersianDigits } from "./jalali";

// عدد را با جداکننده سه‌تایی نمایش می‌دهد: 14500 → "۱۴٬۵۰۰"
export function formatNumber(n: number): string {
  if (!isFinite(n) || isNaN(n)) return "۰";
  return toPersianDigits(Math.round(n).toLocaleString("en-US"));
}

// کیلومتر: 84500 → "۸۴٬۵۰۰ کیلومتر"
export function formatKm(n: number): string {
  return `${formatNumber(n)} کیلومتر`;
}

// پول: 1500000 → "۱٬۵۰۰٬۰۰۰ تومان"
export function formatCurrency(n: number, currency = "تومان"): string {
  return `${formatNumber(n)} ${currency}`;
}

// روز: 90 → "۹۰ روز"
export function formatDays(n: number): string {
  return `${formatNumber(n)} روز`;
}

// خلاصه پول: 1500000 → "۱٫۵ میلیون تومان"
export function formatCurrencyShort(n: number, currency = "تومان"): string {
  if (n >= 1_000_000_000) return `${toPersianDigits((n / 1_000_000_000).toFixed(1).replace(/\.0$/, ""))} میلیارد ${currency}`;
  if (n >= 1_000_000) return `${toPersianDigits((n / 1_000_000).toFixed(1).replace(/\.0$/, ""))} میلیون ${currency}`;
  if (n >= 1_000) return `${toPersianDigits((n / 1_000).toFixed(0))} هزار ${currency}`;
  return `${formatNumber(n)} ${currency}`;
}
