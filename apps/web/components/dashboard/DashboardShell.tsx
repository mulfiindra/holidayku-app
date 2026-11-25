/* eslint-disable @next/next/no-img-element */
"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MapPin,
  LayoutDashboard,
  PlusCircle,
  Compass,
  Calendar,
  Plane,
  Wallet,
  CheckSquare,
  LogOut,
  Menu,
  X,
  User,
  Loader2,
  ChevronDown,
} from "lucide-react";
import type { AuthUser } from "@/lib/auth";
import { useLocale } from "@/context/LocaleContext";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

interface DashboardShellProps {
  user: AuthUser;
  children: React.ReactNode;
}

export default function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const { locale, dict } = useLocale();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const navItems = useMemo(
    () => [
      {
        name: dict.nav.dashboard,
        href: "/dashboard",
        icon: LayoutDashboard,
        exact: true,
      },
      {
        name: dict.nav.createTrip,
        href: "/dashboard/create-trip",
        icon: PlusCircle,
      },
      {
        name: dict.nav.manageTrips,
        href: "/dashboard/manage-trips",
        icon: Compass,
      },
      {
        name: dict.nav.itinerary,
        href: "/dashboard/itinerary",
        icon: Calendar,
      },
      {
        name: dict.nav.transportation,
        href: "/dashboard/transportation",
        icon: Plane,
      },
      {
        name: dict.nav.budget,
        href: "/dashboard/budget",
        icon: Wallet,
      },
      {
        name: dict.nav.checklist,
        href: "/dashboard/checklist",
        icon: CheckSquare,
      },
      // {
      //   name: dict.nav.profile,
      //   href: "/dashboard/profile",
      //   icon: User,
      // },
    ],
    [dict]
  );

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Handle pageshow event to verify session on back/forward
  useEffect(() => {
    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        fetch("/api/auth/me", { cache: "no-store" })
          .then((res) => {
            if (!res.ok) {
              window.location.replace("/login");
            }
          })
          .catch(() => {
            window.location.replace("/login");
          });
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
      });
    } catch (err) {
      console.error("[Logout Error]", err);
    } finally {
      // Hard redirect with replace to prevent browser history back restore
      window.location.replace("/login");
    }
  };

  // Find active navigation item title for header
  const currentNav =
    navItems.find((item) =>
      item.exact ? pathname === item.href : pathname.startsWith(item.href)
    ) || { name: dict.nav.dashboard };

  return (
    <div className="min-h-screen bg-[#F9FAFB] dark:bg-gray-950 flex flex-col md:flex-row transition-colors duration-200">
      {/* ── DESKTOP SIDEBAR ──────────────────────────────────────────────── */}
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-gray-900 border-r border-[#E5E7EB] dark:border-gray-800 shrink-0 sticky top-0 h-screen z-20 transition-colors">
        {/* Brand Logo */}
        <div className="p-6 border-b border-[#F3F4F6] dark:border-gray-800 flex items-center justify-between">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 font-bold text-xl text-[#1F2937] dark:text-white"
          >
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#F97316] text-white shadow-xs">
              <MapPin size={16} />
            </span>
            <span>
              Holiday<span className="text-[#F97316]">ku</span>
            </span>
          </Link>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-[#9CA3AF] dark:text-gray-500 uppercase">
            {locale === "id" ? "Menu Utama" : "Main Menu"}
          </p>
          {navItems.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-[#FFF7ED] dark:bg-orange-950/40 text-[#EA580C] dark:text-orange-400 font-semibold shadow-2xs"
                    : "text-[#4B5563] dark:text-gray-400 hover:bg-[#F3F4F6] dark:hover:bg-gray-800 hover:text-[#1F2937] dark:hover:text-gray-100"
                }`}
              >
                <Icon
                  size={18}
                  className={`shrink-0 ${
                    isActive ? "text-[#F97316] dark:text-orange-400" : "text-[#9CA3AF] dark:text-gray-500"
                  }`}
                />
                <span className="flex-1">{item.name}</span>
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F97316]" />
                )}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* ── MOBILE TOPBAR & DRAWER ────────────────────────────────────────── */}
      <div className="md:hidden sticky top-0 z-40 bg-white dark:bg-gray-900 border-b border-[#E5E7EB] dark:border-gray-800 px-4 py-3 flex items-center justify-between transition-colors">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 font-bold text-lg text-[#1F2937] dark:text-white"
        >
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-[#F97316] text-white">
            <MapPin size={14} />
          </span>
          <span>
            Holiday<span className="text-[#F97316]">ku</span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <ThemeSwitcher variant="compact" />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-[#4B5563] dark:text-gray-300 hover:bg-[#F3F4F6] dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer Menu */}
          <div className="relative w-72 max-w-[80vw] bg-white dark:bg-gray-900 h-full flex flex-col z-10 shadow-xl border-r border-[#E5E7EB] dark:border-gray-800">
            <div className="p-4 border-b border-[#E5E7EB] dark:border-gray-800 flex items-center justify-between">
              <span className="font-bold text-base text-[#1F2937] dark:text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#F97316] text-white flex items-center justify-center text-xs">
                  <MapPin size={12} />
                </span>
                Holiday<span className="text-[#F97316]">ku</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-[#6B7280] dark:text-gray-400 hover:text-[#1F2937] dark:hover:text-white rounded-lg cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Mobile Controls (Language & Theme) */}
            <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-gray-800 flex items-center justify-between">
              <LanguageSwitcher />
              <ThemeSwitcher />
            </div>

            {/* Mobile Nav Links */}
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              <p className="px-3 pb-1 text-[10px] font-bold text-[#9CA3AF] dark:text-gray-500 uppercase">
                {locale === "id" ? "Menu Utama" : "Main Menu"}
              </p>
              {navItems.map((item) => {
                const isActive = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-[#FFF7ED] dark:bg-orange-950/40 text-[#EA580C] dark:text-orange-400 font-semibold"
                        : "text-[#4B5563] dark:text-gray-400 hover:bg-[#F3F4F6] dark:hover:bg-gray-800"
                    }`}
                  >
                    <Icon
                      size={18}
                      className={isActive ? "text-[#F97316]" : "text-[#9CA3AF] dark:text-gray-500"}
                    />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Mobile User & Logout */}
            <div className="p-4 border-t border-[#E5E7EB] dark:border-gray-800 bg-[#FAFAFA] dark:bg-gray-800/50">
              <Link
                href="/dashboard/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 mb-3 p-2 rounded-xl hover:bg-[#FFF7ED] dark:hover:bg-gray-700 transition-colors"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name || "Foto Profil"}
                    className="w-8 h-8 rounded-full object-cover shrink-0 border border-[#FDBA74]"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#FFEDD5] dark:bg-orange-950/60 text-[#C2410C] dark:text-orange-400 font-bold text-xs flex items-center justify-center shrink-0">
                    {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                  </div>
                )}
                <div className="truncate">
                  <p className="text-xs font-semibold text-[#1F2937] dark:text-white truncate">{user.name}</p>
                  <p className="text-[11px] text-[#6B7280] dark:text-gray-400 truncate">{user.email}</p>
                </div>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-xl transition-colors cursor-pointer"
              >
                {isLoggingOut ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <LogOut size={14} />
                )}
                <span>{isLoggingOut ? dict.common.loggingOut : dict.common.logout}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MAIN CONTENT AREA ────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="bg-white dark:bg-gray-900 border-b border-[#E5E7EB] dark:border-gray-800 px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-2xs transition-colors">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-[#1F2937] dark:text-white">
              {currentNav.name}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {/* Global Theme & Language Switchers */}
            <div className="hidden sm:flex items-center gap-2">
              <LanguageSwitcher />
              <ThemeSwitcher />
            </div>

            <span className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#FFF7ED] dark:bg-orange-950/40 text-[#EA580C] dark:text-orange-300 border border-[#FFEDD5] dark:border-orange-900/40">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F97316] animate-pulse" />
              {locale === "id" ? "Sesi Aktif" : "Active Session"}
            </span>

            {/* User Avatar & Dropdown Menu */}
            <div className="relative pl-3 border-l border-[#E5E7EB] dark:border-gray-800" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                aria-expanded={userDropdownOpen}
                aria-haspopup="true"
                className={`flex items-center gap-2 p-1.5 rounded-xl border transition-all cursor-pointer ${
                  userDropdownOpen
                    ? "bg-[#FFF7ED] dark:bg-gray-800 border-[#FDBA74] dark:border-gray-700 shadow-xs"
                    : "border-transparent hover:bg-[#F9FAFB] dark:hover:bg-gray-800 hover:border-[#E5E7EB] dark:hover:border-gray-700"
                }`}
                title="Buka Menu Pengguna"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name || "Foto Profil"}
                    className="w-7 h-7 rounded-full object-cover shrink-0 border border-[#FDBA74]"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#FFEDD5] dark:bg-orange-950/60 text-[#C2410C] dark:text-orange-400 font-bold text-xs flex items-center justify-center shrink-0">
                    {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                  </div>
                )}
                <span className="hidden sm:inline-block text-xs font-semibold text-[#1F2937] dark:text-gray-200 max-w-[130px] truncate text-left">
                  {user.name || (locale === "id" ? "Pengguna" : "User")}
                </span>
                <ChevronDown
                  size={14}
                  className={`text-[#9CA3AF] transition-transform duration-200 ${
                    userDropdownOpen ? "rotate-180 text-[#F97316]" : ""
                  }`}
                />
              </button>

              {/* Dropdown Menu Panel */}
              {userDropdownOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-[#E5E7EB] dark:border-gray-700 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                >
                  {/* User Profile Summary Header */}
                  <div className="px-4 py-3 border-b border-[#F3F4F6] dark:border-gray-700 flex items-center gap-3">
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.name || "Foto Profil"}
                        className="w-10 h-10 rounded-full object-cover shrink-0 border border-[#FDBA74]"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#FFEDD5] dark:bg-orange-950/60 text-[#C2410C] dark:text-orange-400 font-bold text-sm flex items-center justify-center shrink-0">
                        {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#1F2937] dark:text-white truncate">
                        {user.name || (locale === "id" ? "Pengguna" : "User")}
                      </p>
                      <p className="text-[11px] text-[#6B7280] dark:text-gray-400 truncate">
                        {user.email}
                      </p>
                    </div>
                  </div>

                  {/* Dropdown Switchers on Mobile/Small Screen */}
                  <div className="sm:hidden px-4 py-2 border-b border-[#F3F4F6] dark:border-gray-700 flex items-center justify-between">
                    <LanguageSwitcher />
                    <ThemeSwitcher />
                  </div>

                  {/* Dropdown Navigation Actions */}
                  <div className="p-1.5 space-y-0.5">
                    <Link
                      href="/dashboard/profile"
                      onClick={() => setUserDropdownOpen(false)}
                      role="menuitem"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-[#374151] dark:text-gray-200 hover:bg-[#FFF7ED] dark:hover:bg-orange-950/40 hover:text-[#EA580C] dark:hover:text-orange-300 transition-colors group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-[#F3F4F6] dark:bg-gray-700 group-hover:bg-[#FFEDD5] dark:group-hover:bg-orange-950/60 flex items-center justify-center text-[#6B7280] dark:text-gray-400 group-hover:text-[#EA580C] dark:group-hover:text-orange-300 transition-colors shrink-0">
                        <User size={15} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="font-semibold block">{dict.nav.profile}</span>
                        <span className="text-[10px] text-[#9CA3AF] dark:text-gray-400 group-hover:text-[#EA580C]/80 block truncate">
                          {locale === "id" ? "Kelola identitas, foto & sandi" : "Manage identity, photo & password"}
                        </span>
                      </div>
                    </Link>
                  </div>

                  {/* Divider */}
                  <div className="border-t border-[#F3F4F6] dark:border-gray-700 my-1" />

                  {/* Logout Button */}
                  <div className="p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        handleLogout();
                      }}
                      disabled={isLoggingOut}
                      role="menuitem"
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {isLoggingOut ? (
                        <>
                          <Loader2 size={16} className="animate-spin text-red-600 dark:text-red-400" />
                          <span>{dict.common.loggingOut}</span>
                        </>
                      ) : (
                        <>
                          <LogOut size={16} />
                          <span>{dict.common.logout}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
