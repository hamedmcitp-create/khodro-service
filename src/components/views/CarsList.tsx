// ==========================================================================
// ویو فهرست خودروها
// ==========================================================================

"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { listCars, listServices, getSettings } from "@/lib/db";
import { Car, Service } from "@/lib/types";
import { formatKm, formatNumber } from "@/lib/format";
import { toPersianDigits } from "@/lib/jalali";
import { EmptyState } from "@/components/EmptyState";
import { Car as CarIcon, Plus, ChevronLeft, Wrench } from "lucide-react";

export function CarsList() {
  const navigate = useAppStore((s) => s.navigate);
  const [cars, setCars] = useState<Car[]>([]);
  const [services, setServices] = useState<Service[]>([]);

  useEffect(() => {
    (async () => {
      const settings = await getSettings();
      const allCars = await listCars(settings.group_id);
      setCars(allCars);
      const allServices = await listServices({});
      setServices(allServices);
    })();
  }, []);

  if (cars.length === 0) {
    return (
      <div className="px-4 py-6 max-w-3xl mx-auto">
        <EmptyState
          icon={CarIcon}
          title="هیچ خودروای ثبت نشده"
          description="برای شروع، اولین خودروی خود را اضافه کن."
          actionLabel="افزودن خودرو"
          onAction={() => navigate("car-new")}
        />
      </div>
    );
  }

  return (
    <div className="px-4 py-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-ios-black">همه خودروها</h2>
        <button
          onClick={() => navigate("car-new")}
          className="text-primary text-sm flex items-center gap-1 font-medium"
        >
          <Plus size={18} />
          افزودن
        </button>
      </div>

      <div className="space-y-3">
        {cars.map((car) => {
          const carServices = services.filter((s) => s.car_id === car.id);
          return (
            <button
              key={car.id}
              onClick={() => navigate("car-detail", { id: car.id })}
              className="ios-card p-4 w-full text-right block"
            >
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center shrink-0">
                  <CarIcon size={24} className="text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-ios-black truncate">{car.name}</h3>
                    <ChevronLeft size={16} className="text-ios-tertiary shrink-0" />
                  </div>
                  <p className="text-xs text-ios-secondary mt-0.5">
                    {car.model} • مدل {toPersianDigits(String(car.year))}
                  </p>
                  <p className="text-xs text-ios-tertiary mt-0.5">{car.plate}</p>
                  <div className="flex items-center gap-3 mt-2 pt-2 border-t border-border">
                    <span className="text-xs text-ios-secondary flex items-center gap-1">
                      <Wrench size={12} />
                      {formatNumber(carServices.length)} سرویس
                    </span>
                    <span className="text-xs text-ios-secondary">•</span>
                    <span className="text-xs font-medium text-ios-black">
                      {formatKm(car.current_km)}
                    </span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
