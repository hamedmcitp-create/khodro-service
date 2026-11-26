// ==========================================================================
// ویو فرم سرویس — افزودن یا ویرایش
// ==========================================================================

"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import {
  getService,
  saveService,
  deleteService,
  listCars,
  listServiceTypes,
  getSettings,
} from "@/lib/db";
import { Car, Service, ServiceType } from "@/lib/types";
import { v4 as uuidv4 } from "uuid";
import { FormHeader } from "@/components/FormHeader";
import { DateInput } from "@/components/DateInput";
import { todayJalali, jalaliStringToGregorianISO, toEnglishDigits, gregorianToJalaliString, toPersianDigits } from "@/lib/jalali";

// تبدیل ISO میلادی به نمایش شمسی فارسی با اعداد فارسی
function gregorianToJalaliDisplay(iso: string): string {
  return toPersianDigits(gregorianToJalaliString(iso));
}
import { formatCurrencyShort } from "@/lib/format";
import { Trash2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface Props {
  mode: "new" | "edit";
  serviceId?: string;
  presetCarId?: string;
}

export function ServiceForm({ mode, serviceId, presetCarId }: Props) {
  const navigate = useAppStore((s) => s.navigate);
  const goBack = useAppStore((s) => s.goBack);
  const [saving, setSaving] = useState(false);
  const [cars, setCars] = useState<Car[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
  const [form, setForm] = useState({
    car_id: presetCarId || "",
    service_type_id: "",
    service_date_jalali: todayJalali(),
    km_at_service: "",
    cost: "",
    mechanic: "",
    notes: "",
  });

  useEffect(() => {
    (async () => {
      const settings = await getSettings();
      const allCars = await listCars(settings.group_id);
      setCars(allCars);
      const allTypes = await listServiceTypes(settings.group_id);
      setServiceTypes(allTypes);

      if (mode === "edit" && serviceId) {
        const s = await getService(serviceId);
        if (s) {
          setForm({
            car_id: s.car_id,
            service_type_id: s.service_type_id,
            service_date_jalali: gregorianToJalaliDisplay(s.service_date),
            km_at_service: String(s.km_at_service),
            cost: String(s.cost),
            mechanic: s.mechanic,
            notes: s.notes,
          });
        }
      } else if (mode === "new" && !presetCarId && allCars.length > 0) {
        // اگر خودروی preset نداریم، اولین خودرو را انتخاب کن
        setForm((f) => ({ ...f, car_id: allCars[0].id }));
      }
    })();
  }, [mode, serviceId, presetCarId]);

  const handleSave = async () => {
    if (!form.car_id) {
      toast({ title: "خودرو را انتخاب کن", variant: "destructive" });
      return;
    }
    if (!form.service_type_id) {
      toast({ title: "نوع سرویس را انتخاب کن", variant: "destructive" });
      return;
    }
    if (!form.km_at_service) {
      toast({ title: "کیلومتر هنگام سرویس را وارد کن", variant: "destructive" });
      return;
    }

    const iso = jalaliStringToGregorianISO(form.service_date_jalali);
    if (!iso) {
      toast({ title: "تاریخ نامعتبر است", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const settings = await getSettings();
      const now = new Date().toISOString();
      const service: Service = {
        id: mode === "edit" && serviceId ? serviceId : uuidv4(),
        group_id: settings.group_id || "local",
        car_id: form.car_id,
        service_type_id: form.service_type_id,
        service_date: iso,
        km_at_service: parseInt(toEnglishDigits(form.km_at_service), 10) || 0,
        cost: parseInt(toEnglishDigits(form.cost), 10) || 0,
        mechanic: form.mechanic.trim(),
        notes: form.notes.trim(),
        is_deleted: false,
        created_at: now,
        updated_at: now,
      };
      await saveService(service);
      toast({ title: mode === "new" ? "سرویس ثبت شد" : "سرویس به‌روز شد" });
      goBack();
    } catch (err) {
      console.error(err);
      toast({ title: "خطا در ذخیره", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!serviceId) return;
    if (!confirm("این سرویس حذف شود؟")) return;
    await deleteService(serviceId);
    toast({ title: "سرویس حذف شد" });
    goBack();
  };

  if (cars.length === 0) {
    return (
      <div className="min-h-screen flex flex-col">
        <FormHeader title="ثبت سرویس" onBack={goBack} backLabel="لغو" />
        <div className="flex-1 px-4 py-6 max-w-3xl mx-auto w-full text-center">
          <p className="text-sm text-ios-secondary mb-4">اول باید یک خودرو ثبت کنی.</p>
          <button onClick={() => navigate("car-new")} className="ios-button">
            افزودن خودرو
          </button>
        </div>
      </div>
    );
  }

  if (serviceTypes.length === 0) {
    return (
      <div className="min-h-screen flex flex-col">
        <FormHeader title="ثبت سرویس" onBack={goBack} backLabel="لغو" />
        <div className="flex-1 px-4 py-6 max-w-3xl mx-auto w-full text-center">
          <p className="text-sm text-ios-secondary mb-4">هیچ نوع سرویسی تعریف نشده.</p>
          <button onClick={() => navigate("service-types")} className="ios-button">
            تعریف نوع سرویس
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <FormHeader
        title={mode === "new" ? "ثبت سرویس" : "ویرایش سرویس"}
        onSave={handleSave}
        saving={saving}
        onBack={goBack}
        backLabel="لغو"
      />

      <div className="flex-1 px-4 py-6 max-w-3xl mx-auto w-full space-y-4">
        {/* انتخاب خودرو */}
        <div className="ios-list">
          <div className="ios-list-item flex-col items-start !min-h-0 py-3">
            <label className="text-xs text-ios-secondary mb-1.5 block">خودرو</label>
            <select
              value={form.car_id}
              onChange={(e) => setForm((f) => ({ ...f, car_id: e.target.value }))}
              className="w-full px-0 py-1 text-base border-0 bg-transparent focus:outline-none"
            >
              {cars.map((c) => (
                <option key={c.id} value={c.id}>{c.name} — {c.plate}</option>
              ))}
            </select>
          </div>

          {/* نوع سرویس */}
          <div className="ios-list-item flex-col items-start !min-h-0 py-3">
            <label className="text-xs text-ios-secondary mb-1.5 block">نوع سرویس</label>
            <select
              value={form.service_type_id}
              onChange={(e) => setForm((f) => ({ ...f, service_type_id: e.target.value }))}
              className="w-full px-0 py-1 text-base border-0 bg-transparent focus:outline-none"
            >
              <option value="">انتخاب کنید...</option>
              {serviceTypes.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* تاریخ و کیلومتر */}
        <div className="ios-card p-4 space-y-4">
          <DateInput
            value={jalaliStringToGregorianISO(form.service_date_jalali)}
            onChange={(iso) => {
              if (iso) {
                setForm((f) => ({ ...f, service_date_jalali: gregorianToJalaliDisplay(iso) }));
              }
            }}
            label="تاریخ انجام سرویس (شمسی)"
          />
          <div>
            <label htmlFor="km_at_service" className="text-xs text-ios-secondary mb-1.5 block">
              کیلومتر هنگام سرویس
            </label>
            <input
              id="km_at_service"
              type="text"
              inputMode="numeric"
              value={form.km_at_service}
              onChange={(e) =>
                setForm((f) => ({ ...f, km_at_service: toEnglishDigits(e.target.value) }))
              }
              placeholder="مثلاً: ۸۰۰۰۰"
              className="w-full px-3 py-2.5 text-base rounded-lg border border-input bg-white focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        {/* هزینه و تعمیرکار */}
        <div className="ios-list">
          <div className="ios-list-item flex-col items-start !min-h-0 py-3">
            <label htmlFor="cost" className="text-xs text-ios-secondary mb-1.5 block">
              هزینه (تومان)
            </label>
            <input
              id="cost"
              type="text"
              inputMode="numeric"
              value={form.cost}
              onChange={(e) =>
                setForm((f) => ({ ...f, cost: toEnglishDigits(e.target.value) }))
              }
              placeholder="مثلاً: ۵۰۰۰۰۰"
              className="w-full px-0 py-1 text-base border-0 focus:outline-none"
            />
            {form.cost && parseInt(toEnglishDigits(form.cost), 10) > 0 && (
              <p className="text-[11px] text-ios-tertiary mt-1">
                {formatCurrencyShort(parseInt(toEnglishDigits(form.cost), 10))}
              </p>
            )}
          </div>

          <div className="ios-list-item flex-col items-start !min-h-0 py-3">
            <label htmlFor="mechanic" className="text-xs text-ios-secondary mb-1.5 block">
              تعمیرکار / مرکز سرویس
            </label>
            <input
              id="mechanic"
              type="text"
              value={form.mechanic}
              onChange={(e) => setForm((f) => ({ ...f, mechanic: e.target.value }))}
              placeholder="مثلاً: تعمیرگاه رضا"
              className="w-full px-0 py-1 text-base border-0 focus:outline-none"
            />
          </div>
        </div>

        {/* توضیحات */}
        <div className="ios-card p-4">
          <label htmlFor="notes" className="text-xs text-ios-secondary mb-1.5 block">
            توضیحات (اختیاری)
          </label>
          <textarea
            id="notes"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="مثلاً: روغن ۱۰W40 کاسترول استفاده شد"
            rows={3}
            className="w-full px-3 py-2 text-sm rounded-lg border border-input bg-white focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          />
        </div>

        {/* دکمه حذف در حالت ویرایش */}
        {mode === "edit" && serviceId && (
          <button
            onClick={handleDelete}
            className="w-full flex items-center justify-center gap-2 py-3 text-destructive text-sm font-medium border border-destructive/30 rounded-lg bg-white"
          >
            <Trash2 size={16} />
            حذف این سرویس
          </button>
        )}
      </div>
    </div>
  );
}
