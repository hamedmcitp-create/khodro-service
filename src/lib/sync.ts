// ==========================================================================
// لایه همگام‌سازی با Supabase
//
// Supabase = سرویس دیتابیس آنلاین PostgreSQL که داده‌ها را در سرور نگه
// می‌دارد. این لایه کار می‌کند:
//   1. وقتی آنلاین شد، صف همگام‌سازی را پردازش می‌کند (تغییرات محلی به سرور)
//   2. تغییرات سرور را به IndexedDB می‌کشد
//   3. تعارض‌ها را با «آخرین تغییر برنده» حل می‌کند
//
// اگر متغیرهای محلی NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_ANON_KEY
// تنظیم نشده باشند، این لایه بی‌اثر می‌شود و اپ فقط آفلاین کار می‌کند.
// ==========================================================================

import { createClient, SupabaseClient } from "@supabase/supabase-js";
import {
  clearSyncedItems,
  getDB,
  getSettings,
  getSyncQueue,
  incrementRetry,
  markSynced,
} from "./db";

// ساخت کلاینت Supabase — فقط اگر متغیرهای محلی تنظیم شده باشند
let client: SupabaseClient | null = null;

function getClient(): SupabaseClient | null {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  client = createClient(url, anonKey);
  return client;
}

// آیا همگام‌سازی فعال است؟
export function isSyncEnabled(): boolean {
  return getClient() !== null;
}

// پردازش صف همگام‌سازی — ارسال تغییرات محلی به سرور
export async function pushLocalChanges(): Promise<{ pushed: number; failed: number }> {
  const supabase = getClient();
  if (!supabase) return { pushed: 0, failed: 0 };

  const settings = await getSettings();
  if (!settings.group_id) return { pushed: 0, failed: 0 };

  const queue = await getSyncQueue();
  let pushed = 0;
  let failed = 0;

  for (const item of queue) {
    if (item.id === undefined) continue;
    try {
      const tableName = item.table_name;
      const record = item.payload as Record<string, unknown>;
      // حذف کلیدهای محلی که در Supabase معنی ندارند (مثل id باید بماند)
      const payload = { ...record, group_id: settings.group_id };

      if (item.operation === "delete") {
        const { error } = await supabase
          .from(tableName)
          .delete()
          .eq("id", item.record_id)
          .eq("group_id", settings.group_id);
        if (error) throw error;
      } else if (item.operation === "insert" || item.operation === "update") {
        // upsert = درج یا به‌روزرسانی (اگر رکورد وجود داشت، به‌روز می‌شود)
        const { error } = await supabase
          .from(tableName)
          .upsert(payload)
          .eq("group_id", settings.group_id);
        if (error) throw error;
      }
      await markSynced(item.id);
      pushed++;
    } catch (err) {
      console.error("Sync push failed for item", item.id, err);
      await incrementRetry(item.id);
      failed++;
      // اگر ۵ بار ناموفق بود، آن را رها کن (با علامت synced_at = now)
      if ((await getSyncQueue().then((q) => q.find((x) => x.id === item.id)?.retry_count || 0)) >= 5) {
        await markSynced(item.id);
      }
    }
  }

  // پاکسازی موارد همگام‌شده
  await clearSyncedItems();
  return { pushed, failed };
}

// کشیدن تغییرات سرور به IndexedDB
export async function pullRemoteChanges(): Promise<{ pulled: number }> {
  const supabase = getClient();
  if (!supabase) return { pulled: 0 };

  const settings = await getSettings();
  if (!settings.group_id) return { pulled: 0 };

  const db = getDB();
  let pulled = 0;

  // برای هر جدول، رکوردهای group_id را از سرور می‌کشیم
  for (const table of ["cars", "services", "service_types"] as const) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .eq("group_id", settings.group_id);
    if (error) {
      console.error(`Pull failed for ${table}`, error);
      continue;
    }
    if (data && data.length > 0) {
      // در IndexedDB ذخیره می‌کنیم (put = درج یا به‌روزرسانی)
      // رکوردهایی که در سرور هستند اما نه در محلی، اضافه می‌شوند
      // رکوردهایی که در سرور به‌روز شده‌اند، به‌روز می‌شوند
      // (حذف نرم با is_deleted=true هم منتقل می‌شود)
      // توجه: رکوردهایی که فقط محلی هستند و هنوز push نشده‌اند، دست‌نخورده می‌مانند
      if (table === "cars") {
        await db.cars.bulkPut(data as never[]);
      } else if (table === "services") {
        await db.services.bulkPut(data as never[]);
      } else if (table === "service_types") {
        await db.service_types.bulkPut(data as never[]);
      }
      pulled += data.length;
    }
  }

  return { pulled };
}

// همگام‌سازی کامل — push و سپس pull
export async function syncAll(): Promise<{ pushed: number; failed: number; pulled: number }> {
  const pushResult = await pushLocalChanges();
  const pullResult = await pullRemoteChanges();
  return {
    pushed: pushResult.pushed,
    failed: pushResult.failed,
    pulled: pullResult.pulled,
  };
}

// شروع همگام‌سازی خودکار هر ۶۰ ثانیه (وقتی آنلاین است)
let syncInterval: ReturnType<typeof setInterval> | null = null;

export function startAutoSync(): void {
  if (syncInterval) return;
  if (!isSyncEnabled()) return;
  // هر ۶۰ ثانیه همگام می‌کند
  syncInterval = setInterval(async () => {
    if (navigator.onLine) {
      try {
        await syncAll();
      } catch (err) {
        console.error("Auto-sync failed", err);
      }
    }
  }, 60_000);

  // همچنین وقتی اینترنت وصل شد، بلافاصله همگام کن
  if (typeof window !== "undefined") {
    window.addEventListener("online", () => {
      void syncAll();
    });
  }
}

export function stopAutoSync(): void {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
  }
}
