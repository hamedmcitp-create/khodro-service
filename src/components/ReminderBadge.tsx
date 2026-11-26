// ==========================================================================
// بَج وضعیت یادآوری — نشان‌دهنده «عادی» / «نزدیک» / «عقب‌افتاده» / «بدون داده»
// ==========================================================================

"use client";

import { ReminderStatus } from "@/lib/types";
import { statusLabel } from "@/lib/reminders";

interface Props {
  status: ReminderStatus;
}

export function ReminderBadge({ status }: Props) {
  const classes: Record<ReminderStatus, string> = {
    normal:   "ios-badge-normal",
    near:     "ios-badge-near",
    overdue:  "ios-badge-overdue",
    no_data:  "ios-badge-no-data",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium ${classes[status]}`}
    >
      {statusLabel(status)}
    </span>
  );
}
