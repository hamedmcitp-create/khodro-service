// ==========================================================================
// تولید فایل .ics برای اعلان از طریق تقویم iOS
//
// .ics یک فایل متنی با استاندارد iCalendar است که تقویم‌ها (Apple، Google،
// Outlook) می‌توانند آن را وارد کنند. وقتی کاربر روی لینک دانلود کلیک کند،
// Safari آیفون آن را در تقویم iOS باز می‌کند و کاربر می‌تواند اعلان فعال کند.
// ==========================================================================

import { Reminder } from "./types";

// تبدیل تاریخ ISO به فرمت iCalendar: YYYYMMDDTHHMMSSZ (UTC)
function toICSDate(iso: string, allDay = false): string {
  const d = new Date(iso);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  if (allDay) return `${yyyy}${mm}${dd}`;
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mi = String(d.getUTCMinutes()).padStart(2, "0");
  const ss = String(d.getUTCSeconds()).padStart(2, "0");
  return `${yyyy}${mm}${dd}T${hh}${mi}${ss}Z`;
}

// خروجی از متن با کاراکترهای خاص فرار می‌دهد (escape)
function escapeICS(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

// ساخت محتوای یک رویداد VEVENT
function buildEvent(opts: {
  uid: string;
  summary: string;
  description: string;
  startISO: string;
  endISO: string;
  alarmMinutesBefore: number;
}): string {
  const dtstamp = toICSDate(new Date().toISOString());
  const dtstart = toICSDate(opts.startISO);
  const dtend = toICSDate(opts.endISO);
  return [
    "BEGIN:VEVENT",
    `UID:${opts.uid}@khodro-service.app`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART:${dtstart}`,
    `DTEND:${dtend}`,
    `SUMMARY:${escapeICS(opts.summary)}`,
    `DESCRIPTION:${escapeICS(opts.description)}`,
    "BEGIN:VALARM",
    `TRIGGER:-PT${opts.alarmMinutesBefore}M`,
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeICS("یادآوری سرویس خودرو")}`,
    "END:VALARM",
    "END:VEVENT",
  ].join("\r\n");
}

// ساخت فایل .ics برای یک یادآوری
// اگر یادآوری تاریخ مشخص next_date داشته باشد، آن تاریخ را در نظر می‌گیریم.
// وگرنه از days_to_next_km تخمینی استفاده می‌کنیم (به‌صورت امروز + N روز).
export function generateReminderICS(
  reminder: Reminder,
  opts: { alarmMinutesBefore?: number } = {},
): string {
  const alarm = opts.alarmMinutesBefore ?? 60 * 24; // پیش‌فرض ۱ روز قبل
  let startISO: string;
  if (reminder.next_date) {
    // اگر next_date در گذشته است (یعنی عقب‌افتاده)، از فردای امروز استفاده می‌کنیم
    const next = new Date(reminder.next_date);
    const today = new Date();
    if (next.getTime() < today.getTime()) {
      startISO = new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString();
    } else {
      startISO = reminder.next_date;
    }
  } else {
    // فقط کیلومتری — از امروز + ۷ روز به‌عنوان تخمین
    startISO = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  }
  // پایان رویداد = شروع + ۱ ساعت
  const endISO = new Date(new Date(startISO).getTime() + 60 * 60 * 1000).toISOString();

  const summary = `سرویس ${reminder.service_type_name} — ${reminder.car_name}`;
  const description = [
    `خودرو: ${reminder.car_name}`,
    `نوع سرویس: ${reminder.service_type_name}`,
    reminder.last_service_date ? `آخرین سرویس: ${reminder.last_service_date.slice(0, 10)}` : "",
    reminder.last_service_km !== null ? `کیلومتر آخرین سرویس: ${reminder.last_service_km.toLocaleString("en-US")}` : "",
    reminder.next_km !== null ? `کیلومتر سرویس بعدی: ${reminder.next_km.toLocaleString("en-US")}` : "",
    "این یادآوری از اپ «سرویس و نگهداری خودرو» تولید شده است.",
  ].filter(Boolean).join("\n");

  const event = buildEvent({
    uid: `${reminder.car_id}-${reminder.service_type_id}`,
    summary,
    description,
    startISO,
    endISO,
    alarmMinutesBefore: alarm,
  });

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Khodro Service//PWA//FA",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    event,
    "END:VCALENDAR",
  ].join("\r\n");
}

// ساخت فایل .ics برای همه یادآوری‌های فعال (نزدیک یا عقب‌افتاده)
export function generateAllRemindersICS(
  reminders: Reminder[],
  opts: { alarmMinutesBefore?: number } = {},
): string {
  const alarm = opts.alarmMinutesBefore ?? 60 * 24;
  const events = reminders
    .filter((r) => r.status === "near" || r.status === "overdue")
    .map((r) => {
      let startISO: string;
      if (r.next_date) {
        const next = new Date(r.next_date);
        const today = new Date();
        startISO = next.getTime() < today.getTime()
          ? new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString()
          : r.next_date;
      } else {
        startISO = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      }
      const endISO = new Date(new Date(startISO).getTime() + 60 * 60 * 1000).toISOString();
      const summary = `سرویس ${r.service_type_name} — ${r.car_name}`;
      const description = `یادآوری از اپ «سرویس و نگهداری خودرو».`;
      return buildEvent({
        uid: `${r.car_id}-${r.service_type_id}`,
        summary,
        description,
        startISO,
        endISO,
        alarmMinutesBefore: alarm,
      });
    });

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Khodro Service//PWA//FA",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");
}

// راهنمای دانلود: یک Blob می‌سازد و دانلود را در مرورگر راه‌اندازی می‌کند
export function downloadICS(content: string, filename: string): void {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
