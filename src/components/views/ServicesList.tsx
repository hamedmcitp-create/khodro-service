// ==========================================================================
// ویو فهرست تاریخچه سرویس‌ها — قابل جستجو و فیلتر
// ==========================================================================

"use client";

import { useEffect, useState, useMemo } from "react";
import { useAppStore } from "@/lib/store";
import { listCars, listServices, listServiceTypes, getSettings } from "@/lib/db";
import { Car, Service, ServiceType } from "@/lib/types";
import { formatKm, formatCurrency, formatCurrencyShort } from "@/lib/format";
import { jalaliLongString, gregorianToJalaliString, toEnglishDigits } from "@/lib/jalali";
import { DateInput } from "@/components/DateInput";
import { EmptyState } from "@/components/EmptyState";
import { Wrench, Search, Plus, Filter, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";

export function ServicesList() {
  const navigate = useAppStore((s) => s.navigate);
  const [cars, setCars] = useState<Car[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);

  // فیلترها
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCarId, setFilterCarId] = useState<string>("");
  const [filterTypeId, setFilterTypeId] = useState<string>("");
  const [filterFrom, setFilterFrom] = useState<string | null>(null);
  const [filterTo, setFilterTo] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    (async () => {
      const settings = await getSettings();
      const allCars = await listCars(settings.group_id);
      setCars(allCars);
      const allTypes = await listServiceTypes(settings.group_id);
      setServiceTypes(allTypes);
      const allServices = await listServices({});
      setServices(allServices);
    })();
  }, []);

  // فیلتر کردن در حافظه
  const filteredServices = useMemo(() => {
    let result = [...services];

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter((s) => {
        const car = cars.find((c) => c.id === s.car_id);
        const st = serviceTypes.find((t) => t.id === s.service_type_id);
        const text = `${car?.name || ""} ${st?.name || ""} ${s.mechanic || ""} ${s.notes || ""}`.toLowerCase();
        return text.includes(q);
      });
    }

    if (filterCarId) result = result.filter((s) => s.car_id === filterCarId);
    if (filterTypeId) result = result.filter((s) => s.service_type_id === filterTypeId);
    if (filterFrom) result = result.filter((s) => s.service_date >= filterFrom);
    if (filterTo) result = result.filter((s) => s.service_date <= filterTo);

    return result;
  }, [services, searchQuery, filterCarId, filterTypeId, filterFrom, filterTo, cars, serviceTypes]);

  const totalCost = filteredServices.reduce((sum, s) => sum + s.cost, 0);
  const hasActiveFilters = filterCarId || filterTypeId || filterFrom || filterTo;

  const clearFilters = () => {
    setFilterCarId("");
    setFilterTypeId("");
    setFilterFrom(null);
    setFilterTo(null);
  };

  if (services.length === 0 && !searchQuery) {
    return (
      <div className="px-4 py-6 max-w-3xl mx-auto">
        <EmptyState
          icon={Wrench}
          title="هنوز سرویسی ثبت نشده"
          description="اولین سرویس خودروی خود را ثبت کن تا تاریخچه ساخته شود."
          actionLabel="ثبت سرویس"
          onAction={() => navigate("service-new")}
        />
      </div>
    );
  }

  return (
    <div className="px-4 py-6 max-w-3xl mx-auto space-y-4">
      {/* جستجو */}
      <div className="relative">
        <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-ios-tertiary" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="جستجو در سرویس‌ها..."
          className="w-full pr-10 pl-4 py-2.5 text-base rounded-lg border border-input bg-white focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {/* دکمه فیلتر */}
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-1.5 text-sm text-ios-secondary px-3 py-1.5 rounded-lg bg-white border border-border"
        >
          <Filter size={14} />
          فیلترها
          {hasActiveFilters && (
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
          )}
        </button>
        <button
          onClick={() => navigate("service-new")}
          className="text-primary text-sm flex items-center gap-1 font-medium"
        >
          <Plus size={18} />
          ثبت سرویس
        </button>
      </div>

      {/* پنل فیلتر */}
      {showFilters && (
        <div className="ios-card p-4 space-y-4">
          <div>
            <label className="text-xs text-ios-secondary block mb-1.5">خودرو</label>
            <select
              value={filterCarId}
              onChange={(e) => setFilterCarId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-input bg-white text-sm"
            >
              <option value="">همه خودروها</option>
              {cars.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-ios-secondary block mb-1.5">نوع سرویس</label>
            <select
              value={filterTypeId}
              onChange={(e) => setFilterTypeId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-input bg-white text-sm"
            >
              <option value="">همه انواع</option>
              {serviceTypes.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <DateInput
              value={filterFrom}
              onChange={setFilterFrom}
              label="از تاریخ"
              placeholder="۱۴۰۵/۰۱/۰۱"
            />
            <DateInput
              value={filterTo}
              onChange={setFilterTo}
              label="تا تاریخ"
              placeholder="۱۴۰۵/۱۲/۲۹"
            />
          </div>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="text-destructive text-sm flex items-center gap-1"
            >
              <X size={14} />
              پاک کردن فیلترها
            </button>
          )}
        </div>
      )}

      {/* مجموع هزینه */}
      <div className="ios-card p-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-ios-secondary">تعداد سرویس</p>
          <p className="text-base font-bold text-ios-black">
            {toEnglishDigits(String(filteredServices.length)).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[parseInt(d, 10)])}
          </p>
        </div>
        <div className="text-left">
          <p className="text-xs text-ios-secondary">مجموع هزینه</p>
          <p className="text-base font-bold text-primary">{formatCurrencyShort(totalCost)}</p>
        </div>
      </div>

      {/* لیست سرویس‌ها */}
      {filteredServices.length === 0 ? (
        <div className="ios-card p-6 text-center">
          <p className="text-sm text-ios-secondary">هیچ سرویسی با این فیلتر یافت نشد.</p>
        </div>
      ) : (
        <div className="ios-list">
          {filteredServices.map((s) => {
            const car = cars.find((c) => c.id === s.car_id);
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
                    {car?.name} • {jalaliLongString(s.service_date)} • {formatKm(s.km_at_service)}
                  </p>
                  {s.mechanic && (
                    <p className="text-xs text-ios-tertiary truncate">تعمیرکار: {s.mechanic}</p>
                  )}
                </div>
                <div className="text-left shrink-0">
                  <p className="text-sm font-bold text-ios-black">{formatCurrency(s.cost)}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
