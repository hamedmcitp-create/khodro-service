// ==========================================================================
// EmptyState — نمایش حالت خالی (وقتی هیچ داده‌ای نیست)
// با آیکون، پیام و دکمه اختیاری
// ==========================================================================

"use client";

import { LucideIcon } from "lucide-react";

interface Props {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon: Icon, title, description, actionLabel, onAction }: Props) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="w-16 h-16 rounded-full bg-ios-gray-dark flex items-center justify-center mb-4">
        <Icon size={28} className="text-ios-tertiary" />
      </div>
      <h3 className="text-base font-semibold text-ios-black mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-ios-secondary max-w-xs mb-4">{description}</p>
      )}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="ios-button text-sm"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
