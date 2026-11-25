"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { MapPin, Menu, X } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { useLocale } from "@/context/LocaleContext";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

interface NavbarProps {
  locale?: Locale;
  onLocaleChange?: (locale: Locale) => void;
}

export default function Navbar({ locale: propLocale, onLocaleChange }: NavbarProps) {
  const { locale: contextLocale, setLocale: contextSetLocale, dict } = useLocale();
  const locale = propLocale || contextLocale;
  const onLocaleChangeHandler = onLocaleChange || contextSetLocale;
  const t = dict.nav;

  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 16);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { label: t.home, href: "#home" },
    { label: t.features, href: "#features" },
    { label: t.howItWorks, href: "#how-it-works" },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,box-shadow] duration-300 ${
        isScrolled
          ? "bg-white/95 dark:bg-gray-900/95 backdrop-blur-md shadow-xs dark:shadow-black/20"
          : "bg-transparent"
      }`}
    >
      <nav
        className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4"
        aria-label="Main navigation"
      >
        {/* Logo */}
        <a
          href="#home"
          className="flex items-center gap-2 font-bold text-xl text-[#1F2937] dark:text-white"
          aria-label="Holidayku – Kembali ke beranda"
        >
          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#F97316] text-white">
            <MapPin size={16} aria-hidden="true" />
          </span>
          <span>
            Holiday<span className="text-[#F97316]">ku</span>
          </span>
        </a>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[#6B7280] dark:text-gray-300 hover:text-[#F97316] dark:hover:text-[#F97316] transition-colors"
            >
              {link.label}
            </a>
          ))}
        </div>

        {/* Desktop Right */}
        <div className="hidden md:flex items-center gap-3">
          {/* Switchers */}
          <LanguageSwitcher />
          <ThemeSwitcher />

          <div className="h-5 w-px bg-gray-200 dark:bg-gray-700 mx-1" aria-hidden="true" />

          <Link
            href="/login"
            className="text-sm font-semibold text-[#4B5563] dark:text-gray-200 hover:text-[#F97316] transition-colors px-2 py-1"
          >
            {t.login}
          </Link>

          <a
            href="#create-trip"
            className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-[#EA580C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
          >
            {t.createTrip}
          </a>
        </div>

        {/* Mobile Menu Button */}
        <div className="md:hidden flex items-center gap-2">
          <ThemeSwitcher variant="compact" />
          <button
            className="flex items-center justify-center w-9 h-9 rounded-lg text-[#6B7280] dark:text-gray-300 hover:bg-[#FFF7ED] dark:hover:bg-gray-800 transition-colors"
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            aria-expanded={isMobileOpen}
            aria-controls="mobile-menu"
            aria-label={isMobileOpen ? "Tutup menu" : "Buka menu"}
          >
            {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {/* Mobile Menu */}
      {isMobileOpen && (
        <div
          id="mobile-menu"
          className="md:hidden bg-white dark:bg-gray-900 border-t border-[#E5E7EB] dark:border-gray-800 px-6 py-4 space-y-3 shadow-lg"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setIsMobileOpen(false)}
              className="block text-sm font-medium text-[#1F2937] dark:text-gray-200 hover:text-[#F97316] py-2 transition-colors"
            >
              {link.label}
            </a>
          ))}
          <div className="pt-3 border-t border-[#E5E7EB] dark:border-gray-800 flex items-center justify-between">
            <LanguageSwitcher align="left" />
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                onClick={() => setIsMobileOpen(false)}
                className="inline-flex items-center rounded-lg border border-[#E5E7EB] dark:border-gray-700 px-3 py-2 text-sm font-semibold text-[#1F2937] dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                {t.login}
              </Link>
              <a
                href="#create-trip"
                onClick={() => setIsMobileOpen(false)}
                className="inline-flex items-center rounded-lg bg-[#F97316] px-4 py-2 text-sm font-semibold text-white hover:bg-[#EA580C] transition-colors"
              >
                {t.createTrip}
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
