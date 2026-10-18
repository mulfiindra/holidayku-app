/* eslint-disable @next/next/no-img-element */
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MapPin,
  LayoutDashboard,
  PlusCircle,
  Compass,
  Calendar,
  Plane,
  CheckSquare,
  LogOut,
  Menu,
  X,
  User,
  Loader2,
} from "lucide-react";
import type { AuthUser } from "@/lib/auth";

interface DashboardShellProps {
  user: AuthUser;
  children: React.ReactNode;
}

const navItems = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    name: "Create Your Trip",
    href: "/dashboard/create-trip",
    icon: PlusCircle,
  },
  {
    name: "Manage Trip",
    href: "/dashboard/manage-trips",
    icon: Compass,
  },
  {
    name: "Itinerary",
    href: "/dashboard/itinerary",
    icon: Calendar,
  },
  {
    name: "Transportation",
    href: "/dashboard/transportation",
    icon: Plane,
  },
  {
    name: "Checklist",
    href: "/dashboard/checklist",
    icon: CheckSquare,
  },
  {
    name: "Profil Saya",
    href: "/dashboard/profile",
    icon: User,
  },
];

export default function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Handle bfcache & back button after logout
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      // If page was restored from bfcache, verify session status immediately
      if (event.persisted) {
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
    ) || { name: "Dashboard" };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col md:flex-row">
      {/* ── DESKTOP SIDEBAR ──────────────────────────────────────────────── */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-[#E5E7EB] shrink-0 min-h-screen sticky top-0 h-screen">
        {/* Brand Logo */}
        <div className="p-6 border-b border-[#F3F4F6] flex items-center justify-between">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 font-bold text-xl text-[#1F2937]"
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
          <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-[#9CA3AF] uppercase">
            Menu Utama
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
                    ? "bg-[#FFF7ED] text-[#EA580C] font-semibold shadow-2xs"
                    : "text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#1F2937]"
                }`}
              >
                <Icon
                  size={18}
                  className={`shrink-0 ${
                    isActive ? "text-[#F97316]" : "text-[#9CA3AF]"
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

        {/* User Profile & Logout at Bottom */}
        <div className="p-3 border-t border-[#F3F4F6] bg-white">
          <Link
            href="/dashboard/profile"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[#F9FAFB] hover:bg-[#FFF7ED] border border-[#F3F4F6] hover:border-[#FFEDD5] transition-all group cursor-pointer"
            title="Buka Pengaturan Profil"
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name || "Foto Profil"}
                className="w-8 h-8 rounded-full object-cover shrink-0 border border-[#FDBA74]"
              />
            ) : (
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[#FFEDD5] text-[#C2410C] font-bold text-xs shrink-0 group-hover:bg-[#F97316] group-hover:text-white transition-colors">
                {user.name ? user.name.charAt(0).toUpperCase() : "U"}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#1F2937] group-hover:text-[#EA580C] truncate transition-colors">
                {user.name || "Pengguna"}
              </p>
              <p className="text-[11px] text-[#6B7280] truncate">{user.email}</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="w-full mt-2 flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
          >
            {isLoggingOut ? (
              <>
                <Loader2 size={14} className="animate-spin text-red-600" />
                <span>Memproses Logout...</span>
              </>
            ) : (
              <>
                <LogOut size={14} />
                <span>Keluar (Logout)</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* ── MOBILE TOPBAR & DRAWER ────────────────────────────────────────── */}
      <div className="md:hidden sticky top-0 z-40 bg-white border-b border-[#E5E7EB] px-4 py-3 flex items-center justify-between">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 font-bold text-lg text-[#1F2937]"
        >
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-[#F97316] text-white">
            <MapPin size={14} />
          </span>
          <span>
            Holiday<span className="text-[#F97316]">ku</span>
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 text-[#4B5563] hover:bg-[#F3F4F6] rounded-lg transition-colors"
          aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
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
          <div className="relative w-72 max-w-[80vw] bg-white h-full flex flex-col z-10 shadow-xl">
            <div className="p-4 border-b border-[#E5E7EB] flex items-center justify-between">
              <span className="font-bold text-base text-[#1F2937] flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#F97316] text-white flex items-center justify-center text-xs">
                  <MapPin size={12} />
                </span>
                Holiday<span className="text-[#F97316]">ku</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-[#6B7280] hover:text-[#1F2937] rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            {/* Mobile Nav Links */}
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              <p className="px-3 pb-1 text-[10px] font-bold text-[#9CA3AF] uppercase">
                Menu Utama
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
                        ? "bg-[#FFF7ED] text-[#EA580C] font-semibold"
                        : "text-[#4B5563] hover:bg-[#F3F4F6]"
                    }`}
                  >
                    <Icon
                      size={18}
                      className={isActive ? "text-[#F97316]" : "text-[#9CA3AF]"}
                    />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Mobile User & Logout */}
            <div className="p-4 border-t border-[#E5E7EB] bg-[#FAFAFA]">
              <Link
                href="/dashboard/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 mb-3 p-2 rounded-xl hover:bg-[#FFF7ED] transition-colors"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name || "Foto Profil"}
                    className="w-8 h-8 rounded-full object-cover shrink-0 border border-[#FDBA74]"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#FFEDD5] text-[#C2410C] font-bold text-xs flex items-center justify-center shrink-0">
                    {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                  </div>
                )}
                <div className="truncate">
                  <p className="text-xs font-semibold text-[#1F2937] truncate">{user.name}</p>
                  <p className="text-[11px] text-[#6B7280] truncate">{user.email}</p>
                </div>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors"
              >
                {isLoggingOut ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <LogOut size={14} />
                )}
                <span>Keluar (Logout)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MAIN CONTENT AREA ────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="bg-white border-b border-[#E5E7EB] px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-2xs">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-[#1F2937]">
              {currentNav.name}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#FFF7ED] text-[#EA580C] border border-[#FFEDD5]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F97316] animate-pulse" />
              Sesi Aktif
            </span>
            <Link
              href="/dashboard/profile"
              className="hidden sm:flex items-center gap-2 pl-3 border-l border-[#E5E7EB] hover:text-[#F97316] transition-colors cursor-pointer group"
              title="Buka Pengaturan Profil"
            >
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name || "Foto Profil"}
                  className="w-7 h-7 rounded-full object-cover shrink-0 border border-[#E5E7EB] group-hover:border-[#F97316]"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-[#F3F4F6] group-hover:bg-[#FFF7ED] flex items-center justify-center text-[#4B5563] group-hover:text-[#EA580C] text-xs font-semibold transition-colors">
                  <User size={14} />
                </div>
              )}
              <span className="text-xs font-medium text-[#374151] group-hover:text-[#F97316] max-w-[140px] truncate transition-colors">
                {user.name || user.email}
              </span>
            </Link>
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
