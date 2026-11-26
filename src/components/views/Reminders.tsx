// ==========================================================================
// ویو یادآوری‌ها — همه یادآوری‌های همه خودروها
// با امکان دانلود فایل .ics (تقویم) برای هر کدام یا همه
// ==========================================================================

"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { listCars, listServices, listServiceTypes, getSettings } from "@/lib/db";
import { buildAllReminders, reminderShortText } from "@/lib/reminders";
import { Car, Service, ServiceType, Reminder, ReminderStatus } from "@/lib/types";
import { generateReminderICS, generateAllRemindersICS, downloadICS } from "@/lib/ics";
import { ReminderBadge } from "@/components/ReminderBadge";
import { EmptyState } from "@/components/EmptyState";
import { Bell, Calendar, Download, DownloadCloud, Filter } from "lucide-react";
import { formatNumber } from "@/lib/format";
import { jalaliLongString } from "@/lib/jalali";

export function Reminders() {
  const [cars, setCars] = useState<Car[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [filterStatus, setFilterStatus] = useState<ReminderStatus | "all">("all");
  const [filterCarId, setFilterCarId] = useState<string>("");

  useEffect(() => {
    (async () => {
      const settings = await getSettings();
      const allCars = await listCars(settings.group_id);
      setCars(allCars);
      const allTypes = await listServiceTypes(settings.group_id);
      setServiceTypes(allTypes);
      const allServices = await listServices({});
      setServices(allServices);
      const allReminders = await buildAllReminders({
        cars: allCars,
        serviceTypes: allTypes,
        services: allServices,
      });
      setReminders(allReminders);
    })();
  }, []);

  const filtered = reminders.filter((r) => {
    if (filterStatus !== "all" && r.status !== filterStatus) return false;
    if (filterCarId && r.car_id !== filterCarId) return false;
    return true;
  });

  const overdueCount = reminders.filter((r) => r.status === "overdue").length;
  const nearCount = reminders.filter((r) => r.status === "near").length;
  const activeReminders = reminders.filter((r) => r.status === "overdue" || r.status === "near");

  // دانلود همه .ics
  const handleDownloadAll = () => {
    if (activeReminders.length === 0) return;
    const ics = generateAllRemindersICS(activeReminders, { alarmMinutesBefore: 60 * 24 });
    downloadICS(ics, "yadavari-khodro.ics");
  };

  // دانلود یک .ics
  const handleDownloadOne = (r: Reminder) => {
    const ics = generateReminderICS(r, { alarmMinutesBefore: 60 * 24 });
    const filename = `yadavari-${r.car_name}-${r.service_type_name}.ics`
      .replace(/\s+/g, "-")
      .replace(/[\\/:*?"<>|]/g, "");
    downloadICS(ics, filename);
  };

  if (cars.length === 0) {
    return (
      <div className="px-4 py-6 max-w-3xl mx-auto">
        <EmptyState
          icon={Bell}
          title="یادآوری‌ای برای نمایش نیست"
          description="اول یک خودرو اضافه کن و سرویس‌هایش را ثبت کن تا یادآوری‌های بعدی محاسبه شوند."
        />
      </div>
    );
  }

  return (
    <div className="px-4 py-6 max-w-3xl mx-auto space-y-4">
      {/* خلاصه */}
      <div className="grid grid-cols-3 gap-3">
        <div className="ios-card p-3 text-center">
          <p className="text-xs text-ios-secondary">عقب‌افتاده</p>
          <p className="text-xl font-bold text-destructive">{formatNumber(overdueCount)}</p>
        </div>
        <div className="ios-card p-3 text-center">
          <p className="text-xs text-ios-secondary">نزدیک</p>
          <p className="text-xl font-bold text-amber-600">{formatNumber(nearCount)}</p>
        </div>
        <div className="ios-card p-3 text-center">
          <p className="text-xs text-ios-secondary">کل یادآوری‌ها</p>
          <p className="text-xl font-bold text-ios-black">{formatNumber(reminders.length)}</p>
        </div>
      </div>

      {/* دکمه دانلود همه */}
      {activeReminders.length > 0 && (
        <button
          onClick={handleDownloadAll}
          className="ios-button w-full flex items-center justify-center gap-2"
        >
          <DownloadCloud size={18} />
          دانلود همه یادآوری‌ها به تقویم (.ics)
        </button>
      )}

      {/* فیلترها */}
      <div className="flex items-center gap-2 overflow-x-auto ios-scroll pb-1">
        <Filter size={14} className="text-ios-tertiary shrink-0" />
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as ReminderStatus | "all")}
          className="px-3 py-1.5 rounded-lg border border-input bg-white text-sm shrink-0"
        >
          <option value="all">همه وضعیت‌ها</option>
          <option value="overdue">عقب‌افتاده</option>
          <option value="near">نزدیک</option>
          <option value="normal">عادی</option>
          <option value="no_data">بدون سرویس قبلی</option>
        </select>
        <select
          value={filterCarId}
          onChange={(e) => setFilterCarId(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-input bg-white text-sm shrink-0"
        >
          <option value="">همه خودروها</option>
          {cars.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* لیست یادآوری‌ها */}
      {filtered.length === 0 ? (
        <div className="ios-card p-6 text-center">
          <Bell size={28} className="mx-auto text-ios-tertiary mb-2" />
          <p className="text-sm text-ios-secondary">یادآوری‌ای با این فیلتر یافت نشد.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <div key={`${r.car_id}-${r.service_type_id}`} className="ios-card p-4">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-ios-black truncate">
                    {r.service_type_name}
                  </h3>
                  <p className="text-xs text-ios-secondary truncate">{r.car_name}</p>
                </div>
                <ReminderBadge status={r.status} />
              </div>

              <p className="text-xs text-ios-secondary mb-3">{reminderShortText(r)}</p>

              {/* جزئیات */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border text-[11px]">
                <div>
                  <p className="text-ios-tertiary">آخرین سرویس</p>
                  <p className="text-ios-black">
                    {r.last_service_date ? jalaliLongString(r.last_service_date) : "—"}
                  </p>
                </div>
                {r.last_service_km !== null && (
                  <div>
                    <p className="text-ios-tertiary">کیلومتر آخرین سرویس</p>
                    <p className="text-ios-black">{formatNumber(r.last_service_km)} km</p>
                  </div>
                )}
                {r.next_km !== null && (
                  <div>
                    <p className="text-ios-tertiary">سرویس بعدی در</p>
                    <p className="text-ios-black">{formatNumber(r.next_km)} km</p>
                  </div>
                )}
                {r.next_date && (
                  <div>
                    <p className="text-ios-tertiary">یا در تاریخ</p>
                    <p className="text-ios-black">{jalaliLongString(r.next_date)}</p>
                  </div>
                )}
              </div>

              {/* دکمه دانلود .ics فقط برای یادآوری‌های فعال */}
              {(r.status === "near" || r.status === "overdue") && (
                <button
                  onClick={() => handleDownloadOne(r)}
                  className="mt-3 w-full flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-primary border border-primary/30 rounded-lg bg-accent/30"
                >
                  <Calendar size={14} />
                  افزودن به تقویم iOS
                  <Download size={12} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* توضیح راهکار اعلان iOS */}
      <div className="ios-card p-4 bg-amber-50/50">
        <h4 className="text-sm font-semibold text-ios-black mb-1 flex items-center gap-1.5">
          <Bell size={14} className="text-amber-600" />
          درباره اعلان‌های iOS
        </h4>
        <p className="text-xs text-ios-secondary leading-relaxed">
          Push بومی PWA در iOS فقط روی نسخه‌های ۱۶.۴ به بالا و پس از نصب اپ روی صفحه اصلی کار می‌کند. برای پایداری روی همه نسخه‌ها، از فایل تقویم (.ics) استفاده می‌کنیم: روی «افزودن به تقویم iOS» بزن، فایل دانلود می‌شود، روی آن بزن تا تقویم iOS آن را باز کند و رویداد با اعلان بومی یک روز قبل به تو یادآوری کند.
        </p>
      </div>
    </div>
  );
}
