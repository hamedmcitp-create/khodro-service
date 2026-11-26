// ==========================================================================
// ویو مدیریت انواع سرویس — دیدن، افزودن، ویرایش، حذف
// ==========================================================================

"use client";

import { useEffect, useState, useCallback } from "react";
import { useAppStore } from "@/lib/store";
import { listServiceTypes, saveServiceType, deleteServiceType, getSettings } from "@/lib/db";
import { ServiceType } from "@/lib/types";
import { v4 as uuidv4 } from "uuid";
import { FormHeader } from "@/components/FormHeader";
import { EmptyState } from "@/components/EmptyState";
import { Tag, Plus, Pencil, Trash2, Check } from "lucide-react";
import { toEnglishDigits, toPersianDigits } from "@/lib/jalali";
import { toast } from "@/hooks/use-toast";

export function ServiceTypes() {
  const navigate = useAppStore((s) => s.navigate);
  const goBack = useAppStore((s) => s.goBack);
  const [types, setTypes] = useState<ServiceType[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    const settings = await getSettings();
    const all = await listServiceTypes(settings.group_id);
    setTypes(all);
  }, []);

  useEffect(() => {
    // بارگذاری اولیه از IndexedDB — فراخوانی async معتبر، فقط یک‌بار در mount.
    // setState داخل async function به‌صورت غیرهمگام انجام می‌شود (نه مستقیماً در بدنه effect)
    // اما ESLint این الگو را در حالت strict شناسایی می‌کند و نیاز به استثنا دارد.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  return (
    <div className="px-4 py-6 max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-ios-secondary">
          هر نوع سرویس قانون یادآوری خود را دارد. می‌توانی موارد پیش‌فرض را ویرایش یا نوع جدیدی اضافه کنی.
        </p>
        <button
          onClick={() => setShowForm(true)}
          className="text-primary text-sm flex items-center gap-1 font-medium shrink-0"
        >
          <Plus size={18} />
          افزودن
        </button>
      </div>

      {/* فرم افزودن/ویرایش */}
      {showForm && (
        <ServiceTypeForm
          editingId={editingId}
          onDone={() => {
            setShowForm(false);
            setEditingId(null);
            void load();
          }}
          onCancel={() => {
            setShowForm(false);
            setEditingId(null);
          }}
        />
      )}

      {/* لیست */}
      {types.length === 0 ? (
        <EmptyState
          icon={Tag}
          title="هیچ نوع سرویسی تعریف نشده"
          description="یک نوع سرویس جدید اضافه کن یا صبر کن تا کاتالوگ پیش‌فرض نصب شود."
          actionLabel="افزودن نوع سرویس"
          onAction={() => setShowForm(true)}
        />
      ) : (
        <div className="ios-list">
          {types.map((t) => (
            <div key={t.id} className="ios-list-item">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-ios-black truncate">{t.name}</p>
                <p className="text-xs text-ios-secondary mt-0.5">
                  {t.interval_km > 0 && `${toPersianDigits(t.interval_km.toLocaleString("en-US"))} کیلومتر`}
                  {t.interval_km > 0 && t.interval_months > 0 && " یا "}
                  {t.interval_months > 0 && `${toPersianDigits(t.interval_months)} ماه`}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    setEditingId(t.id);
                    setShowForm(true);
                  }}
                  className="w-8 h-8 flex items-center justify-center text-ios-secondary"
                  aria-label="ویرایش"
                >
                  <Pencil size={16} />
                </button>
                <button
                  onClick={async () => {
                    if (!confirm(`نوع سرویس «${t.name}» حذف شود؟`)) return;
                    await deleteServiceType(t.id);
                    toast({ title: "حذف شد" });
                    void load();
                  }}
                  className="w-8 h-8 flex items-center justify-center text-destructive"
                  aria-label="حذف"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------------------
// زیرکامپوننت فرم نوع سرویس
// -------------------------------------------------------------------------
interface FormProps {
  editingId: string | null;
  onDone: () => void;
  onCancel: () => void;
}

function ServiceTypeForm({ editingId, onDone, onCancel }: FormProps) {
  const [form, setForm] = useState({
    name: "",
    icon: "Wrench",
    interval_km: "5000",
    interval_months: "6",
    alert_threshold_km: "500",
    alert_threshold_days: "7",
  });

  useEffect(() => {
    if (editingId) {
      (async () => {
        const { getServiceType } = await import("@/lib/db");
        const t = await getServiceType(editingId);
        if (t) {
          setForm({
            name: t.name,
            icon: t.icon,
            interval_km: String(t.interval_km),
            interval_months: String(t.interval_months),
            alert_threshold_km: String(t.alert_threshold_km),
            alert_threshold_days: String(t.alert_threshold_days),
          });
        }
      })();
    }
  }, [editingId]);

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast({ title: "نام را وارد کن", variant: "destructive" });
      return;
    }
    const settings = await getSettings();
    const now = new Date().toISOString();
    const st: ServiceType = {
      id: editingId || uuidv4(),
      group_id: settings.group_id || "local",
      name: form.name.trim(),
      icon: form.icon,
      interval_km: parseInt(toEnglishDigits(form.interval_km), 10) || 0,
      interval_months: parseInt(toEnglishDigits(form.interval_months), 10) || 0,
      alert_threshold_km: parseInt(toEnglishDigits(form.alert_threshold_km), 10) || 0,
      alert_threshold_days: parseInt(toEnglishDigits(form.alert_threshold_days), 10) || 0,
      is_default: false,
      is_deleted: false,
      created_at: now,
      updated_at: now,
    };
    await saveServiceType(st);
    toast({ title: editingId ? "به‌روز شد" : "افزوده شد" });
    onDone();
  };

  return (
    <div className="ios-card p-4 space-y-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-bold text-ios-black">
          {editingId ? "ویرایش نوع سرویس" : "افزودن نوع سرویس"}
        </h3>
        <button onClick={onCancel} className="text-ios-tertiary text-xs">لغو</button>
      </div>

      <div>
        <label className="text-xs text-ios-secondary block mb-1.5">نام</label>
        <input
          type="text"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="مثلاً: تعویض روغن موتور"
          className="w-full px-3 py-2 text-sm rounded-lg border border-input bg-white focus:outline-none focus:ring-2 focus:ring-ring"
          autoFocus
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-ios-secondary block mb-1.5">فاصله کیلومتری</label>
          <input
            type="text"
            inputMode="numeric"
            value={form.interval_km}
            onChange={(e) => setForm((f) => ({ ...f, interval_km: toEnglishDigits(e.target.value) }))}
            className="w-full px-3 py-2 text-sm rounded-lg border border-input bg-white focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <p className="text-[10px] text-ios-tertiary mt-1">۰ = فقط زمانی</p>
        </div>
        <div>
          <label className="text-xs text-ios-secondary block mb-1.5">فاصله ماه</label>
          <input
            type="text"
            inputMode="numeric"
            value={form.interval_months}
            onChange={(e) => setForm((f) => ({ ...f, interval_months: toEnglishDigits(e.target.value) }))}
            className="w-full px-3 py-2 text-sm rounded-lg border border-input bg-white focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <p className="text-[10px] text-ios-tertiary mt-1">۰ = فقط کیلومتری</p>
        </div>
        <div>
          <label className="text-xs text-ios-secondary block mb-1.5">هشدار کیلومتر قبل</label>
          <input
            type="text"
            inputMode="numeric"
            value={form.alert_threshold_km}
            onChange={(e) => setForm((f) => ({ ...f, alert_threshold_km: toEnglishDigits(e.target.value) }))}
            className="w-full px-3 py-2 text-sm rounded-lg border border-input bg-white focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-xs text-ios-secondary block mb-1.5">هشدار روز قبل</label>
          <input
            type="text"
            inputMode="numeric"
            value={form.alert_threshold_days}
            onChange={(e) => setForm((f) => ({ ...f, alert_threshold_days: toEnglishDigits(e.target.value) }))}
            className="w-full px-3 py-2 text-sm rounded-lg border border-input bg-white focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>

      <button onClick={handleSave} className="ios-button w-full flex items-center justify-center gap-2">
        <Check size={16} />
        ذخیره
      </button>
    </div>
  );
}
