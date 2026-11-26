// ==========================================================================
// لایه ذخیره محلی با IndexedDB (از طریق Dexie.js)
// IndexedDB = دیتابیس داخل مرورگر که داده‌ها را روی دستگاه ذخیره می‌کند.
// Dexie.js = کتابخانه‌ای که کار با IndexedDB را ساده می‌کند.
//
// همه جداول اینجا هم‌ساخت با Supabase هستند تا همگام‌سازی ساده باشد.
// ==========================================================================

import Dexie, { Table } from "dexie";
import { Car, Service, ServiceType, Settings, SyncQueueItem } from "./types";

// کلاس دیتابیس که جداول را تعریف می‌کند
export class KhodroDB extends Dexie {
  cars!: Table<Car, string>;
  services!: Table<Service, string>;
  service_types!: Table<ServiceType, string>;
  settings!: Table<Settings, string>;
  sync_queue!: Table<SyncQueueItem, number>;

  constructor() {
    super("khodro_service_db");
    // نسخه ۱ — ساختار اولیه
    this.version(1).stores({
      // کلید اصلی و اینdexهای جستجو را مشخص می‌کنیم
      // علامت & یعنی کلید یکتاست، علامت ساده یعنی اینdex معمولی
      cars:          "&id, group_id, is_deleted",
      services:      "&id, group_id, car_id, service_type_id, service_date, is_deleted",
      service_types: "&id, group_id, is_deleted, is_default",
      settings:      "&id",
      sync_queue:    "++id, table_name, record_id, synced_at",
    });
  }
}

// یک نمونه واحد از دیتابیس برای کل اپ
// (singleton pattern — همه‌جا از همین یک نمونه استفاده کنیم)
let dbInstance: KhodroDB | null = null;

export function getDB(): KhodroDB {
  if (!dbInstance) {
    dbInstance = new KhodroDB();
  }
  return dbInstance;
}

// --------------------------------------------------------------------------
// تنظیمات — همیشه یک رکورد با id="local" داریم
// --------------------------------------------------------------------------
export async function getSettings(): Promise<Settings> {
  const db = getDB();
  let s = await db.settings.get("local");
  if (!s) {
    // ساخت تنظیمات اولیه اگر وجود نداشت
    s = {
      id: "local",
      group_id: null,
      paired_at: null,
      currency: "تومان",
      default_car_id: null,
      reminder_advance_days: 7,
      reminder_advance_km: 500,
      theme: "light",
    };
    await db.settings.put(s);
  }
  return s;
}

export async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  const db = getDB();
  const current = await getSettings();
  const updated = { ...current, ...patch };
  await db.settings.put(updated);
  return updated;
}

// --------------------------------------------------------------------------
// عملیات CRUD برای خودرو (Create, Read, Update, Delete)
// حذف نرم است: فقط is_deleted=true می‌شود تا همگام‌سازی درست بماند.
// --------------------------------------------------------------------------
export async function listCars(group_id: string | null): Promise<Car[]> {
  const db = getDB();
  // اگر group_id داریم، فقط خودروهای همان گروه را برمی‌گردانیم؛
  // وگرنه همه خودروهای محلی (بدون group) را نشان می‌دهیم.
  const all = await db.cars.toArray();
  return all
    .filter((c) => !c.is_deleted)
    .filter((c) => (group_id ? c.group_id === group_id : true))
    .sort((a, b) => a.name.localeCompare(b.name, "fa"));
}

export async function getCar(id: string): Promise<Car | undefined> {
  const db = getDB();
  return db.cars.get(id);
}

export async function saveCar(car: Car): Promise<void> {
  const db = getDB();
  await db.cars.put(car);
  // به صف همگام‌سازی اضافه می‌کنیم
  await enqueueSync("cars", car.id, "insert", car);
}

export async function deleteCar(id: string): Promise<void> {
  const db = getDB();
  const car = await db.cars.get(id);
  if (!car) return;
  // حذف نرم خودرو و همه سرویس‌های آن
  const now = new Date().toISOString();
  await db.cars.update(id, { is_deleted: true, updated_at: now });
  const services = await db.services.where("car_id").equals(id).toArray();
  for (const s of services) {
    if (!s.is_deleted) {
      await db.services.update(s.id, { is_deleted: true, updated_at: now });
      await enqueueSync("services", s.id, "delete", { id: s.id });
    }
  }
  await enqueueSync("cars", id, "delete", { id });
}

// --------------------------------------------------------------------------
// عملیات CRUD برای سرویس‌ها
// --------------------------------------------------------------------------
export async function listServices(filters: {
  car_id?: string;
  service_type_id?: string;
  from?: string;
  to?: string;
}): Promise<Service[]> {
  const db = getDB();
  let q = db.services.where("is_deleted").equals("0");
  // Dexie نمی‌داند boolean را، پس به جای فیلتر در کوئری، در حافظه فیلتر می‌کنیم
  const all = await db.services.toArray();
  let result = all.filter((s) => !s.is_deleted);
  if (filters.car_id) result = result.filter((s) => s.car_id === filters.car_id);
  if (filters.service_type_id) result = result.filter((s) => s.service_type_id === filters.service_type_id);
  if (filters.from) result = result.filter((s) => s.service_date >= filters.from!);
  if (filters.to) result = result.filter((s) => s.service_date <= filters.to!);
  // مرتب‌سازی از جدید به قدیم
  result.sort((a, b) => b.service_date.localeCompare(a.service_date));
  // جلوگیری از هشدار متغیر استفاده‌نشده
  void q;
  return result;
}

export async function getService(id: string): Promise<Service | undefined> {
  const db = getDB();
  return db.services.get(id);
}

export async function saveService(service: Service): Promise<void> {
  const db = getDB();
  await db.services.put(service);
  // اگر کیلومتر این سرویس از کیلومتر فعلی خودرو بیشتر است، خودرو را به‌روز کن
  const car = await db.cars.get(service.car_id);
  if (car && service.km_at_service > car.current_km) {
    await db.cars.update(car.id, { current_km: service.km_at_service, updated_at: new Date().toISOString() });
    await enqueueSync("cars", car.id, "update", { ...car, current_km: service.km_at_service });
  }
  await enqueueSync("services", service.id, "insert", service);
}

export async function deleteService(id: string): Promise<void> {
  const db = getDB();
  const s = await db.services.get(id);
  if (!s) return;
  await db.services.update(id, { is_deleted: true, updated_at: new Date().toISOString() });
  await enqueueSync("services", id, "delete", { id });
}

// --------------------------------------------------------------------------
// عملیات CRUD برای انواع سرویس
// --------------------------------------------------------------------------
export async function listServiceTypes(group_id: string | null): Promise<ServiceType[]> {
  const db = getDB();
  const all = await db.service_types.toArray();
  return all
    .filter((t) => !t.is_deleted)
    .filter((t) => (group_id ? t.group_id === group_id : true))
    .sort((a, b) => a.name.localeCompare(b.name, "fa"));
}

export async function getServiceType(id: string): Promise<ServiceType | undefined> {
  const db = getDB();
  return db.service_types.get(id);
}

export async function saveServiceType(st: ServiceType): Promise<void> {
  const db = getDB();
  await db.service_types.put(st);
  await enqueueSync("service_types", st.id, "insert", st);
}

export async function deleteServiceType(id: string): Promise<void> {
  const db = getDB();
  await db.service_types.update(id, { is_deleted: true, updated_at: new Date().toISOString() });
  await enqueueSync("service_types", id, "delete", { id });
}

// --------------------------------------------------------------------------
// صف همگام‌سازی
// --------------------------------------------------------------------------
async function enqueueSync(
  table_name: SyncQueueItem["table_name"],
  record_id: string,
  operation: SyncQueueItem["operation"],
  payload: unknown,
): Promise<void> {
  const db = getDB();
  await db.sync_queue.add({
    table_name,
    record_id,
    operation,
    payload,
    created_at: new Date().toISOString(),
    synced_at: null,
    retry_count: 0,
  });
}

export async function getPendingSyncCount(): Promise<number> {
  const db = getDB();
  return db.sync_queue.where("synced_at").equals("null").count();
}

// پاکسازی صف پس از همگام‌سازی موفق
export async function clearSyncedItems(): Promise<void> {
  const db = getDB();
  await db.sync_queue.where("synced_at").notEqual("null").delete();
}

// گرفتن همه موارد در صف
export async function getSyncQueue(): Promise<SyncQueueItem[]> {
  const db = getDB();
  const all = await db.sync_queue.toArray();
  // فقط موارد همگام‌نشده را برمی‌گردانیم
  return all.filter((item) => item.synced_at === null).sort((a, b) => (a.id || 0) - (b.id || 0));
}

// علامت‌گذاری یک مورد به‌عنوان همگام‌شده
export async function markSynced(id: number): Promise<void> {
  const db = getDB();
  await db.sync_queue.update(id, { synced_at: new Date().toISOString() });
}

// افزایش شمارنده تلاش ناموفق
export async function incrementRetry(id: number): Promise<void> {
  const db = getDB();
  const item = await db.sync_queue.get(id);
  if (item) {
    await db.sync_queue.update(id, { retry_count: item.retry_count + 1 });
  }
}

// --------------------------------------------------------------------------
// مقداردهی اولیه: نصب کاتالوگ پیش‌فرض اگر هنوز هیچ نوع سرویسی نیست
// --------------------------------------------------------------------------
export async function ensureDefaultServiceTypes(group_id: string): Promise<void> {
  const db = getDB();
  const existing = await db.service_types.where("group_id").equals(group_id).count();
  if (existing === 0) {
    const { buildDefaultServiceTypes } = await import("./defaults");
    const defaults = buildDefaultServiceTypes(group_id);
    await db.service_types.bulkPut(defaults);
  }
}

// پاکسازی کامل دیتابیس (برای بازنشانی)
export async function wipeAll(): Promise<void> {
  const db = getDB();
  await db.cars.clear();
  await db.services.clear();
  await db.service_types.clear();
  await db.settings.clear();
  await db.sync_queue.clear();
}

// خروجی کامل داده‌ها به JSON (برای پشتیبان)
export async function exportAllData(): Promise<string> {
  const db = getDB();
  const data = {
    exported_at: new Date().toISOString(),
    cars: await db.cars.toArray(),
    services: await db.services.toArray(),
    service_types: await db.service_types.toArray(),
    settings: await db.settings.toArray(),
  };
  return JSON.stringify(data, null, 2);
}

// ورودی از فایل پشتیبان JSON
export async function importAllData(json: string): Promise<void> {
  const db = getDB();
  const data = JSON.parse(json);
  if (data.cars) await db.cars.bulkPut(data.cars);
  if (data.services) await db.services.bulkPut(data.services);
  if (data.service_types) await db.service_types.bulkPut(data.service_types);
  if (data.settings) await db.settings.bulkPut(data.settings);
}
