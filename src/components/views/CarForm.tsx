// ==========================================================================
// ویو فرم خودرو — افزودن یا ویرایش
// ==========================================================================

"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { getCar, saveCar, getSettings, updateSettings } from "@/lib/db";
import { Car } from "@/lib/types";
import { v4 as uuidv4 } from "uuid";
import { FormHeader } from "@/components/FormHeader";
import { toEnglishDigits } from "@/lib/jalali";
import { toast } from "@/hooks/use-toast";

interface Props {
  mode: "new" | "edit";
  carId?: string;
}

export function CarForm({ mode, carId }: Props) {
  const navigate = useAppStore((s) => s.navigate);
  const goBack = useAppStore((s) => s.goBack);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    model: "",
    year: String(new Date().getFullYear() - 621), // معادل شمسی تقریبی سال جاری
    plate: "",
    current_km: "",
    initial_km: "",
  });

  useEffect(() => {
    if (mode === "edit" && carId) {
      (async () => {
        const c = await getCar(carId);
        if (c) {
          setForm({
            name: c.name,
            model: c.model,
            year: String(c.year),
            plate: c.plate,
            current_km: String(c.current_km),
            initial_km: String(c.initial_km),
          });
        }
      })();
    }
  }, [mode, carId]);

  const handleChange = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // برای فیلدهای عددی، اعداد فارسی را به انگلیسی تبدیل می‌کنیم
    if (field === "year" || field === "current_km" || field === "initial_km") {
      setForm((f) => ({ ...f, [field]: toEnglishDigits(value) }));
    } else {
      setForm((f) => ({ ...f, [field]: value }));
    }
  };

  const handleSave = async () => {
    // اعتبارسنجی
    if (!form.name.trim()) {
      toast({ title: "نام خودرو را وارد کن", variant: "destructive" });
      return;
    }
    if (!form.current_km) {
      toast({ title: "کیلومتر فعلی را وارد کن", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const settings = await getSettings();
      const now = new Date().toISOString();
      const car: Car = {
        id: mode === "edit" && carId ? carId : uuidv4(),
        group_id: settings.group_id || "local",
        name: form.name.trim(),
        model: form.model.trim(),
        year: parseInt(form.year || "1400", 10) || 1400,
        plate: form.plate.trim(),
        current_km: parseInt(form.current_km, 10) || 0,
        initial_km: parseInt(form.initial_km || form.current_km, 10) || 0,
        is_deleted: false,
        created_at: now,
        updated_at: now,
      };
      await saveCar(car);

      // اگر حالت جدید است و هیچ خودروی پیش‌فرضی نداریم، این را پیش‌فرض کن
      if (mode === "new" && !settings.default_car_id) {
        await updateSettings({ default_car_id: car.id });
      }

      toast({ title: mode === "new" ? "خودرو افزوده شد" : "خودرو به‌روز شد" });
      if (mode === "edit" && carId) {
        navigate("car-detail", { id: carId });
      } else {
        navigate("cars");
      }
    } catch (err) {
      console.error(err);
      toast({ title: "خطا در ذخیره", description: "دوباره تلاش کن.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <FormHeader
        title={mode === "new" ? "افزودن خودرو" : "ویرایش خودرو"}
        onSave={handleSave}
        saving={saving}
        onBack={goBack}
        backLabel="لغو"
      />

      <div className="flex-1 px-4 py-6 max-w-3xl mx-auto w-full">
        <div className="ios-list">
          {/* نام خودرو */}
          <div className="ios-list-item flex-col items-start !min-h-0 py-3">
            <label htmlFor="name" className="text-xs text-ios-secondary mb-1.5 block">
              نام خودرو
            </label>
            <input
              id="name"
              type="text"
              value={form.name}
              onChange={handleChange("name")}
              placeholder="مثلاً: پراید سفید"
              className="w-full px-0 py-1 text-base border-0 focus:outline-none"
              autoFocus
            />
          </div>

          {/* مدل */}
          <div className="ios-list-item flex-col items-start !min-h-0 py-3">
            <label htmlFor="model" className="text-xs text-ios-secondary mb-1.5 block">
              مدل
            </label>
            <input
              id="model"
              type="text"
              value={form.model}
              onChange={handleChange("model")}
              placeholder="مثلاً: پراید ۱۳۱"
              className="w-full px-0 py-1 text-base border-0 focus:outline-none"
            />
          </div>

          {/* سال تولید شمسی */}
          <div className="ios-list-item flex-col items-start !min-h-0 py-3">
            <label htmlFor="year" className="text-xs text-ios-secondary mb-1.5 block">
              سال تولید (شمسی)
            </label>
            <input
              id="year"
              type="text"
              inputMode="numeric"
              value={form.year}
              onChange={handleChange("year")}
              placeholder="مثلاً: ۱۴۰۲"
              className="w-full px-0 py-1 text-base border-0 focus:outline-none"
            />
          </div>

          {/* پلاک */}
          <div className="ios-list-item flex-col items-start !min-h-0 py-3">
            <label htmlFor="plate" className="text-xs text-ios-secondary mb-1.5 block">
              پلاک
            </label>
            <input
              id="plate"
              type="text"
              value={form.plate}
              onChange={handleChange("plate")}
              placeholder="مثلاً: ۱۲-ب-۳۴۵-۲۲"
              className="w-full px-0 py-1 text-base border-0 focus:outline-none"
            />
          </div>

          {/* کیلومتر فعلی */}
          <div className="ios-list-item flex-col items-start !min-h-0 py-3">
            <label htmlFor="current_km" className="text-xs text-ios-secondary mb-1.5 block">
              کیلومتر فعلی
            </label>
            <input
              id="current_km"
              type="text"
              inputMode="numeric"
              value={form.current_km}
              onChange={handleChange("current_km")}
              placeholder="مثلاً: ۸۴۵۰۰"
              className="w-full px-0 py-1 text-base border-0 focus:outline-none"
            />
          </div>

          {/* کیلومتر اولیه (اختیاری) */}
          <div className="ios-list-item flex-col items-start !min-h-0 py-3">
            <label htmlFor="initial_km" className="text-xs text-ios-secondary mb-1.5 block">
              کیلومتر اولیه هنگام خرید (اختیاری)
            </label>
            <input
              id="initial_km"
              type="text"
              inputMode="numeric"
              value={form.initial_km}
              onChange={handleChange("initial_km")}
              placeholder="مثلاً: ۰"
              className="w-full px-0 py-1 text-base border-0 focus:outline-none"
            />
          </div>
        </div>

        <p className="text-xs text-ios-tertiary mt-3 px-1">
          کیلومتر فعلی را در هر زمان می‌توانی ویرایش کنی. با ثبت هر سرویس جدید، اگر کیلومتر آن بیشتر باشد، خودکار به‌روز می‌شود.
        </p>
      </div>
    </div>
  );
}
