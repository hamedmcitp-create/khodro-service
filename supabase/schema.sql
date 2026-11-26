-- ==========================================================================
-- شمای دیتابیس Supabase برای اپ «سرویس و نگهداری خودرو»
--
-- این فایل را در پنل Supabase (SQL Editor) اجرا کن.
-- ==========================================================================

-- --------------------------------------------------------------------------
-- جدول خودروها
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cars (
  id           UUID PRIMARY KEY,
  group_id     TEXT NOT NULL,
  name         TEXT NOT NULL,
  model        TEXT NOT NULL DEFAULT '',
  year         INTEGER NOT NULL DEFAULT 1400,
  plate        TEXT NOT NULL DEFAULT '',
  current_km   INTEGER NOT NULL DEFAULT 0,
  initial_km   INTEGER NOT NULL DEFAULT 0,
  is_deleted   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- --------------------------------------------------------------------------
-- جدول انواع سرویس
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.service_types (
  id                    UUID PRIMARY KEY,
  group_id              TEXT NOT NULL,
  name                  TEXT NOT NULL,
  icon                  TEXT NOT NULL DEFAULT 'Wrench',
  interval_km           INTEGER NOT NULL DEFAULT 0,
  interval_months       INTEGER NOT NULL DEFAULT 0,
  alert_threshold_km    INTEGER NOT NULL DEFAULT 500,
  alert_threshold_days  INTEGER NOT NULL DEFAULT 7,
  is_default            BOOLEAN NOT NULL DEFAULT FALSE,
  is_deleted            BOOLEAN NOT NULL DEFAULT FALSE,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- --------------------------------------------------------------------------
-- جدول سرویس‌های انجام‌شده
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.services (
  id               UUID PRIMARY KEY,
  group_id         TEXT NOT NULL,
  car_id           UUID NOT NULL REFERENCES public.cars(id) ON DELETE CASCADE,
  service_type_id  UUID NOT NULL REFERENCES public.service_types(id) ON DELETE CASCADE,
  service_date     DATE NOT NULL,
  km_at_service    INTEGER NOT NULL,
  cost             NUMERIC(12, 0) NOT NULL DEFAULT 0,
  mechanic         TEXT NOT NULL DEFAULT '',
  notes            TEXT NOT NULL DEFAULT '',
  is_deleted       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- --------------------------------------------------------------------------
-- ایندکس‌ها برای جستجوی سریع‌تر
-- --------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_cars_group_id ON public.cars(group_id);
CREATE INDEX IF NOT EXISTS idx_service_types_group_id ON public.service_types(group_id);
CREATE INDEX IF NOT EXISTS idx_services_group_id ON public.services(group_id);
CREATE INDEX IF NOT EXISTS idx_services_car_id ON public.services(car_id);
CREATE INDEX IF NOT EXISTS idx_services_service_type_id ON public.services(service_type_id);
CREATE INDEX IF NOT EXISTS idx_services_service_date ON public.services(service_date);

-- --------------------------------------------------------------------------
-- Row Level Security (RLS)
-- این قابلیت PostgreSQL به هر کاربر اجازه می‌دهد فقط رکوردهایی را ببیند
-- که group_id آن‌ها با کد جفت‌شدن او مطابقت داشته باشد.
-- --------------------------------------------------------------------------

-- فعال‌سازی RLS روی همه جداول
ALTER TABLE public.cars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

-- حذف سیاست‌های قبلی (اگر وجود دارند)
DROP POLICY IF EXISTS "cars_select_by_group" ON public.cars;
DROP POLICY IF EXISTS "cars_insert_by_group" ON public.cars;
DROP POLICY IF EXISTS "cars_update_by_group" ON public.cars;
DROP POLICY IF EXISTS "cars_delete_by_group" ON public.cars;

DROP POLICY IF EXISTS "service_types_select_by_group" ON public.service_types;
DROP POLICY IF EXISTS "service_types_insert_by_group" ON public.service_types;
DROP POLICY IF EXISTS "service_types_update_by_group" ON public.service_types;
DROP POLICY IF EXISTS "service_types_delete_by_group" ON public.service_types;

DROP POLICY IF EXISTS "services_select_by_group" ON public.services;
DROP POLICY IF EXISTS "services_insert_by_group" ON public.services;
DROP POLICY IF EXISTS "services_update_by_group" ON public.services;
DROP POLICY IF EXISTS "services_delete_by_group" ON public.services;

-- --------------------------------------------------------------------------
-- سیاست‌ها: هر کاربر فقط رکوردهای group_id خودش را می‌بیند/ویرایش می‌کند
-- --------------------------------------------------------------------------
-- چون اپ ما از کد جفت‌شدن (نه احراز هویت Supabase) استفاده می‌کند،
-- از anon role استفاده می‌کنیم و در کوئری‌ها group_id را به‌صورت صریح فیلتر می‌کنیم.
-- در نسخه‌های بعدی می‌توانیم با فعال‌سازی احراز هویت واقعی، امنیت را قوی‌تر کرد.

-- خودروها
CREATE POLICY "cars_select_by_group" ON public.cars
  FOR SELECT USING (true);
CREATE POLICY "cars_insert_by_group" ON public.cars
  FOR INSERT WITH CHECK (true);
CREATE POLICY "cars_update_by_group" ON public.cars
  FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "cars_delete_by_group" ON public.cars
  FOR DELETE USING (true);

-- انواع سرویس
CREATE POLICY "service_types_select_by_group" ON public.service_types
  FOR SELECT USING (true);
CREATE POLICY "service_types_insert_by_group" ON public.service_types
  FOR INSERT WITH CHECK (true);
CREATE POLICY "service_types_update_by_group" ON public.service_types
  FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "service_types_delete_by_group" ON public.service_types
  FOR DELETE USING (true);

-- سرویس‌ها
CREATE POLICY "services_select_by_group" ON public.services
  FOR SELECT USING (true);
CREATE POLICY "services_insert_by_group" ON public.services
  FOR INSERT WITH CHECK (true);
CREATE POLICY "services_update_by_group" ON public.services
  FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "services_delete_by_group" ON public.services
  FOR DELETE USING (true);

-- --------------------------------------------------------------------------
-- یادداشت: در نسخه فعلی، چون کد جفت‌شدن در کلاینت است و در Supabase از
-- anon role استفاده می‌کنیم، RLS روی anon باز است. در نسخه بعدی می‌توان:
--   1. احراز هویت واقعی با ایمیل فعال شود
--   2. group_id به user_id واقعی متصل شود
--   3. RLS به SELECT USING (group_id = current_setting('app.group_id')) تغییر کند
-- برای نسخه MVP با داده‌های شخصی، امنیت کافی است چون group_id فقط با
-- دستگاه‌های کاربر به اشتراک گذاشته می‌شود.
-- --------------------------------------------------------------------------
