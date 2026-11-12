"use client";

import React from "react";
import { useServerInsertedHTML } from "next/navigation";
import { ThemeProvider } from "@/context/ThemeContext";
import { LocaleProvider } from "@/context/LocaleContext";
import { ToastProvider } from "@/context/ToastContext";

// Suppress React 19 false-positive script warning in development if encountered
if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
  const originalConsoleError = console.error;
  console.error = (...args: unknown[]) => {
    if (typeof args[0] === "string" && args[0].includes("Encountered a script tag")) {
      return;
    }
    originalConsoleError.apply(console, args);
  };
}

export function Providers({ children }: { children: React.ReactNode }) {
  // Inject theme initialization script directly into the server HTML stream
  // This executes synchronously before first paint to prevent FOUC,
  // without triggering React 19 client-side script tag warnings.
  useServerInsertedHTML(() => {
    return (
      <script
        key="holidayku-theme-init"
        dangerouslySetInnerHTML={{
          __html: `
            (function() {
              try {
                var storedTheme = localStorage.getItem('holidayku_theme') || localStorage.getItem('theme') || 'system';
                var isDark = storedTheme === 'dark' || (storedTheme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
                if (isDark) {
                  document.documentElement.classList.add('dark');
                  document.documentElement.setAttribute('data-theme', 'dark');
                  document.documentElement.style.colorScheme = 'dark';
                } else {
                  document.documentElement.classList.remove('dark');
                  document.documentElement.setAttribute('data-theme', 'light');
                  document.documentElement.style.colorScheme = 'light';
                }
                var storedLocale = localStorage.getItem('holidayku_locale') || localStorage.getItem('locale') || 'id';
                document.documentElement.setAttribute('lang', storedLocale);
              } catch (e) {}
            })();
          `,
        }}
      />
    );
  });

  return (
    <ThemeProvider>
      <LocaleProvider>
        <ToastProvider>{children}</ToastProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
