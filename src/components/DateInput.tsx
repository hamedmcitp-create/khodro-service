// ==========================================================================
// DateInput شمسی — ورودی تاریخ با قالب YYYY/MM/DD شمسی
// کاربر می‌تواند با اعداد فارسی یا انگلیسی تایپ کند.
// با tab و blur، تاریخ معتبر می‌شود.
// ==========================================================================

"use client";

import { useState } from "react";
import { jalaliStringToGregorianISO, gregorianToJalaliString, toEnglishDigits, toPersianDigits } from "@/lib/jalali";

interface Props {
  value: string | null; // ISO میلادی
  onChange: (iso: string | null) => void;
  placeholder?: string;
  label?: string;
  id?: string;
}

export function DateInput({ value, onChange, placeholder = "۱۴۰۵/۰۸/۳۰", label, id }: Props) {
  // نمایش شمسی در ورودی — کاملاً controlled از روی value محاسبه می‌شود.
  // کاربر هرچه تایپ کند، در local state ذخیره می‌شود تا بتوانیم کاراکترهای نامعتبر را
  // هم نشان دهیم، اما وقتی value از بیرون عوض شد (مثلاً پس از ذخیره)، با آن همگام می‌شود.
  const externalDisplay = value ? toPersianDigits(gregorianToJalaliString(value)) : "";
  const [userInput, setUserInput] = useState<string | null>(null);
  const [error, setError] = useState("");

  // اگر کاربر در حال تایپ است، userInput را نشان بده؛ در غیر این صورت، مقدار بیرونی
  const display = userInput !== null ? userInput : externalDisplay;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = toEnglishDigits(e.target.value);
    setUserInput(toPersianDigits(raw));
    setError("");
    // اگر خالی شد
    if (!raw) {
      onChange(null);
      return;
    }
    // اگر کامل بود (۱۰ کاراکتر با جداکننده)، اعتبارسنجی می‌کنیم
    const cleaned = raw.replace(/[/\-.]/g, "");
    if (cleaned.length === 8) {
      const iso = jalaliStringToGregorianISO(raw);
      if (iso) {
        onChange(iso);
      } else {
        setError("تاریخ نامعتبر است");
      }
    }
  };

  const handleBlur = () => {
    if (!display) return;
    const raw = toEnglishDigits(display);
    const iso = jalaliStringToGregorianISO(raw);
    if (!iso) {
      setError("تاریخ نامعتبر است. مثال درست: ۱۴۰۵/۰۸/۳۰");
    } else {
      onChange(iso);
      setUserInput(null); // برگشت به حالت controlled
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-ios-black">
          {label}
        </label>
      )}
      <input
        id={id}
        type="text"
        inputMode="numeric"
        dir="ltr"
        value={display}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={placeholder}
        className={`w-full px-3 py-2.5 text-base rounded-lg border bg-white text-right font-vazir ${
          error ? "border-destructive" : "border-input"
        } focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent`}
        style={{ textAlign: "right" }}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
      <p className="text-[11px] text-ios-tertiary">به فارسی یا انگلیسی وارد کنید: ۱۴۰۵/۰۸/۳۰</p>
    </div>
  );
}
