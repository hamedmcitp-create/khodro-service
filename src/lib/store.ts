// ==========================================================================
// Zustand Store — مدیریت وضعیت اپ
//
// Zustand = کتابخانه سبک مدیریت state در React.
// این Store دو وظیفه دارد:
//   1. مدیریت ناوبری اپ (چه صفحه‌ای نمایش داده شود)
//   2. نگه‌داری شناسه‌های موقت (مثل car_id برای ویرایش)
//
// چون این PWA فقط یک مسیر / دارد، ناوبری در State انجام می‌شود.
// ==========================================================================

import { create } from "zustand";
import { ViewName, ViewState } from "./types";

interface AppState {
  // صفحه فعلی
  view: ViewState;
  // رفتن به یک صفحه
  navigate: (name: ViewName, params?: { [key: string]: string }) => void;
  // برگشت به صفحه قبلی — یک پشته ساده نگه می‌داریم
  history: ViewName[];
  goBack: () => void;
  // پرچم بارگذاری اولیه — وقتی دیتابیس آماده شد، true می‌شود
  initialized: boolean;
  setInitialized: (v: boolean) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  view: { name: "dashboard", params: {} },
  history: [],
  initialized: false,

  navigate: (name, params = {}) => {
    const current = get().view;
    set((state) => ({
      view: { name, params },
      history: [...state.history, current.name],
    }));
    // اسکرول به بالای صفحه پس از ناوبری
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  },

  goBack: () => {
    const history = get().history;
    if (history.length === 0) {
      set({ view: { name: "dashboard", params: {} } });
      return;
    }
    const last = history[history.length - 1];
    set((state) => ({
      view: { name: last, params: {} },
      history: state.history.slice(0, -1),
    }));
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  },

  setInitialized: (v) => set({ initialized: v }),
}));
