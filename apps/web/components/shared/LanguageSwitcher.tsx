"use client";

import { useState, useRef, useEffect, useId } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { Locale } from "@/lib/i18n";

interface LanguageSwitcherProps {
  className?: string;
  align?: "left" | "right";
}

function FlagIcon({ locale, className = "w-[18px] h-[18px]" }: { locale: Locale; className?: string }) {
  const clipId = useId();

  if (locale === "id") {
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${className} rounded-full ring-1 ring-black/10 dark:ring-white/20 shrink-0`}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <circle cx="12" cy="12" r="12" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <rect width="24" height="12" y="0" fill="#CE1126" />
          <rect width="24" height="12" y="12" fill="#FFFFFF" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} rounded-full ring-1 ring-black/10 dark:ring-white/20 shrink-0`}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="12" cy="12" r="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="24" height="24" fill="#012169" />
        <path d="M0 0L24 24M24 0L0 24" stroke="#FFFFFF" strokeWidth="4.8" />
        <path d="M0 0L24 24M24 0L0 24" stroke="#C8102E" strokeWidth="2.4" />
        <path d="M12 0V24M0 12H24" stroke="#FFFFFF" strokeWidth="7.2" />
        <path d="M12 0V24M0 12H24" stroke="#C8102E" strokeWidth="4.2" />
      </g>
    </svg>
  );
}

export function LanguageSwitcher({ className = "", align = "right" }: LanguageSwitcherProps) {
  const { locale, setLocale, t } = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const activeLocale: Locale = mounted ? locale : "id";

  const options: { value: Locale; label: string }[] = [
    { value: "id", label: t("common.langId", "Indonesia") },
    { value: "en", label: t("common.langEn", "English") },
  ];

  return (
    <div ref={containerRef} className={`relative inline-block text-left ${className}`}>
      <button
        type="button"
        suppressHydrationWarning
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={t("common.language", "Pilihan Bahasa")}
        className="p-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/80 transition-all shadow-xs flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
      >
        <FlagIcon locale={activeLocale} />
        <ChevronDown
          size={13}
          className={`text-gray-500 dark:text-gray-400 transition-transform duration-150 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={t("common.language", "Pilihan Bahasa")}
          className={`absolute ${
            align === "left" ? "left-0" : "right-0"
          } mt-2 w-40 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-xl shadow-gray-900/10 p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150`}
        >
          {options.map((opt) => {
            const isSelected = activeLocale === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  setLocale(opt.value);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <FlagIcon locale={opt.value} className="w-4 h-4" />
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
