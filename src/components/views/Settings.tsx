// ==========================================================================
// ویو تنظیمات — واحد پول، خودرو پیش‌فرض، پشتیبان، همگام‌سازی
// ==========================================================================

"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { listCars, getSettings, updateSettings, exportAllData, importAllData, wipeAll } from "@/lib/db";
import { syncAll, isSyncEnabled } from "@/lib/sync";
import { getPendingSyncCount } from "@/lib/db";
import { Car, Settings as SettingsType } from "@/lib/types";
import { ChevronLeft, Download, Upload, RefreshCw, Trash2, Link2, Cloud } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { toPersianDigits } from "@/lib/jalali";

export function Settings() {
  const navigate = useAppStore((s) => s.navigate);
  const [settings, setSettings] = useState<SettingsType | null>(null);
  const [cars, setCars] = useState<Car[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await getSettings();
      setSettings(s);
      const allCars = await listCars(s.group_id);
      setCars(allCars);
      setPendingCount(await getPendingSyncCount());
    })();
  }, []);

  const handleUpdateDefaultCar = async (carId: string) => {
    await updateSettings({ default_car_id: carId || null });
    setSettings((s) => (s ? { ...s, default_car_id: carId || null } : s));
    toast({ title: "خودرو پیش‌فرض به‌روز شد" });
  };

  const handleSync = async () => {
    if (!isSyncEnabled()) {
      toast({ title: "همگام‌سازی غیرفعال است", description: "ابتدا Supabase را تنظیم کن." });
      return;
    }
    setSyncing(true);
    try {
      const result = await syncAll();
      toast({
        title: "همگام‌سازی انجام شد",
        description: `${toPersianDigits(result.pushed)} ارسال، ${toPersianDigits(result.pulled)} دریافت`,
      });
      setPendingCount(await getPendingSyncCount());
    } catch (err) {
      console.error(err);
      toast({ title: "خطا در همگام‌سازی", variant: "destructive" });
    } finally {
      setSyncing(false);
    }
  };

  const handleExport = async () => {
    const json = await exportAllData();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `khodro-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast({ title: "فایل پشتیبان دانلود شد" });
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importAllData(text);
      toast({ title: "داده‌ها بازیابی شدند" });
      // بارگذاری مجدد
      const s = await getSettings();
      setSettings(s);
      const allCars = await listCars(s.group_id);
      setCars(allCars);
    } catch (err) {
      console.error(err);
      toast({ title: "خطا در بازیابی", description: "فایل نامعتبر است.", variant: "destructive" });
    }
  };

  const handleWipe = async () => {
    if (!confirm("همه داده‌ها پاک شوند؟ این کار قابل بازگشت نیست!")) return;
    if (!confirm("مطمئنی؟ همه خودروها و سرویس‌ها حذف می‌شوند.")) return;
    await wipeAll();
    toast({ title: "همه داده‌ها پاک شدند" });
    // بارگذاری مجدد صفحه
    if (typeof window !== "undefined") window.location.reload();
  };

  if (!settings) {
    return <div className="px-4 py-6">در حال بارگذاری...</div>;
  }

  const syncEnabled = isSyncEnabled();

  return (
    <div className="px-4 py-6 max-w-3xl mx-auto space-y-6">
      {/* خودرو پیش‌فرض */}
      <section>
        <h2 className="text-base font-bold text-ios-black mb-3">عمومی</h2>
        <div className="ios-list">
          <div className="ios-list-item">
            <div className="flex-1">
              <p className="text-sm text-ios-black">خودرو پیش‌فرض</p>
              <p className="text-xs text-ios-tertiary">در داشبورد نمایش داده می‌شود</p>
            </div>
            <select
              value={settings.default_car_id || ""}
              onChange={(e) => handleUpdateDefaultCar(e.target.value)}
              className="text-sm px-2 py-1 rounded border border-input bg-white"
            >
              <option value="">انتخاب...</option>
              {cars.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="ios-list-item">
            <div className="flex-1">
              <p className="text-sm text-ios-black">واحد پول</p>
            </div>
            <select
              value={settings.currency}
              onChange={async (e) => {
                await updateSettings({ currency: e.target.value });
                setSettings((s) => (s ? { ...s, currency: e.target.value } : s));
              }}
              className="text-sm px-2 py-1 rounded border border-input bg-white"
            >
              <option value="تومان">تومان</option>
              <option value="ریال">ریال</option>
              <option value="درهم">درهم</option>
              <option value="دلار">دلار</option>
            </select>
          </div>
        </div>
      </section>

      {/* جفت‌شدن دستگاه‌ها */}
      <section>
        <h2 className="text-base font-bold text-ios-black mb-3">همگام‌سازی</h2>
        <div className="ios-list">
          <button
            onClick={() => navigate("pair")}
            className="ios-list-item w-full text-right"
          >
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <Link2 size={16} className="text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-ios-black">جفت‌شدن دستگاه‌ها</p>
              <p className="text-xs text-ios-tertiary">
                {settings.group_id ? `کد فعلی: ${toPersianDigits(settings.group_id)}` : "جفت نشده"}
              </p>
            </div>
            <ChevronLeft size={16} className="text-ios-tertiary" />
          </button>

          <div className="ios-list-item">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <Cloud size={16} className="text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-ios-black">وضعیت همگام‌سازی ابری</p>
              <p className="text-xs text-ios-tertiary">
                {syncEnabled
                  ? pendingCount > 0
                    ? `${toPersianDigits(pendingCount)} مورد در انتظار ارسال`
                    : "همه چیز همگام است"
                  : "غیرفعال (Supabase تنظیم نشده)"}
              </p>
            </div>
            {syncEnabled && (
              <button
                onClick={handleSync}
                disabled={syncing}
                className="text-primary text-xs font-medium flex items-center gap-1"
              >
                <RefreshCw size={12} className={syncing ? "animate-spin" : ""} />
                {syncing ? "در حال..." : "همگام کن"}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* پشتیبان‌گیری */}
      <section>
        <h2 className="text-base font-bold text-ios-black mb-3">پشتیبان و بازیابی</h2>
        <div className="ios-list">
          <button onClick={handleExport} className="ios-list-item w-full text-right">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <Download size={16} className="text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-ios-black">خروجی فایل پشتیبان</p>
              <p className="text-xs text-ios-tertiary">دانلود همه داده‌ها به فایل JSON</p>
            </div>
            <ChevronLeft size={16} className="text-ios-tertiary" />
          </button>

          <label className="ios-list-item w-full text-right cursor-pointer">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <Upload size={16} className="text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-ios-black">بازیابی از فایل</p>
              <p className="text-xs text-ios-tertiary">وارد کردن فایل پشتیبان JSON</p>
            </div>
            <ChevronLeft size={16} className="text-ios-tertiary" />
            <input
              type="file"
              accept="application/json"
              onChange={handleImport}
              className="hidden"
            />
          </label>
        </div>
      </section>

      {/* خطرناک */}
      <section>
        <h2 className="text-base font-bold text-destructive mb-3">منطقه خطر</h2>
        <div className="ios-list">
          <button onClick={handleWipe} className="ios-list-item w-full text-right">
            <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
              <Trash2 size={16} className="text-destructive" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-destructive">پاک کردن همه داده‌ها</p>
              <p className="text-xs text-ios-tertiary">حذف دائمی همه خودروها و سرویس‌ها</p>
            </div>
          </button>
        </div>
      </section>

      {/* درباره */}
      <section className="text-center pb-4">
        <p className="text-xs text-ios-tertiary">سرویس و نگهداری خودرو — نسخه ۱.۰.۰</p>
        <p className="text-[10px] text-ios-tertiary mt-1">PWA — آفلاین + همگام‌سازی اختیاری</p>
      </section>
    </div>
  );
}
