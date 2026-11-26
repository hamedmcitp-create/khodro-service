// ==========================================================================
// Header فرم — نوار بالا برای صفحات فرم (افزودن/ویرایش)
// شامل دکمه برگشت (راست در RTL) و عنوان و دکمه ذخیره (چپ)
// ==========================================================================

"use client";

interface Props {
  title: string;
  onSave?: () => void;
  saveLabel?: string;
  saving?: boolean;
  backLabel?: string;
  onBack?: () => void;
}

export function FormHeader({
  title,
  onSave,
  saveLabel = "ذخیره",
  saving = false,
  backLabel = "لغو",
  onBack,
}: Props) {
  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      // در صورت عدم تعیین، به عقب در تاریخچه مرورگر
      if (typeof window !== "undefined") window.history.back();
    }
  };

  return (
    <header className="sticky top-0 z-10 bg-ios-gray/80 backdrop-blur-md border-b border-border pt-safe">
      <div className="flex items-center justify-between px-4 py-3 max-w-3xl mx-auto">
        {/* در RTL، دکمه برگشت در سمت راست است */}
        <button
          onClick={handleBack}
          className="text-primary text-base font-medium min-h-[44px]"
          disabled={saving}
        >
          {backLabel}
        </button>
        <h1 className="text-base font-semibold text-ios-black">{title}</h1>
        {onSave ? (
          <button
            onClick={onSave}
            disabled={saving}
            className="text-primary text-base font-bold min-h-[44px] disabled:opacity-50"
          >
            {saving ? "در حال ذخیره..." : saveLabel}
          </button>
        ) : (
          <span className="w-12" /> // فضای خالی برای تعادل
        )}
      </div>
    </header>
  );
}
