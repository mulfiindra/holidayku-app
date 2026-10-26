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

export default function AdminOverviewPage() {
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
        setError(json.message || "Gagal memuat ringkasan aplikasi.");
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
        <p className="text-sm font-medium">Memuat data ringkasan aplikasi...</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center max-w-lg mx-auto mt-12">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-rose-900 mb-1">Gagal Memuat Data</h3>
        <p className="text-sm text-rose-700 mb-4">{error}</p>
        <button
          onClick={fetchOverview}
          className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-xl text-sm font-semibold hover:bg-rose-700 transition"
        >
          <RefreshCw className="w-4 h-4" /> Coba Lagi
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
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-white backdrop-blur-md mb-3 border border-white/20">
            <ShieldCheck className="w-3.5 h-3.5" /> Portal Administrasi Global
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            Selamat Datang di Admin Aplikasi Holidayku
          </h1>
          <p className="mt-2 text-sm text-emerald-100/90 leading-relaxed">
            Pusat kendali aplikasi untuk memantau data pengguna, seluruh perjalanan, data referensi global (Data Master), serta log aktivitas keamanan sistem.
          </p>
        </div>
        <div className="absolute -right-8 -bottom-10 opacity-10 pointer-events-none">
          <ShieldCheck className="w-80 h-80" />
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-800">Ringkasan Metrik Global</h2>
          <button
            onClick={fetchOverview}
            disabled={loading}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D7A5F] hover:text-[#0A5C47] transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5 md:gap-4">
          {/* Card 1: Total Users */}
          <div className="bg-white p-4 rounded-2xl border border-[#EFEAE2] shadow-sm hover:shadow-md transition">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2.5">
              <Users className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">Total Akun</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{metrics.totalUsers}</p>
            <span className="text-[11px] text-slate-400">Pengguna terdaftar</span>
          </div>

          {/* Card 2: Total Trips */}
          <div className="bg-white p-4 rounded-2xl border border-[#EFEAE2] shadow-sm hover:shadow-md transition">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2.5">
              <Compass className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">Total Perjalanan</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{metrics.totalTrips}</p>
            <span className="text-[11px] text-slate-400">Seluruh perjalanan</span>
          </div>

          {/* Card 3: Total Members */}
          <div className="bg-white p-4 rounded-2xl border border-[#EFEAE2] shadow-sm hover:shadow-md transition">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-2.5">
              <Users className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">Total Anggota</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{metrics.totalMembers}</p>
            <span className="text-[11px] text-slate-400">Partisipan trip</span>
          </div>

          {/* Card 4: Upcoming Trips */}
          <div className="bg-white p-4 rounded-2xl border border-[#EFEAE2] shadow-sm hover:shadow-md transition">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-2.5">
              <Calendar className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">Akan Datang</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{metrics.upcomingTrips}</p>
            <span className="text-[11px] text-slate-400">Trip terjadwal</span>
          </div>

          {/* Card 5: Ongoing Trips */}
          <div className="bg-white p-4 rounded-2xl border border-[#EFEAE2] shadow-sm hover:shadow-md transition">
            <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-2.5">
              <Clock className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">Berlangsung</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{metrics.ongoingTrips}</p>
            <span className="text-[11px] text-slate-400">Sedang jalan</span>
          </div>

          {/* Card 6: Completed Trips */}
          <div className="bg-white p-4 rounded-2xl border border-[#EFEAE2] shadow-sm hover:shadow-md transition">
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mb-2.5">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">Selesai</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{metrics.completedTrips}</p>
            <span className="text-[11px] text-slate-400">Riwayat trip</span>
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
                Manajemen Pengguna
              </h3>
              <p className="text-xs text-slate-500">Lihat seluruh akun dan riwayat registrasi</p>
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
                Data Master Global
              </h3>
              <p className="text-xs text-slate-500">Kelola kategori budget & jenis transportasi</p>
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
                Monitoring Trip
              </h3>
              <p className="text-xs text-slate-500">Pantau perjalanan secara read-only</p>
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
              <h3 className="text-sm font-bold text-slate-900">Pendaftaran Akun Terbaru</h3>
            </div>
            <Link
              href="/admin/users"
              className="text-xs font-semibold text-[#0D7A5F] hover:underline flex items-center gap-1"
            >
              Lihat Semua <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {!data?.recentUsers || data.recentUsers.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">Belum ada akun terdaftar.</p>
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
                      {u.role === "app_admin" ? "Admin Aplikasi" : "User"}
                    </span>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {new Date(u.created_at).toLocaleDateString("id-ID", {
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
              <h3 className="text-sm font-bold text-slate-900">Perjalanan Terbaru</h3>
            </div>
            <Link
              href="/admin/trips"
              className="text-xs font-semibold text-[#0D7A5F] hover:underline flex items-center gap-1"
            >
              Lihat Semua <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {!data?.recentTrips || data.recentTrips.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">Belum ada perjalanan dibuat.</p>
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
                        {t.destination} • Pemilik: {t.owner_name || "Tidak diketahui"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700">
                      {t.trip_type === "solo" ? "Solo" : "Group"} • {t.member_count} Anggota
                    </span>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {new Date(t.start_date).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                      })}{" "}
                      -{" "}
                      {new Date(t.end_date).toLocaleDateString("id-ID", {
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
            <h3 className="text-sm font-bold text-slate-900">Log Aktivitas Sistem Terkini</h3>
          </div>
          <Link
            href="/admin/activity-logs"
            className="text-xs font-semibold text-[#0D7A5F] hover:underline flex items-center gap-1"
          >
            Lihat Semua Log <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100 mt-2">
          {!data?.recentLogs || data.recentLogs.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">Belum ada log aktivitas tercatat.</p>
          ) : (
            data.recentLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#0D7A5F]" />
                  <span className="font-semibold text-slate-800 font-mono text-[11px]">
                    {log.action}
                  </span>
                  <span className="text-slate-400">• oleh {log.actor_email || "Sistem"}</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  {new Date(log.created_at).toLocaleString("id-ID", {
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
