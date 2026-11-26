# سرویس و نگهداری خودرو

نرم‌افزار مدیریت سرویس‌های خودرو با یادآوری هوشمند، تاریخچه کامل، و همگام‌سازی بین دستگاه‌ها.

## قابلیت‌ها

- **مدیریت خودرو:** افزودن چند خودرو با نام، مدل، سال، پلاک، کیلومتر فعلی.
- **ثبت سرویس:** تاریخ شمسی، کیلومتر، نوع سرویس، هزینه، تعمیرکار، توضیحات.
- **یادآوری هوشمند:** محاسبه خودکار موعد سرویس بعدی بر اساس کیلومتر یا زمان (هر کدام زودتر برسد).
- **وضعیت‌نمایش:** عادی / نزدیک / عقب‌افتاده با رنگ‌های متمایز.
- **اعلان iOS:** تولید فایل `.ics` برای وارد کردن در تقویم iOS و دریافت اعلان بومی.
- **تاریخچه:** لیست قابل جستجو و فیلتر بر اساس خودرو، نوع سرویس، و بازه زمانی + مجموع هزینه‌ها.
- **کار آفلاین:** کل اپ بدون اینترنت کار می‌کند؛ تغییرات در صف همگام‌سازی می‌روند.
- **همگام‌سازی:** با کد جفت‌شدن ۶ رقمی بین آیفون و لپ‌تاپ (نیاز به Supabase).
- **فارسی کامل:** راست‌به‌چپ (RTL)، فونت Vazirmatn، تقویم شمسی، اعداد فارسی.
- **PWA:** قابل نصب روی صفحه اصلی آیفون و دسکتاپ، بدون نیاز به App Store.

## تکنولوژی‌ها

- **فریم‌ورک:** Next.js 16 + React 19 + TypeScript 5
- **استایل:** Tailwind CSS 4 + shadcn/ui
- **ذخیره محلی:** IndexedDB با Dexie.js
- **همگام‌سازی:** Supabase (PostgreSQL رایگان)
- **تقویم:** jalaali-js برای تبدیل شمسی ⇄ میلادی
- **PWA:** manifest.json + Service Worker دستی

## شروع سریع (توسعه محلی)

```bash
# نصب وابستگی‌ها
bun install   # یا npm install

# اجرای سرور توسعه
bun run dev   # یا npm run dev
# اپ روی http://localhost:3000
```

## استقرار روی Vercel

راهنمای گام‌به‌گام در فایل [`DEPLOYMENT.md`](./DEPLOYMENT.md).

## ساختار پروژه

```
src/
├── app/                       # صفحه اصلی Next.js (App Router)
│   ├── layout.tsx             # ریشه: RTL، فونت Vazirmatn، متادیتای PWA
│   ├── page.tsx               # تنها مسیر / — AppShell را نمایش می‌دهد
│   └── globals.css            # تم iOS بومی
├── lib/                       # لایه منطق و داده
│   ├── types.ts               # تایپ‌های کل اپ
│   ├── db.ts                  # لایه IndexedDB + CRUD + صف همگام‌سازی
│   ├── defaults.ts            # کاتالوگ ۱۰ نوع سرویس پیش‌فرض
│   ├── store.ts               # Zustand برای ناوبری state-based
│   ├── jalali.ts              # تبدیل شمسی ⇄ میلادی
│   ├── reminders.ts           # منطق ۵ گام محاسبه سرویس بعدی
│   ├── ics.ts                 # تولید فایل .ics برای اعلان iOS
│   ├── sync.ts                # همگام‌سازی با Supabase
│   ├── pair.ts                # کد جفت‌شدن ۶ رقمی
│   ├── format.ts              # قالب‌بندی اعداد و پول فارسی
│   └── utils.ts
├── components/
│   ├── AppShell.tsx           # قاب اصلی
│   ├── BottomNav.tsx          # نوار پایین موبایل
│   ├── SideNav.tsx            # نوار کناری دسکتاپ
│   ├── FormHeader.tsx
│   ├── DateInput.tsx          # ورودی تاریخ شمسی
│   ├── StatCard.tsx
│   ├── ReminderBadge.tsx
│   ├── EmptyState.tsx
│   └── views/                 # ۱۰ صفحه اپ
│       ├── Dashboard.tsx
│       ├── CarsList.tsx
│       ├── CarForm.tsx
│       ├── CarDetail.tsx
│       ├── ServiceForm.tsx
│       ├── ServicesList.tsx
│       ├── Reminders.tsx
│       ├── ServiceTypes.tsx
│       ├── Settings.tsx
│       └── PairDevice.tsx
public/
├── manifest.json              # PWA manifest
├── sw.js                      # Service Worker
├── icon-192.png, icon-512.png # آیکون‌ها
supabase/
└── schema.sql                 # شمای دیتابیس + Row Level Security
```

## مجوز

این پروژه برای استفاده شخصی توسعه داده شده است.

## نقشه راه نسخه‌های بعدی

- خروجی PDF از تاریخچه سرویس
- عکس رسید فاکتور
- حالت تاریک
- یادآوری بیمه و معاینه فنی
- OCR فاکتور فارسی
- Push بومی وب
- احراز هویت واقعی
- کاتالوگ قطعات با پارت‌نامبر
- راهنمایی فنی (تنظیم باد، نوع روغن، و...)
