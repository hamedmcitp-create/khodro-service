// ==========================================================================
// ویو داشبورد — صفحه اصلی
// نشان می‌دهد:
//   - خودروی پیش‌فرض (یا پیام افزودن)
//   - تعداد یادآوری‌های نزدیک/عقب‌افتاده
//   - کیلومتر فعلی
//   - آخرین سرویس‌ها
//   - دکمه ثبت سرویس سریع
// ==========================================================================

"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { listCars, listServices, listServiceTypes, getSettings } from "@/lib/db";
import { buildAllReminders } from "@/lib/reminders";
import { Car, Service, ServiceType, Reminder } from "@/lib/types";
import { formatKm, formatNumber, formatCurrencyShort } from "@/lib/format";
import { jalaliLongString, toPersianDigits } from "@/lib/jalali";
import { StatCard } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { ReminderBadge } from "@/components/ReminderBadge";
import { Car as CarIcon, Bell, AlertTriangle, Plus, Wrench, ChevronLeft, Calendar } from "lucide-react";

export function Dashboard() {
  const navigate = useAppStore((s) => s.navigate);
  const [cars, setCars] = useState<Car[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [defaultCarId, setDefaultCarId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const settings = await getSettings();
      const allCars = await listCars(settings.group_id);
      setCars(allCars);
      setDefaultCarId(settings.default_car_id || allCars[0]?.id || null);

      const allServices = await listServices({});
      setServices(allServices);

      const allTypes = await listServiceTypes(settings.group_id);
      setServiceTypes(allTypes);

      const allReminders = await buildAllReminders({
        cars: allCars,
        serviceTypes: allTypes,
        services: allServices,
      });
      setReminders(allReminders);
    })();
  }, []);

  const defaultCar = cars.find((c) => c.id === defaultCarId) || cars[0];
  const nearCount = reminders.filter((r) => r.status === "near").length;
  const overdueCount = reminders.filter((r) => r.status === "overdue").length;
  const totalCost = services.reduce((sum, s) => sum + s.cost, 0);
  const recentServices = services.slice(0, 5);

  // حالت خالی — اولین بار
  if (cars.length === 0) {
    return (
      <div className="px-4 py-6 max-w-3xl mx-auto">
        <EmptyState
          icon={CarIcon}
          title="هنوز خودروای ثبت نکرده‌ای"
          description="برای شروع، اولین خودروی خود را اضافه کن تا سرویس‌ها و یادآوری‌ها را مدیریت کنیم."
          actionLabel="افزودن خودرو"
          onAction={() => navigate("car-new")}
        />
      </div>
    );
  }

  return (
    <div className="px-4 py-6 max-w-3xl mx-auto space-y-6">
      {/* بخش خلاصه */}
      <section>
        <h2 className="text-lg font-bold text-ios-black mb-3">خلاصه</h2>
        <div className="grid grid-cols-2 gap-3">
          <StatCard
            label="خودروها"
            value={formatNumber(cars.length)}
            icon={CarIcon}
            onClick={() => navigate("cars")}
          />
          <StatCard
            label="یادآوری نزدیک"
            value={formatNumber(nearCount)}
            icon={Bell}
            tone={nearCount > 0 ? "warning" : "default"}
            onClick={() => navigate("reminders")}
          />
          <StatCard
            label="عقب‌افتاده"
            value={formatNumber(overdueCount)}
            icon={AlertTriangle}
            tone={overdueCount > 0 ? "danger" : "default"}
            onClick={() => navigate("reminders")}
          />
          <StatCard
            label="مجموع هزینه‌ها"
            value={formatCurrencyShort(totalCost)}
            icon={Wrench}
            onClick={() => navigate("services")}
          />
        </div>
      </section>

      {/* خودروی پیش‌فرض */}
      {defaultCar && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-ios-black">خودرو پیش‌فرض</h2>
            <button
              onClick={() => navigate("car-detail", { id: defaultCar.id })}
              className="text-primary text-sm flex items-center gap-0.5"
            >
              جزئیات
              <ChevronLeft size={16} />
            </button>
          </div>
          <div className="ios-card p-4">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-ios-black">{defaultCar.name}</h3>
                <p className="text-xs text-ios-secondary mt-0.5">
                  {defaultCar.model} • {toPersianDigits(String(defaultCar.year))}
                </p>
                <p className="text-xs text-ios-tertiary mt-0.5">{defaultCar.plate}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center">
                <CarIcon size={20} className="text-primary" />
              </div>
            </div>
            <div className="pt-3 border-t border-border">
              <p className="text-xs text-ios-secondary">کیلومتر فعلی</p>
              <p className="text-lg font-bold text-ios-black">{formatKm(defaultCar.current_km)}</p>
            </div>
          </div>
          {/* دکمه ثبت سرویس سریع */}
          <button
            onClick={() => navigate("service-new", { car_id: defaultCar.id })}
            className="ios-button w-full mt-3 flex items-center justify-center gap-2"
          >
            <Plus size={18} />
            ثبت سرویس جدید
          </button>
        </section>
      )}

      {/* یادآوری‌های فعال */}
      {(nearCount > 0 || overdueCount > 0) && (
        <section>
          <h2 className="text-lg font-bold text-ios-black mb-3">یادآوری‌های فعال</h2>
          <div className="ios-list">
            {reminders
              .filter((r) => r.status === "overdue" || r.status === "near")
              .slice(0, 5)
              .map((r) => (
                <div key={`${r.car_id}-${r.service_type_id}`} className="ios-list-item">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-ios-black truncate">
                      {r.service_type_name}
                    </p>
                    <p className="text-xs text-ios-secondary truncate">{r.car_name}</p>
                  </div>
                  <ReminderBadge status={r.status} />
                </div>
              ))}
          </div>
        </section>
      )}

      {/* آخرین سرویس‌ها */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-ios-black">آخرین سرویس‌ها</h2>
          <button
            onClick={() => navigate("services")}
            className="text-primary text-sm flex items-center gap-0.5"
          >
            همه
            <ChevronLeft size={16} />
          </button>
        </div>
        {recentServices.length === 0 ? (
          <div className="ios-card p-6 text-center">
            <Calendar size={28} className="mx-auto text-ios-tertiary mb-2" />
            <p className="text-sm text-ios-secondary">هنوز سرویسی ثبت نشده است.</p>
          </div>
        ) : (
          <div className="ios-list">
            {recentServices.map((s) => {
              const car = cars.find((c) => c.id === s.car_id);
              const st = serviceTypes.find((t) => t.id === s.service_type_id);
              return (
                <div key={s.id} className="ios-list-item">
                  <div className="w-10 h-10 rounded-lg bg-accent/50 flex items-center justify-center shrink-0">
                    <Wrench size={18} className="text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-ios-black truncate">
                      {st?.name || "سرویس"}
                    </p>
                    <p className="text-xs text-ios-secondary truncate">
                      {car?.name} • {jalaliLongString(s.service_date)}
                    </p>
                  </div>
                  <p className="text-xs text-ios-tertiary">{formatKm(s.km_at_service)}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
