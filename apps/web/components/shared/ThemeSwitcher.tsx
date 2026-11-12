"use client";

import { useState, useRef, useEffect } from "react";
import { Sun, Moon, Monitor, Check } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useLocale } from "@/context/LocaleContext";
import { Theme } from "@/lib/i18n";

interface ThemeSwitcherProps {
  variant?: "dropdown" | "compact";
  className?: string;
}

export function ThemeSwitcher({ variant = "dropdown", className = "" }: ThemeSwitcherProps) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const { t } = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const options: { value: Theme; label: string; icon: typeof Sun }[] = [
    { value: "light", label: t("common.themeLight", "Terang"), icon: Sun },
    { value: "dark", label: t("common.themeDark", "Gelap"), icon: Moon },
    { value: "system", label: t("common.themeSystem", "Sistem"), icon: Monitor },
  ];

  // Active icon: uses Monitor during SSR/hydration to guarantee 100% server/client parity
  const ActiveIcon = !mounted
    ? Monitor
    : theme === "system"
    ? Monitor
    : theme === "dark"
    ? Moon
    : Sun;

  if (variant === "compact") {
    // Quick toggle between light & dark, with cycle to system
    const handleQuickToggle = () => {
      if (theme === "system") {
        setTheme(resolvedTheme === "dark" ? "light" : "dark");
      } else if (theme === "light") {
        setTheme("dark");
      } else {
        setTheme("system");
      }
    };

    return (
      <button
        type="button"
        suppressHydrationWarning
        onClick={handleQuickToggle}
        title={`${t("common.theme", "Tema")}: ${mounted ? theme : "system"}`}
        aria-label={`${t("common.theme", "Tema")}: ${mounted ? theme : "system"}`}
        className={`p-2 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer ${className}`}
      >
        <ActiveIcon size={18} />
      </button>
    );
  }

  return (
    <div ref={containerRef} className={`relative inline-block text-left ${className}`}>
      <button
        type="button"
        suppressHydrationWarning
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={t("common.theme", "Pilih Tema")}
        className="p-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/80 transition-all shadow-xs flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
      >
        <ActiveIcon size={17} className="text-orange-500 dark:text-orange-400" />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={t("common.theme", "Pilihan Tema")}
          className="absolute right-0 mt-2 w-36 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-xl shadow-gray-900/10 p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150"
        >
          {options.map((opt) => {
            const Icon = opt.icon;
            const isSelected = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  setTheme(opt.value);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon size={15} />
                  <span>{opt.label}</span>
                </div>
                {isSelected && <Check size={14} className="text-orange-600 dark:text-orange-400" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
