"use client";

import { useState, useEffect } from "react";
import { useLocale } from "@/context/LocaleContext";
import { Languages } from "lucide-react";

interface LanguageSwitcherProps {
  className?: string;
}

export function LanguageSwitcher({ className = "" }: LanguageSwitcherProps) {
  const { locale, setLocale, t } = useLocale();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeLocale = mounted ? locale : "id";

  return (
    <div
      role="group"
      suppressHydrationWarning
      aria-label={t("common.language", "Pilihan Bahasa")}
      className={`inline-flex items-center p-0.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-100/80 dark:bg-gray-800/80 text-xs font-semibold ${className}`}
    >
      <button
        type="button"
        suppressHydrationWarning
        onClick={() => setLocale("id")}
        aria-pressed={activeLocale === "id"}
        className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
          activeLocale === "id"
            ? "bg-white dark:bg-gray-700 text-orange-600 dark:text-orange-400 shadow-xs font-bold"
            : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
        }`}
      >
        ID
      </button>
      <button
        type="button"
        suppressHydrationWarning
        onClick={() => setLocale("en")}
        aria-pressed={activeLocale === "en"}
        className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
          activeLocale === "en"
            ? "bg-white dark:bg-gray-700 text-orange-600 dark:text-orange-400 shadow-xs font-bold"
            : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
        }`}
      >
        EN
      </button>
    </div>
  );
}
