// ==========================================================================
// ویو جزئیات خودرو
// نشان می‌دهد: اطلاعات خودرو، یادآوری‌های فعال، آخرین سرویس‌ها، دکمه ثبت سرویس
// ==========================================================================

"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { getCar, listServices, listServiceTypes, deleteCar, getSettings } from "@/lib/db";
import { buildAllReminders, reminderShortText } from "@/lib/reminders";
import { Car, Service, ServiceType, Reminder } from "@/lib/types";
import { formatKm, formatNumber, formatCurrency, formatCurrencyShort } from "@/lib/format";
import { jalaliLongString, toPersianDigits } from "@/lib/jalali";
import { ReminderBadge } from "@/components/ReminderBadge";
import { EmptyState } from "@/components/EmptyState";
import {
  Car as CarIcon,
  Plus,
  Pencil,
  Trash2,
  Wrench,
  Bell,
  ChevronLeft,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface Props {
  carId: string;
}

export function CarDetail({ carId }: Props) {
  const navigate = useAppStore((s) => s.navigate);
  const goBack = useAppStore((s) => s.goBack);
  const [car, setCar] = useState<Car | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);

  useEffect(() => {
    (async () => {
      const c = await getCar(carId);
      if (!c) {
        toast({ title: "خودرو یافت نشد", variant: "destructive" });
        navigate("cars");
        return;
      }
      setCar(c);

      const settings = await getSettings();
      const allTypes = await listServiceTypes(settings.group_id);
      setServiceTypes(allTypes);

      const allServices = await listServices({ car_id: carId });
      setServices(allServices);

      const allReminders = await buildAllReminders({
        cars: [c],
        serviceTypes: allTypes,
        services: allServices,
      });
      setReminders(allReminders);
    })();
  }, [carId, navigate]);

  if (!car) {
    return (
      <div className="px-4 py-6 max-w-3xl mx-auto">
        <p className="text-sm text-ios-secondary">در حال بارگذاری...</p>
      </div>
    );
  }

  const handleDelete = async () => {
    if (!confirm(`آیا مطمئنی می‌خواهی «${car.name}» را حذف کنی؟ همه سرویس‌هایش هم حذف می‌شوند.`)) {
      return;
    }
    await deleteCar(car.id);
    toast({ title: "خودرو حذف شد" });
    navigate("cars");
  };

  const activeReminders = reminders.filter(
    (r) => r.status === "near" || r.status === "overdue",
  );

  return (
    <div className="px-4 py-6 max-w-3xl mx-auto space-y-6">
      {/* نوار بالا با دکمه برگشت */}
      <div className="flex items-center justify-between -mb-2">
        <button
          onClick={goBack}
          className="text-primary text-sm flex items-center gap-0.5"
        >
          <ChevronLeft size={18} className="rotate-180" />
          برگشت
        </button>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("car-edit", { id: car.id })}
            className="text-primary text-sm flex items-center gap-1"
          >
            <Pencil size={16} />
            ویرایش
          </button>
          <button
            onClick={handleDelete}
            className="text-destructive text-sm flex items-center gap-1"
          >
            <Trash2 size={16} />
            حذف
          </button>
        </div>
      </div>

      {/* کارت اطلاعات خودرو */}
      <section className="ios-card p-5">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-accent flex items-center justify-center shrink-0">
            <CarIcon size={28} className="text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-ios-black">{car.name}</h2>
            <p className="text-sm text-ios-secondary mt-0.5">
              {car.model} • مدل {toPersianDigits(String(car.year))}
            </p>
            <p className="text-sm text-ios-tertiary mt-0.5">{car.plate}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-border">
          <div>
            <p className="text-[11px] text-ios-tertiary">کیلومتر فعلی</p>
            <p className="text-sm font-bold text-ios-black">{formatKm(car.current_km)}</p>
          </div>
          <div>
            <p className="text-[11px] text-ios-tertiary">تعداد سرویس</p>
            <p className="text-sm font-bold text-ios-black">{formatNumber(services.length)}</p>
          </div>
          <div>
            <p className="text-[11px] text-ios-tertiary">مجموع هزینه</p>
            <p className="text-sm font-bold text-ios-black">
              {formatCurrencyShort(services.reduce((s, x) => s + x.cost, 0))}
            </p>
          </div>
        </div>
      </section>

      {/* دکمه ثبت سرویس */}
      <button
        onClick={() => navigate("service-new", { car_id: car.id })}
        className="ios-button w-full flex items-center justify-center gap-2"
      >
        <Plus size={18} />
        ثبت سرویس جدید برای این خودرو
      </button>

      {/* یادآوری‌های فعال */}
      {activeReminders.length > 0 && (
        <section>
          <h3 className="text-base font-bold text-ios-black mb-3 flex items-center gap-2">
            <Bell size={18} className="text-primary" />
            یادآوری‌های فعال
          </h3>
          <div className="ios-list">
            {activeReminders.map((r) => (
              <div key={`${r.car_id}-${r.service_type_id}`} className="ios-list-item">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-ios-black truncate">
                    {r.service_type_name}
                  </p>
                  <p className="text-xs text-ios-secondary mt-0.5">{reminderShortText(r)}</p>
                </div>
                <ReminderBadge status={r.status} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* آخرین سرویس‌ها */}
      <section>
        <h3 className="text-base font-bold text-ios-black mb-3">سرویس‌های ثبت‌شده</h3>
        {services.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="هنوز سرویسی ثبت نشده"
            description="اولین سرویس این خودرو را ثبت کن."
            actionLabel="ثبت سرویس"
            onAction={() => navigate("service-new", { car_id: car.id })}
          />
        ) : (
          <div className="ios-list">
            {services.map((s) => {
              const st = serviceTypes.find((t) => t.id === s.service_type_id);
              return (
                <button
                  key={s.id}
                  onClick={() => navigate("service-edit", { id: s.id })}
                  className="ios-list-item w-full text-right"
                >
                  <div className="w-10 h-10 rounded-lg bg-accent/50 flex items-center justify-center shrink-0">
                    <Wrench size={18} className="text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-ios-black truncate">
                      {st?.name || "سرویس"}
                    </p>
                    <p className="text-xs text-ios-secondary truncate">
                      {jalaliLongString(s.service_date)} • {formatKm(s.km_at_service)}
                    </p>
                  </div>
                  <div className="text-left shrink-0">
                    <p className="text-xs text-ios-tertiary">{s.mechanic || "—"}</p>
                    <p className="text-xs font-medium text-ios-black mt-0.5">
                      {formatCurrency(s.cost)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
