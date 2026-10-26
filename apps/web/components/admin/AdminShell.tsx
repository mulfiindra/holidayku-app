/* eslint-disable @next/next/no-img-element */
"use client";

import { useState, useEffect, useRef } from "react";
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
import { ToastProvider } from "@/context/ToastContext";

interface AdminShellProps {
  user: AuthUser;
  children: React.ReactNode;
}

const navItems = [
  {
    name: "Dashboard Overview",
    href: "/admin",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    name: "Manajemen Pengguna",
    href: "/admin/users",
    icon: Users,
  },
  {
    name: "Data Master",
    href: "/admin/master-data",
    icon: Database,
  },
  {
    name: "Monitoring Trip",
    href: "/admin/trips",
    icon: Compass,
  },
  {
    name: "Log Aktivitas",
    href: "/admin/activity-logs",
    icon: Activity,
  },
  {
    name: "Pengaturan Aplikasi",
    href: "/admin/settings",
    icon: Settings,
  },
  {
    name: "Profil Saya",
    href: "/admin/profile",
    icon: User,
  },
];

export default function AdminShell({ user, children }: AdminShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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
    <ToastProvider>
      <div className="min-h-screen bg-[#FFFDF9] flex flex-col md:flex-row text-slate-900 font-sans">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex md:w-72 flex-col bg-white border-r border-[#EFEAE2] shrink-0 sticky top-0 h-screen z-20 shadow-[2px_0_12px_rgba(0,0,0,0.02)]">
          {/* Logo & App Admin Badge */}
          <div className="p-6 border-b border-[#F4EFEA]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#0D7A5F] to-[#12A07D] flex items-center justify-center text-white shadow-md shadow-[#0D7A5F]/20">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h1 className="font-extrabold text-xl tracking-tight text-slate-900">
                  Holiday<span className="text-[#0D7A5F]">ku</span>
                </h1>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-[#E8F5F1] text-[#0D7A5F] border border-[#0D7A5F]/20">
                    Admin Aplikasi
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Links (Bottom user card removed per request) */}
          <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
            <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Menu Administrasi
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
                      : "text-slate-600 hover:text-slate-900 hover:bg-[#F8F5F0]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? "text-white" : "text-slate-500"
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
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-white border-b border-[#EFEAE2] shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0D7A5F] flex items-center justify-center text-white shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-slate-900">
                Holiday<span className="text-[#0D7A5F]">ku</span>
              </span>
              <span className="ml-2 inline-flex items-center px-1.5 py-0.2 rounded text-[9px] font-bold bg-[#E8F5F1] text-[#0D7A5F]">
                Admin
              </span>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-sm flex">
            <div className="w-4/5 max-w-sm bg-white h-full flex flex-col p-5 shadow-xl">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6 text-[#0D7A5F]" />
                  <span className="font-bold text-slate-800">Admin Aplikasi</span>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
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
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="pt-4 border-t border-slate-100">
                <Link
                  href="/admin/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition mb-3"
                >
                  <div className="w-9 h-9 rounded-full bg-[#E8F5F1] text-[#0D7A5F] font-bold text-xs flex items-center justify-center shrink-0 border border-[#0D7A5F]/20">
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      user.name ? user.name.charAt(0).toUpperCase() : "A"
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {user.name}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                  </div>
                </Link>

                <button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition"
                >
                  {isLoggingOut ? (
                    <Loader2 className="w-4 h-4 animate-spin text-rose-600" />
                  ) : (
                    <LogOut className="w-4 h-4" />
                  )}
                  <span>Keluar (Logout)</span>
                </button>
              </div>
            </div>
            <div
              className="flex-1"
              onClick={() => setMobileMenuOpen(false)}
            />
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Desktop Top Header Bar with Dropdown Menu */}
          <header className="hidden md:flex items-center justify-between h-16 px-8 bg-white/70 backdrop-blur-md border-b border-[#EFEAE2] sticky top-0 z-10">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <span className="font-semibold text-slate-900">{currentNav.name}</span>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Sistem Aktif
              </span>

              {/* User Avatar & Dropdown Menu */}
              <div className="relative pl-3 border-l border-[#EFEAE2]" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  aria-expanded={userDropdownOpen}
                  aria-haspopup="true"
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                    userDropdownOpen
                      ? "bg-[#E8F5F1] border-[#0D7A5F]/40 shadow-xs"
                      : "bg-[#FAF8F5] border-[#EFEAE2] hover:bg-[#F3EFEA] hover:border-[#DED7CE]"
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
                    <div className="w-7 h-7 rounded-full bg-[#E8F5F1] text-[#0D7A5F] font-bold text-xs flex items-center justify-center shrink-0 border border-[#0D7A5F]/20">
                      {user.name ? user.name.charAt(0).toUpperCase() : "A"}
                    </div>
                  )}
                  <span className="text-xs font-bold text-slate-800 max-w-[140px] truncate text-left">
                    {user.name || "Admin Aplikasi"}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`text-slate-400 transition-transform duration-200 ${
                      userDropdownOpen ? "rotate-180 text-[#0D7A5F]" : ""
                    }`}
                  />
                </button>

                {/* Dropdown Menu Panel */}
                {userDropdownOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-[#EFEAE2] py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                  >
                    {/* User Profile Summary Header */}
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-3">
                      {user.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt={user.name || "Foto Profil"}
                          className="w-10 h-10 rounded-full object-cover shrink-0 border border-[#0D7A5F]/30"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[#E8F5F1] text-[#0D7A5F] font-bold text-sm flex items-center justify-center shrink-0 border border-[#0D7A5F]/20">
                          {user.name ? user.name.charAt(0).toUpperCase() : "A"}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {user.name || "Admin Aplikasi"}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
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
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 hover:bg-[#E8F5F1] hover:text-[#0D7A5F] transition-colors group"
                      >
                        <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-[#0D7A5F]/15 flex items-center justify-center text-slate-500 group-hover:text-[#0D7A5F] transition-colors shrink-0">
                          <User size={15} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="font-semibold block">Profil Saya</span>
                          <span className="text-[10px] text-slate-400 group-hover:text-[#0D7A5F]/80 block truncate">
                            Kelola identitas, foto & sandi
                          </span>
                        </div>
                      </Link>
                    </div>

                    {/* Divider */}
                    <div className="border-t border-slate-100 my-1" />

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
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {isLoggingOut ? (
                          <>
                            <Loader2 size={15} className="animate-spin text-rose-600" />
                            <span>Memproses Logout...</span>
                          </>
                        ) : (
                          <>
                            <LogOut size={15} className="text-rose-600" />
                            <span>Keluar (Logout)</span>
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
    </ToastProvider>
  );
}
