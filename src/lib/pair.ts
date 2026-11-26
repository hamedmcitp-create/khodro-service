// ==========================================================================
// کد جفت‌شدن دستگاه‌ها (Pairing Code)
//
// منطق: دستگاه اول یک کد ۶ رقمی تولید می‌کند و آن را در تنظیمات محلی
// ذخیره می‌کند. این کد به‌عنوان group_id استفاده می‌شود — یعنی همه
// داده‌های دستگاه اول با این group_id تگ‌گذاری می‌شوند.
//
// دستگاه دوم همین کد را وارد می‌کند و group_id خود را به این مقدار
// تغییر می‌دهد. سپس داده‌های متناظر با این group_id از Supabase دریافت
// و در IndexedDB ذخیره می‌شوند.
// ==========================================================================

import { getSettings, updateSettings } from "./db";
import { ensureDefaultServiceTypes } from "./db";

// تولید کد ۶ رقمی تصادفی (فقط عدد، خوانا، بدون ۰ و O و I و ۱ برای جلوگیری از اشتباه)
// در نسخه فعلی فقط عدد استفاده می‌کنیم تا تایپ ساده باشد.
export function generatePairingCode(): string {
  const digits = "123456789"; // بدون ۰ برای جلوگیری از اشتباه با O
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += digits[Math.floor(Math.random() * digits.length)];
  }
  return code;
}

// حالت ۱ — دستگاه مبدا: تولید کد و ذخیره به‌عنوان group_id
// اگر کاربر قبلاً کد داشته باشد، همان را برمی‌گردانیم (تا دستگاه‌های جدید هم بتوانند وصل شوند).
export async function getOrCreatePairingCode(): Promise<string> {
  const settings = await getSettings();
  if (settings.group_id) {
    return settings.group_id;
  }
  const code = generatePairingCode();
  await updateSettings({
    group_id: code,
    paired_at: new Date().toISOString(),
  });
  // کاتالوگ پیش‌فرض را با این group_id نصب می‌کنیم
  await ensureDefaultServiceTypes(code);
  return code;
}

// حالت ۲ — دستگاه مقصد: وارد کردن کد
// برمی‌گرداند: { success: boolean, message: string }
// پس از موفقیت، Sync Layer داده‌های سرور را با این group_id می‌کشد.
export async function pairWithCode(code: string): Promise<{ success: boolean; message: string }> {
  // اعتبارسنجی: باید ۶ رقم باشد
  const cleaned = code.trim().replace(/\s/g, "");
  if (!/^\d{6}$/.test(cleaned)) {
    return { success: false, message: "کد باید ۶ رقم باشد." };
  }
  // ذخیره به‌عنوان group_id دستگاه
  await updateSettings({
    group_id: cleaned,
    paired_at: new Date().toISOString(),
  });
  // کاتالوگ پیش‌فرض را نصب می‌کنیم (اگر قبلاً نباشد)
  await ensureDefaultServiceTypes(cleaned);
  return { success: true, message: "دستگاه با موفقیت جفت شد. همگام‌سازی پس از اتصال به اینترنت آغاز می‌شود." };
}

// لغو جفت‌شدن: group_id را پاک می‌کند (دستگاه مستقل می‌شود)
export async function unpair(): Promise<void> {
  await updateSettings({
    group_id: null,
    paired_at: null,
  });
}
