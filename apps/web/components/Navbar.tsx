"use client";

import { useState, useEffect } from "react";
import { MapPin, Menu, X } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { translations } from "@/lib/i18n";

interface NavbarProps {
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
}

export default function Navbar({ locale, onLocaleChange }: NavbarProps) {
  const t = translations[locale].nav;
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 16);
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
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-white/95 backdrop-blur-md shadow-sm border-b border-gray-100"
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
          className="flex items-center gap-2 text-[#244C3A] font-bold text-xl"
          aria-label="Holidayku – Kembali ke beranda"
        >
          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#244C3A] text-white">
            <MapPin size={16} aria-hidden="true" />
          </span>
          <span>Holidayku</span>
        </a>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-gray-600 hover:text-[#244C3A] transition-colors"
            >
              {link.label}
            </a>
          ))}
        </div>

        {/* Desktop Right */}
        <div className="hidden md:flex items-center gap-4">
          {/* Language Toggle */}
          <div
            className="flex items-center gap-1 text-sm font-medium"
            role="group"
            aria-label="Language selector"
          >
            <button
              onClick={() => onLocaleChange("id")}
              className={`px-2 py-1 rounded transition-colors ${
                locale === "id"
                  ? "text-[#244C3A] font-semibold"
                  : "text-gray-400 hover:text-gray-600"
              }`}
              aria-pressed={locale === "id"}
              aria-label="Bahasa Indonesia"
            >
              ID
            </button>
            <span className="text-gray-300" aria-hidden="true">|</span>
            <button
              onClick={() => onLocaleChange("en")}
              className={`px-2 py-1 rounded transition-colors ${
                locale === "en"
                  ? "text-[#244C3A] font-semibold"
                  : "text-gray-400 hover:text-gray-600"
              }`}
              aria-pressed={locale === "en"}
              aria-label="English"
            >
              EN
            </button>
          </div>

          <a
            href="#create-trip"
            className="inline-flex items-center gap-2 rounded-lg bg-[#244C3A] px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-[#1a3829] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#244C3A]"
          >
            {t.createTrip}
          </a>
        </div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden flex items-center justify-center w-9 h-9 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          aria-expanded={isMobileOpen}
          aria-controls="mobile-menu"
          aria-label={isMobileOpen ? "Tutup menu" : "Buka menu"}
        >
          {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {/* Mobile Menu */}
      {isMobileOpen && (
        <div
          id="mobile-menu"
          className="md:hidden bg-white border-t border-gray-100 px-6 py-4 space-y-3"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setIsMobileOpen(false)}
              className="block text-sm font-medium text-gray-700 hover:text-[#244C3A] py-2 transition-colors"
            >
              {link.label}
            </a>
          ))}
          <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
            <div
              className="flex items-center gap-1 text-sm font-medium"
              role="group"
              aria-label="Language selector"
            >
              <button
                onClick={() => onLocaleChange("id")}
                className={`px-2 py-1 rounded ${
                  locale === "id"
                    ? "text-[#244C3A] font-semibold"
                    : "text-gray-400"
                }`}
                aria-pressed={locale === "id"}
              >
                ID
              </button>
              <span className="text-gray-300" aria-hidden="true">|</span>
              <button
                onClick={() => onLocaleChange("en")}
                className={`px-2 py-1 rounded ${
                  locale === "en"
                    ? "text-[#244C3A] font-semibold"
                    : "text-gray-400"
                }`}
                aria-pressed={locale === "en"}
              >
                EN
              </button>
            </div>
            <a
              href="#create-trip"
              onClick={() => setIsMobileOpen(false)}
              className="inline-flex items-center rounded-lg bg-[#244C3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a3829] transition-colors"
            >
              {t.createTrip}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
