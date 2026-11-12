"use client";

import { MapPin } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { translations } from "@/lib/i18n";

interface FooterProps {
  locale: Locale;
}

export default function Footer({ locale }: FooterProps) {
  const t = translations[locale].footer;

  const links = [
    { label: t.home, href: "#home" },
    { label: t.features, href: "#features" },
    { label: t.howItWorks, href: "#how-it-works" },
  ];

  return (
    <footer className="bg-white dark:bg-gray-950 border-t border-[#E5E7EB] dark:border-gray-800 py-12 transition-colors duration-200">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-8">
          {/* Brand */}
          <div className="max-w-xs">
            <a
              href="#home"
              className="inline-flex items-center gap-2 font-bold text-xl text-[#1F2937] dark:text-white mb-4"
              aria-label="Holidayku"
            >
              <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#F97316] text-white">
                <MapPin size={16} aria-hidden="true" />
              </span>
              <span>
                Holiday<span className="text-[#F97316]">ku</span>
              </span>
            </a>
            <p className="text-sm text-[#6B7280] dark:text-gray-400 leading-relaxed">
              {t.description}
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="text-sm font-semibold text-[#1F2937] dark:text-white mb-4">
              {t.links}
            </h3>
            <nav aria-label="Footer navigation">
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-sm text-[#6B7280] dark:text-gray-400 hover:text-[#F97316] dark:hover:text-[#F97316] transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-[#E5E7EB] dark:border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B7280] dark:text-gray-400">
          <p>© {new Date().getFullYear()} Holidayku. {t.rights}</p>
          <p className="text-[#6B7280] dark:text-gray-400">{t.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
