# راهنمای استقرار (Deployment Guide)

این راهنما به‌ت گام‌به‌گام نشانی می‌دهد که چطور اپ را روی Vercel مستقر کنی و روی آیفون و لپ‌تاپ نصب کنی.

---

## مسیر ۱: فقط آفلاین (سریع، ۵ دقیقه)

اگر فعلاً همگام‌سازی بین دستگاه‌ها نمی‌خواهی، این مسیر کافی است.

### گام ۱: ساخت حساب GitHub

۱. به [github.com](https://github.com) برو و روی **«Sign up»** بزن.
۲. یک حساب بساز (رایگان).

### گام ۲: ساخت مخزن جدید

۱. پس از ورود، روی **«+» در گوشه بالا-راست** و سپس **«New repository»** بزن.
۲. نام مخزن: `khodro-service`
۳. تنظیمات:
   - **Public** یا **Private** (هر دو درست کار می‌کنند)
   - **Add a README file**: تیک نزن (ما خودمان README داریم)
۴. روی **«Create repository»** بزن.

### گام ۳: آپلود کد پروژه

۱. فایل ZIP پروژه (`khodro-service.zip`) را دانلود و از حالت فشرده خارج کن.
۲. در صفحه مخزن GitHub که ساختی، روی **«uploading an existing file»** (در لینک پایین صفحه خالی) کلیک کن.
۳. همه فایل‌ها و پوشه‌های پروژه را بکش و در صفحه GitHub رها کن.
۴. در پایین صفحه، روی **«Commit changes»** بزن.

**نکته:** اگر فایل‌ها زیاد بودند، می‌توانی GitHub Desktop ([desktop.github.com](https://desktop.github.com)) را نصب کنی و فایل‌ها را آپلود کنی.

### گام ۴: استقرار روی Vercel

۱. به [vercel.com](https://vercel.com) برو و روی **«Sign Up»** بزن.
۲. **«Continue with GitHub»** را انتخاب کن و وارد شو.
۳. روی **«Add New...»** و سپس **«Project»** بزن.
۴. مخزن `khodro-service` را پیدا کن و روی **«Import»** بزن.
۵. در صفحه تنظیمات:
   - **Framework Preset:** Next.js (خودکار)
   - **Root Directory:** `./` (پیش‌فرض)
   - **Build Command:** `next build` (پیش‌فرض)
   - **Install Command:** `npm install` (یا `bun install`)
۶. بخش **«Environment Variables»** را باز کن و این دو متغیر را اضافه کن (اختیاری برای حالت فقط-آفلاین — می‌توانی این بخش را رد کنی):

   ```
   NEXT_PUBLIC_SUPABASE_URL = https://xxxxxxxxxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY = eyJhbGciOiJIUzI1NiIs...
   ```

   (این مقادیر را از Supabase می‌گیری — مسیر ۲ را ببین.)

۷. روی **«Deploy»** بزن.
۸. حدود ۲-۳ دقیقه صبر کن. در پایان یک URL مثل `https://khodro-service-xxxx.vercel.app` داری.

### گام ۵: تست

۱. URL را در مرورگر باز کن. داشبورد باید کامل بارگذاری شود.
۲. یک خودرو ثبت کن. باید ذخیره شود.
۳. URL را در آیفون و لپ‌تاپ باز کن — اپ روی هر دو کار می‌کند (هر دستگاه داده‌های مستقل دارد).

---

## مسیر ۲: آنلاین + همگام‌سازی (۲۰ دقیقه)

اگر می‌خواهی داده‌ها بین آیفون و لپ‌تاپ همگام شوند.

### گام ۱: ساخت پروژه Supabase

۱. به [supabase.com](https://supabase.com) برو و روی **«Start your project»** بزن.
۲. با GitHub وارد شو.
۳. روی **«New Project»** بزن.
۴. فرم:
   - **Name:** `khodro-service`
   - **Database Password:** یک رمز قوی بساز و ذخیره کن (مثلاً در 1Password یا KeePass).
   - **Region:** `Northeast Asia (Tokyo)` یا `Southeast Asia (Singapore)`.
   - **Pricing Plan:** Free.
۵. روی **«Create new project»** بزن. حدود ۲ دقیقه صبر کن.

### گام ۲: اجرای شمای دیتابیس

۱. در پنل Supabase، از منوی چپ به **«SQL Editor»** برو.
۲. روی **«New Query»** بزن.
۳. کل محتوای فایل `supabase/schema.sql` (که در پروژه است) را کپی و پیست کن.
۴. روی **«Run»** بزن.
۵. باید پیام `Success. No rows returned` ببینی.

### گام ۳: گرفتن کلیدها

۱. به **«Project Settings»** (آیکون چرخ‌دنده پایین منوی چپ) برو.
۲. روی **«API»** بزن.
۳. این دو مقدار را کپی کن:
   - **Project URL** — چیزی مثل `https://xxxxxxxxxxxx.supabase.co`
   - **anon public** — یک رشته طولانی با `eyJ...`

### گام ۴: تنظیم در Vercel

۱. به [vercel.com](https://vercel.com) برو و پروژه را بساز (طبق مسیر ۱، گام‌های ۱ تا ۴).
۲. در صفحه Import، بخش **«Environment Variables»** را باز کن.
۳. دو متغیر را اضافه کن:
   - `NEXT_PUBLIC_SUPABASE_URL` = URL پروژه Supabase
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = کلید anon
۴. روی **«Deploy»** بزن.

### گام ۵: تست همگام‌سازی

۱. URL Vercel را در آیفون باز کن.
۲. به **«تنظیمات ← جفت‌شدن دستگاه»** برو.
۳. روی **«تولید کد از این دستگاه»** بزن. کد ۶ رقمی تولید می‌شود.
۴. URL را در لپ‌تاپ باز کن.
۵. به **«تنظیمات ← جفت‌شدن دستگاه»** برو.
۶. روی **«وارد کردن کد دیگر»** بزن و کد آیفون را وارد کن.
۷. روی **«جفت‌شدن»** بزن.
۸. در ظرف چند ثانیه، داده‌های آیفون در لپ‌تاپ ظاهر می‌شوند.

---

## نصب روی آیفون

۱. **Safari** را باز کن (نه Chrome یا Firefox).
۲. URL اپ را وارد کن (مثلاً `https://khodro-service-xxxx.vercel.app`).
۳. صبر کن داشبورد کامل بارگذاری شود.
۴. روی آیکون **«Share»** (مربع با فلش بالا، در نوار پایین Safari) بزن.
۵. در منو، روی **«Add to Home Screen»** بزن.
۶. نام «سرویس خودرو» را نگه دار و روی **«Add»** بزن.
۷. آیکون روی صفحه اصلی است — مثل اپ بومی باز می‌شود.

## نصب روی لپ‌تاپ

### Chrome یا Edge (ویندوز/مک):
۱. URL اپ را در مرورگر باز کن.
۲. در نوار آدرس، روی آیکون **«Install»** بزن (شکل + یا مانیتور با +).
   - یا از منوی سه‌نقطه: Chrome ← **«Cast, save, and share»** ← **«Install page as app...»**
   - Edge: منوی سه‌نقطه ← **«Apps»** ← **«Install this site as an app»**
۳. روی **«Install»** بزن.
۴. اپ در پنجره جداگانه باز می‌شود.

### Safari (مک):
Safari مک هنوز نصب PWA را به‌خوبی پشتیبانی نمی‌کند. از Chrome یا Edge استفاده کن.

---

## عیب‌یابی

| مشکل | راه‌حل |
|---|---|
| «همگام‌سازی غیرفعال» در تنظیمات | متغیرهای Supabase در Vercel تنظیم نشده‌اند. پروژه Vercel ← Settings ← Environment Variables را بررسی کن. |
| آیکون Install در Chrome نیست | یک بار صفحه را reload کن. اگر هنوز نیست، مطمئن شو URL با HTTPS شروع می‌شود (Vercel خودکار HTTPS می‌دهد). |
| «Add to Home Screen» در آیفون نیست | حتماً از Safari استفاده کن، نه Chrome. |
| اپ آفلاین باز نمی‌شود | اولین بار حتماً آنلاین باز کن تا Service Worker نصب شود. |
| داده‌ها در دستگاه دوم نمایش داده نمی‌شوند | کد جفت‌شدن هر دو دستگاه یکی است؟ در تنظیمات بررسی کن. |
| خطای CORS در کنسول | در Supabase ← Authentication ← URL Configuration، URL اپ را به Site URL اضافه کن. |

---

## هزینه‌ها

| سرویس | لایه رایگان | مصرف این اپ |
|---|---|---|
| **Vercel** | ۱۰۰GB پهنای باند ماهانه | < ۱GB |
| **Supabase** | ۵۰۰MB ذخیره‌سازی | < ۵MB |
| **GitHub** | نامحدود (مخزن خصوصی) | — |
| **Apple Developer** | نیازی نیست (PWA) | — |

**هزینه کل: ۰ تومان در ماه.**
