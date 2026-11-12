"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Compass,
  Calendar,
  Clock,
  ShieldCheck,
  Activity,
  ArrowRight,
  Database,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { AdminOverviewData } from "@/lib/admin-api";
import { useLocale } from "@/context/LocaleContext";

export default function AdminOverviewPage() {
  const { locale, dict, formatDate } = useLocale();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const json = await res.json();
      if (res.ok && json.status === "success") {
        setData(json.data);
      } else {
        setError(json.message || dict.admin.loadingOverview);
      }
    } catch (err) {
      console.error("[Admin Overview Fetch Error]", err);
      setError("Gagal terhubung ke server backend API.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#0D7A5F] mb-3" />
        <p className="text-sm font-medium">{dict.admin.loadingOverview}</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center max-w-lg mx-auto mt-12">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-rose-900 mb-1">{dict.admin.loadFailed}</h3>
        <p className="text-sm text-rose-700 mb-4">{error}</p>
        <button
          onClick={fetchOverview}
          className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-xl text-sm font-semibold hover:bg-rose-700 transition cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" /> {dict.admin.tryAgain}
        </button>
      </div>
    );
  }

  const metrics = data?.metrics || {
    totalUsers: 0,
    totalTrips: 0,
    totalMembers: 0,
    upcomingTrips: 0,
    ongoingTrips: 0,
    completedTrips: 0,
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#0D7A5F] via-[#0A5C47] to-[#084837] rounded-3xl p-6 md:p-8 text-white shadow-xl shadow-[#0D7A5F]/15">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white backdrop-blur-md mb-3 border border-white/30">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
            <span className="text-white font-medium">{dict.admin.globalAdminPortal}</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
            {dict.admin.welcomeAdmin}
          </h1>
          <p className="mt-2 text-sm text-emerald-100 leading-relaxed">
            {dict.admin.overviewSubtitle}
          </p>
        </div>
        <div className="absolute -right-8 -bottom-10 opacity-10 pointer-events-none text-white">
          <ShieldCheck className="w-80 h-80" />
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-800 dark:text-gray-100">{dict.admin.globalMetrics}</h2>
          <button
            onClick={fetchOverview}
            disabled={loading}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D7A5F] hover:text-[#0A5C47] dark:text-emerald-400 dark:hover:text-emerald-300 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> {dict.admin.refresh}
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5 md:gap-4">
          {/* Card 1: Total Users */}
          <div className="bg-white p-4 rounded-2xl border border-[#EFEAE2] shadow-sm hover:shadow-md transition">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2.5">
              <Users className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">{dict.admin.totalAccounts}</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{metrics.totalUsers}</p>
            <span className="text-[11px] text-slate-400">{dict.admin.registeredUsers}</span>
          </div>

          {/* Card 2: Total Trips */}
          <div className="bg-white p-4 rounded-2xl border border-[#EFEAE2] shadow-sm hover:shadow-md transition">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2.5">
              <Compass className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">{dict.admin.totalTrips}</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{metrics.totalTrips}</p>
            <span className="text-[11px] text-slate-400">{dict.admin.allTrips}</span>
          </div>

          {/* Card 3: Total Members */}
          <div className="bg-white p-4 rounded-2xl border border-[#EFEAE2] shadow-sm hover:shadow-md transition">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-2.5">
              <Users className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">{dict.admin.totalMembers}</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{metrics.totalMembers}</p>
            <span className="text-[11px] text-slate-400">{dict.admin.tripParticipants}</span>
          </div>

          {/* Card 4: Upcoming Trips */}
          <div className="bg-white p-4 rounded-2xl border border-[#EFEAE2] shadow-sm hover:shadow-md transition">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-2.5">
              <Calendar className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">{dict.admin.upcomingTrips}</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{metrics.upcomingTrips}</p>
            <span className="text-[11px] text-slate-400">{dict.admin.scheduledTrips}</span>
          </div>

          {/* Card 5: Ongoing Trips */}
          <div className="bg-white p-4 rounded-2xl border border-[#EFEAE2] shadow-sm hover:shadow-md transition">
            <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-2.5">
              <Clock className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">{dict.admin.ongoingTrips}</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{metrics.ongoingTrips}</p>
            <span className="text-[11px] text-slate-400">{dict.admin.activeTrips}</span>
          </div>

          {/* Card 6: Completed Trips */}
          <div className="bg-white p-4 rounded-2xl border border-[#EFEAE2] shadow-sm hover:shadow-md transition">
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mb-2.5">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">{dict.admin.completedTrips}</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{metrics.completedTrips}</p>
            <span className="text-[11px] text-slate-400">{dict.admin.tripHistory}</span>
          </div>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/admin/users"
          className="group p-5 bg-white rounded-2xl border border-[#EFEAE2] shadow-sm hover:border-[#0D7A5F] hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-105 transition">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#0D7A5F] transition">
                {dict.admin.userManagement}
              </h3>
              <p className="text-xs text-slate-500">{dict.admin.viewAllAccounts}</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#0D7A5F] group-hover:translate-x-1 transition" />
        </Link>

        <Link
          href="/admin/master-data"
          className="group p-5 bg-white rounded-2xl border border-[#EFEAE2] shadow-sm hover:border-[#0D7A5F] hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#0D7A5F] flex items-center justify-center group-hover:scale-105 transition">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#0D7A5F] transition">
                {dict.admin.masterData}
              </h3>
              <p className="text-xs text-slate-500">{dict.admin.manageMasterRef}</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#0D7A5F] group-hover:translate-x-1 transition" />
        </Link>

        <Link
          href="/admin/trips"
          className="group p-5 bg-white rounded-2xl border border-[#EFEAE2] shadow-sm hover:border-[#0D7A5F] hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-105 transition">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#0D7A5F] transition">
                {dict.admin.tripMonitoring}
              </h3>
              <p className="text-xs text-slate-500">{dict.admin.monitorTripsReadOnly}</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#0D7A5F] group-hover:translate-x-1 transition" />
        </Link>
      </div>

      {/* Two Column Section: Recent Users & Recent Trips */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Registrations */}
        <div className="bg-white rounded-2xl border border-[#EFEAE2] p-5 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0D7A5F]" />
              <h3 className="text-sm font-bold text-slate-900">{dict.admin.recentUsers}</h3>
            </div>
            <Link
              href="/admin/users"
              className="text-xs font-semibold text-[#0D7A5F] hover:underline flex items-center gap-1"
            >
              {dict.admin.viewAll} <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {!data?.recentUsers || data.recentUsers.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">{dict.admin.noUsersYet}</p>
            ) : (
              data.recentUsers.map((u) => (
                <div key={u.id} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center">
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">{u.name}</p>
                      <p className="text-[11px] text-slate-400">{u.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        u.role === "app_admin"
                          ? "bg-purple-50 text-purple-700 border border-purple-200"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {u.role === "app_admin" ? dict.admin.roleAdmin : dict.admin.roleUser}
                    </span>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {formatDate(u.created_at, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Trips */}
        <div className="bg-white rounded-2xl border border-[#EFEAE2] p-5 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#0D7A5F]" />
              <h3 className="text-sm font-bold text-slate-900">{dict.admin.recentTrips}</h3>
            </div>
            <Link
              href="/admin/trips"
              className="text-xs font-semibold text-[#0D7A5F] hover:underline flex items-center gap-1"
            >
              {dict.admin.viewAll} <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {!data?.recentTrips || data.recentTrips.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">{dict.admin.noTripsYet}</p>
            ) : (
              data.recentTrips.map((t) => (
                <div key={t.id} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-[#0D7A5F]/10 text-[#0D7A5F] flex items-center justify-center">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">{t.trip_name}</p>
                      <p className="text-[11px] text-slate-400">
                        {t.destination} • {dict.admin.tripCreator}: {t.owner_name || (locale === "id" ? "Tidak diketahui" : "Unknown")}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700">
                      {t.trip_type === "solo" ? dict.admin.tripSolo : dict.admin.tripGroup} • {t.member_count} {dict.admin.membersCount}
                    </span>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {formatDate(t.start_date, {
                        day: "numeric",
                        month: "short",
                      })}{" "}
                      -{" "}
                      {formatDate(t.end_date, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity Logs */}
      <div className="bg-white rounded-2xl border border-[#EFEAE2] p-5 shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#0D7A5F]" />
            <h3 className="text-sm font-bold text-slate-900">{dict.admin.recentActivityLogs}</h3>
          </div>
          <Link
            href="/admin/activity-logs"
            className="text-xs font-semibold text-[#0D7A5F] hover:underline flex items-center gap-1"
          >
            {dict.admin.viewAllLogs} <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100 mt-2">
          {!data?.recentLogs || data.recentLogs.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">{dict.admin.noLogsYet}</p>
          ) : (
            data.recentLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#0D7A5F]" />
                  <span className="font-semibold text-slate-800 font-mono text-[11px]">
                    {log.action}
                  </span>
                  <span className="text-slate-400">• {dict.admin.byActor} {log.actor_email || dict.admin.systemActor}</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  {formatDate(log.created_at, {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
