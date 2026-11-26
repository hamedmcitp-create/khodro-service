// ==========================================================================
// ویو جفت‌شدن دستگاه — تولید کد یا وارد کردن کد
// ==========================================================================

"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { getSettings } from "@/lib/db";
import { getOrCreatePairingCode, pairWithCode, unpair } from "@/lib/pair";
import { syncAll } from "@/lib/sync";
import { Settings as SettingsIcon, Smartphone, Laptop, RefreshCw, Link2, X, Check } from "lucide-react";
import { toPersianDigits } from "@/lib/jalali";
import { toast } from "@/hooks/use-toast";

export function PairDevice() {
  const navigate = useAppStore((s) => s.navigate);
  const goBack = useAppStore((s) => s.goBack);
  const [mode, setMode] = useState<"show" | "enter" | null>(null);
  const [code, setCode] = useState<string>("");
  const [enteredCode, setEnteredCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await getSettings();
      if (s.group_id) {
        setCode(s.group_id);
      }
    })();
  }, []);

  // تولید کد جدید (اگر ندارد)
  const handleGenerate = async () => {
    setBusy(true);
    try {
      const c = await getOrCreatePairingCode();
      setCode(c);
      setMode("show");
      toast({ title: "کد ساخته شد" });
    } finally {
      setBusy(false);
    }
  };

  // وارد کردن کد از دستگاه دیگر
  const handleEnter = async () => {
    setBusy(true);
    try {
      const result = await pairWithCode(enteredCode);
      if (result.success) {
        toast({ title: "جفت شد", description: result.message });
        // تلاش برای همگام‌سازی فوری
        try {
          await syncAll();
        } catch {
          // مشکلی نیست — آفلاین کار می‌کند
        }
        navigate("dashboard");
      } else {
        toast({ title: "خطا", description: result.message, variant: "destructive" });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUnpair = async () => {
    if (!confirm("جفت‌شدن لغو شود؟ داده‌های محلی باقی می‌مانند اما همگام‌سازی متوقف می‌شود.")) return;
    await unpair();
    setCode("");
    setMode(null);
    toast({ title: "جفت‌شدن لغو شد" });
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* هدر */}
      <header className="sticky top-0 z-10 bg-ios-gray/80 backdrop-blur-md border-b border-border pt-safe">
        <div className="flex items-center justify-between px-4 py-3 max-w-3xl mx-auto">
          <button onClick={goBack} className="text-primary text-base font-medium min-h-[44px]">
            لغو
          </button>
          <h1 className="text-base font-semibold text-ios-black">جفت‌شدن دستگاه</h1>
          <span className="w-12" />
        </div>
      </header>

      <div className="flex-1 px-4 py-6 max-w-3xl mx-auto w-full space-y-6">
        {/* توضیح */}
        <div className="ios-card p-4">
          <h2 className="text-base font-bold text-ios-black mb-2 flex items-center gap-2">
            <Link2 size={18} className="text-primary" />
            همگام‌سازی بین دستگاه‌ها
          </h2>
          <p className="text-sm text-ios-secondary leading-relaxed">
            برای همگام‌سازی داده‌ها بین آیفون و لپ‌تاپ، یک دستگاه کد ۶ رقمی تولید می‌کند و دستگاه دیگر آن را وارد می‌کند. نیازی به ثبت‌نام یا ایمیل نیست. همه داده‌ها با این کد تگ‌گذاری می‌شوند و در Supabase (اگر تنظیم شده باشد) به‌صورت امن و خصوصی ذخیره می‌شوند.
          </p>
        </div>

        {/* اگر کد دارد، نمایش کد فعلی */}
        {code && !mode && (
          <div className="ios-card p-5 text-center">
            <p className="text-xs text-ios-secondary mb-2">کد جفت‌شدن فعلی شما</p>
            <p className="text-3xl font-bold text-primary tracking-widest" dir="ltr">
              {toPersianDigits(code)}
            </p>
            <p className="text-xs text-ios-tertiary mt-3 mb-4">
              این کد را در دستگاه دیگر وارد کن تا داده‌ها همگام شوند.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setMode("enter")}
                className="flex-1 py-2.5 text-sm font-medium text-primary border border-primary/30 rounded-lg bg-accent/30"
              >
                وارد کردن کد دیگر
              </button>
              <button
                onClick={handleUnpair}
                className="py-2.5 px-4 text-sm font-medium text-destructive border border-destructive/30 rounded-lg"
              >
                لغو جفت‌شدن
              </button>
            </div>
          </div>
        )}

        {/* نمایش کد جدید */}
        {mode === "show" && code && (
          <div className="ios-card p-5 text-center">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
              <Smartphone size={24} className="text-primary" />
            </div>
            <p className="text-sm text-ios-secondary mb-3">کد را در دستگاه دیگر وارد کن:</p>
            <p className="text-4xl font-bold text-primary tracking-widest mb-4" dir="ltr">
              {toPersianDigits(code)}
            </p>

            <div className="bg-ios-gray-dark rounded-lg p-3 text-right mb-4">
              <p className="text-xs font-semibold text-ios-black mb-1">مراحل در دستگاه دیگر:</p>
              <ol className="text-xs text-ios-secondary space-y-1 list-decimal pr-4">
                <li>این اپ را در آیفون یا لپ‌تاپ دیگر باز کن</li>
                <li>به «تنظیمات ← جفت‌شدن دستگاه» برو</li>
                <li>گزینه «وارد کردن کد» را بزن</li>
                <li>کد بالا را وارد کن</li>
              </ol>
            </div>

            <button onClick={() => setMode(null)} className="w-full ios-button">
              <Check size={16} className="inline ml-1" />
              انجام شد
            </button>
          </div>
        )}

        {/* وارد کردن کد */}
        {mode === "enter" && (
          <div className="ios-card p-5">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
              <Laptop size={24} className="text-primary" />
            </div>
            <p className="text-sm text-ios-secondary text-center mb-4">
              کد ۶ رقمی دستگاه دیگر را وارد کن:
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={toPersianDigits(enteredCode)}
              onChange={(e) => {
                const raw = e.target.value;
                // فقط اعداد را نگه دار
                const digits = raw.replace(/[^\d۰-۹]/g, "").replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
                setEnteredCode(digits);
              }}
              placeholder="مثلاً: ۱۲۳۴۵۶"
              dir="ltr"
              className="w-full text-center text-2xl font-bold tracking-widest px-3 py-3 rounded-lg border border-input bg-white focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              onClick={handleEnter}
              disabled={enteredCode.length !== 6 || busy}
              className="w-full ios-button mt-4 flex items-center justify-center gap-2"
            >
              {busy ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  در حال جفت‌شدن...
                </>
              ) : (
                <>
                  <Link2 size={16} />
                  جفت‌شدن
                </>
              )}
            </button>
            <button
              onClick={() => setMode(null)}
              className="w-full mt-2 py-2 text-sm text-ios-tertiary"
            >
              <X size={14} className="inline ml-1" />
              انصراف
            </button>
          </div>
        )}

        {/* حالت اولیه — اگر هیچ کدی ندارد و حالت انتخاب نشده */}
        {!code && !mode && (
          <div className="space-y-3">
            <button
              onClick={handleGenerate}
              disabled={busy}
              className="ios-card p-4 w-full text-right flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center shrink-0">
                <Smartphone size={20} className="text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-ios-black">تولید کد از این دستگاه</p>
                <p className="text-xs text-ios-secondary">این دستگاه را به‌عنوان مبدا انتخاب کن</p>
              </div>
            </button>

            <button
              onClick={() => setMode("enter")}
              className="ios-card p-4 w-full text-right flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center shrink-0">
                <Laptop size={20} className="text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-ios-black">وارد کردن کد از دستگاه دیگر</p>
                <p className="text-xs text-ios-secondary">این دستگاه را به دستگاه دیگر وصل کن</p>
              </div>
            </button>
          </div>
        )}

        {/* نکته امنیتی */}
        <div className="ios-card p-4 bg-accent/20">
          <h3 className="text-sm font-semibold text-ios-black mb-1 flex items-center gap-1.5">
            <SettingsIcon size={14} />
            امنیت داده‌ها
          </h3>
          <p className="text-xs text-ios-secondary leading-relaxed">
            کد جفت‌شدن شناسه داده‌های توست — آن را فقط با دستگاه‌های خودت به اشتراک بگذار. در Supabase از قابلیت Row Level Security استفاده می‌شود: فقط دستگاه‌هایی که این کد را دارند می‌توانند داده‌ها را بخوانند یا تغییر دهند.
          </p>
        </div>
      </div>
    </div>
  );
}
