/* eslint-disable @next/next/no-img-element */
"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Database,
  Compass,
  Activity,
  Settings,
  LogOut,
  Menu,
  X,
  User,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  Loader2,
} from "lucide-react";
import type { AuthUser } from "@/lib/auth";
import { useLocale } from "@/context/LocaleContext";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

interface AdminShellProps {
  user: AuthUser;
  children: React.ReactNode;
}

export default function AdminShell({ user, children }: AdminShellProps) {
  const pathname = usePathname();
  const { locale, dict } = useLocale();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const navItems = useMemo(
    () => [
      {
        name: dict.admin?.dashboardOverview || (locale === "id" ? "Dashboard Overview" : "Dashboard Overview"),
        href: "/admin",
        icon: LayoutDashboard,
        exact: true,
      },
      {
        name: dict.admin?.userManagement || (locale === "id" ? "Manajemen Pengguna" : "User Management"),
        href: "/admin/users",
        icon: Users,
      },
      {
        name: dict.admin?.masterData || (locale === "id" ? "Data Master" : "Master Data"),
        href: "/admin/master-data",
        icon: Database,
      },
      {
        name: dict.admin?.tripMonitoring || (locale === "id" ? "Monitoring Trip" : "Trip Monitoring"),
        href: "/admin/trips",
        icon: Compass,
      },
      {
        name: dict.admin?.activityLogs || (locale === "id" ? "Log Aktivitas" : "Activity Logs"),
        href: "/admin/activity-logs",
        icon: Activity,
      },
      {
        name: dict.admin?.appSettings || (locale === "id" ? "Pengaturan Aplikasi" : "Application Settings"),
        href: "/admin/settings",
        icon: Settings,
      },
      // {
      //   name: dict.nav.profile,
      //   href: "/admin/profile",
      //   icon: User,
      // },
    ],
    [dict, locale]
  );

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setUserDropdownOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setUserDropdownOpen(false);
      }
    }

    if (userDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [userDropdownOpen]);

  // Close mobile menu on path change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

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
      window.location.replace("/login");
    }
  };

  const currentNav =
    navItems.find((item) =>
      item.exact ? pathname === item.href : pathname.startsWith(item.href)
    ) || navItems[0];

  return (
    <div className="min-h-screen bg-[#FFFDF9] dark:bg-gray-950 flex flex-col md:flex-row text-slate-900 dark:text-gray-100 font-sans transition-colors duration-200">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-72 flex-col bg-white dark:bg-gray-900 border-r border-[#EFEAE2] dark:border-gray-800 shrink-0 sticky top-0 h-screen z-20 shadow-[2px_0_12px_rgba(0,0,0,0.02)] transition-colors">
        {/* Logo & App Admin Badge */}
        <div className="p-6 border-b border-[#F4EFEA] dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#0D7A5F] to-[#12A07D] flex items-center justify-center text-white shadow-md shadow-[#0D7A5F]/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-extrabold text-xl tracking-tight text-slate-900 dark:text-white">
                Holiday<span className="text-[#0D7A5F] dark:text-emerald-400">ku</span>
              </h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-[#E8F5F1] dark:bg-emerald-950/60 text-[#0D7A5F] dark:text-emerald-300 border border-[#0D7A5F]/20 dark:border-emerald-800">
                  {locale === "id" ? "Admin Aplikasi" : "App Admin"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-400 dark:text-gray-500 uppercase">
            {locale === "id" ? "Menu Administrasi" : "Administration Menu"}
          </div>
          {navItems.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? "bg-[#0D7A5F] text-white shadow-sm shadow-[#0D7A5F]/25 font-semibold"
                    : "text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:bg-[#F8F5F0] dark:hover:bg-gray-800"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? "text-white" : "text-slate-500 dark:text-gray-400"
                    }`}
                  />
                  <span>{item.name}</span>
                </div>
                {isActive && <ChevronRight className="w-4 h-4 text-white/70" />}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-white dark:bg-gray-900 border-b border-[#EFEAE2] dark:border-gray-800 shadow-sm transition-colors">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#0D7A5F] flex items-center justify-center text-white shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">
              Holiday<span className="text-[#0D7A5F] dark:text-emerald-400">ku</span>
            </span>
            <span className="ml-2 inline-flex items-center px-1.5 py-0.2 rounded text-[9px] font-bold bg-[#E8F5F1] dark:bg-emerald-950/60 text-[#0D7A5F] dark:text-emerald-300">
              Admin
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ThemeSwitcher variant="compact" />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-slate-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-gray-800 cursor-pointer"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-sm flex">
          <div className="w-4/5 max-w-sm bg-white dark:bg-gray-900 h-full flex flex-col p-5 shadow-xl border-r border-[#EFEAE2] dark:border-gray-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-6 h-6 text-[#0D7A5F] dark:text-emerald-400" />
                <span className="font-bold text-slate-800 dark:text-white">
                  {locale === "id" ? "Admin Aplikasi" : "App Admin"}
                </span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-gray-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile Switchers */}
            <div className="py-3 border-b border-slate-100 dark:border-gray-800 flex items-center justify-between">
              <LanguageSwitcher />
              <ThemeSwitcher />
            </div>

            <nav className="flex-1 py-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const isActive = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                      isActive
                        ? "bg-[#0D7A5F] text-white font-semibold"
                        : "text-slate-600 dark:text-gray-400 hover:bg-slate-50 dark:hover:bg-gray-800"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-slate-100 dark:border-gray-800">
              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-900/50 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{isLoggingOut ? dict.common.loggingOut : dict.common.logout}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Top Header Bar */}
        <header className="hidden md:flex items-center justify-between px-8 py-4 bg-white dark:bg-gray-900 border-b border-[#EFEAE2] dark:border-gray-800 sticky top-0 z-10 shadow-xs transition-colors">
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-white">
              {currentNav.name}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {/* Global Theme & Language Switchers */}
            <LanguageSwitcher />
            <ThemeSwitcher />

            {/* Admin Session Badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E8F5F1] dark:bg-emerald-950/40 text-[#0D7A5F] dark:text-emerald-300 border border-[#0D7A5F]/20 dark:border-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0D7A5F] dark:bg-emerald-400 animate-pulse" />
              <span>{locale === "id" ? "Sesi Aktif" : "Active Session"}</span>
            </div>

            {/* Admin Profile Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                aria-expanded={userDropdownOpen}
                aria-haspopup="true"
                className={`flex items-center gap-2.5 p-1.5 pr-2.5 rounded-xl border transition-all cursor-pointer ${
                  userDropdownOpen
                    ? "bg-[#E8F5F1] dark:bg-emerald-950/40 border-[#0D7A5F]/40 dark:border-emerald-700 shadow-xs"
                    : "border-transparent hover:bg-slate-50 dark:hover:bg-gray-800 hover:border-slate-200 dark:hover:border-gray-700"
                }`}
                title="Buka Menu Pengguna"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name || "Foto Profil"}
                    className="w-7 h-7 rounded-full object-cover shrink-0 border border-[#0D7A5F]/30"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#E8F5F1] dark:bg-emerald-950/60 text-[#0D7A5F] dark:text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0 border border-[#0D7A5F]/20 dark:border-emerald-800">
                    {user.name ? user.name.charAt(0).toUpperCase() : "A"}
                  </div>
                )}
                <span className="text-xs font-bold text-slate-800 dark:text-gray-200 max-w-[140px] truncate text-left">
                  {user.name || (locale === "id" ? "Admin Aplikasi" : "App Admin")}
                </span>
                <ChevronDown
                  size={14}
                  className={`text-slate-400 dark:text-gray-500 transition-transform duration-200 ${
                    userDropdownOpen ? "rotate-180 text-[#0D7A5F] dark:text-emerald-400" : ""
                  }`}
                />
              </button>

              {/* Dropdown Menu Panel */}
              {userDropdownOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-[#EFEAE2] dark:border-gray-700 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                >
                  {/* User Profile Summary Header */}
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-gray-700 flex items-center gap-3">
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.name || "Foto Profil"}
                        className="w-10 h-10 rounded-full object-cover shrink-0 border border-[#0D7A5F]/30"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#E8F5F1] dark:bg-emerald-950/60 text-[#0D7A5F] dark:text-emerald-300 font-bold text-sm flex items-center justify-center shrink-0 border border-[#0D7A5F]/20 dark:border-emerald-800">
                        {user.name ? user.name.charAt(0).toUpperCase() : "A"}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {user.name || (locale === "id" ? "Admin Aplikasi" : "App Admin")}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-gray-400 truncate">
                        {user.email}
                      </p>
                    </div>
                  </div>

                  {/* Dropdown Navigation Actions */}
                  <div className="p-1.5 space-y-0.5">
                    <Link
                      href="/admin/profile"
                      onClick={() => setUserDropdownOpen(false)}
                      role="menuitem"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 dark:text-gray-200 hover:bg-[#E8F5F1] dark:hover:bg-emerald-950/40 hover:text-[#0D7A5F] dark:hover:text-emerald-300 transition-colors group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-gray-700 group-hover:bg-[#0D7A5F]/15 flex items-center justify-center text-slate-500 dark:text-gray-400 group-hover:text-[#0D7A5F] dark:group-hover:text-emerald-300 transition-colors shrink-0">
                        <User size={15} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="font-semibold block">{dict.nav.profile}</span>
                        <span className="text-[10px] text-slate-400 dark:text-gray-400 group-hover:text-[#0D7A5F]/80 block truncate">
                          {locale === "id" ? "Kelola identitas, foto & sandi" : "Manage identity, photo & password"}
                        </span>
                      </div>
                    </Link>
                  </div>

                  {/* Divider */}
                  <div className="border-t border-slate-100 dark:border-gray-700 my-1" />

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
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {isLoggingOut ? (
                        <>
                          <Loader2 size={15} className="animate-spin text-rose-600 dark:text-rose-400" />
                          <span>{dict.common.loggingOut}</span>
                        </>
                      ) : (
                        <>
                          <LogOut size={15} className="text-rose-600 dark:text-rose-400" />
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

        {/* Page Body */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
