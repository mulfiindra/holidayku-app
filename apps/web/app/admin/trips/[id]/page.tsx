"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Compass,
  MapPin,
  Calendar,
  Users,
  ShieldAlert,
  Wallet,
  Plane,
  Clock,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ListChecks,
  User,
} from "lucide-react";
import type { AdminTripDetail } from "@/lib/admin-api";

export default function AdminTripDetailPage() {
  const params = useParams();
  const tripId = params.id as string;

  const [trip, setTrip] = useState<AdminTripDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"members" | "itinerary" | "transport" | "budget">("members");

  useEffect(() => {
    const fetchTripDetail = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/admin/trips/${tripId}`, { cache: "no-store" });
        const json = await res.json();
        if (res.ok && json.status === "success") {
          setTrip(json.data);
        } else {
          setError(json.message || "Gagal memuat detail perjalanan.");
        }
      } catch (err) {
        console.error("[Fetch Trip Detail Error]", err);
        setError("Gagal terhubung ke server backend API.");
      } finally {
        setLoading(false);
      }
    };

    if (tripId) {
      fetchTripDetail();
    }
  }, [tripId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#0D7A5F] mb-3" />
        <p className="text-sm font-medium">Memuat data detail perjalanan...</p>
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center max-w-lg mx-auto mt-12">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-rose-900 mb-1">Gagal Memuat Detail Perjalanan</h3>
        <p className="text-sm text-rose-700 mb-4">{error || "Perjalanan tidak ditemukan."}</p>
        <Link
          href="/admin/trips"
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Perjalanan
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back button */}
      <div>
        <Link
          href="/admin/trips"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Monitoring Perjalanan
        </Link>
      </div>

      {/* Read-Only Banner Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Mode Monitoring Sistem (Read-Only)</span>: Seluruh data di halaman ini ditampilkan hanya untuk keperluan pemantauan dan audit aplikasi. Segala modifikasi, pengeditan anggota, penambahan jadwal, transportasi, dan budget merupakan tanggung jawab pemilik perjalanan melalui dashboard Admin Trip masing-masing.
        </div>
      </div>

      {/* Trip Header Card */}
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#EFEAE2] shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-800 border border-slate-200">
                {trip.trip_code}
              </span>
              <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-emerald-50 text-[#0D7A5F] capitalize">
                {trip.trip_type === "solo" ? "Solo Trip" : "Group Trip"}
              </span>
              {trip.status === "upcoming" ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                  Akan Datang
                </span>
              ) : trip.status === "ongoing" ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700">
                  Berlangsung
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                  Selesai
                </span>
              )}
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
              {trip.trip_name}
            </h1>
            <p className="text-sm text-slate-500 flex items-center gap-1.5 mt-1.5">
              <MapPin className="w-4 h-4 text-[#0D7A5F]" />
              {trip.destination}
            </p>
          </div>

          {/* Owner details pill */}
          <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EFEAE2] min-w-[240px]">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Pemilik Perjalanan
            </p>
            <p className="text-sm font-bold text-slate-900">{trip.owner_name || "Tidak diketahui"}</p>
            <p className="text-xs text-slate-500 font-mono">{trip.owner_email || "-"}</p>
          </div>
        </div>

        {/* Date and Description Info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Periode Perjalanan</p>
              <p className="text-xs font-bold text-slate-800">
                {new Date(trip.start_date).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}{" "}
                -{" "}
                {new Date(trip.end_date).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Jumlah Anggota</p>
              <p className="text-xs font-bold text-slate-800">
                {trip.members?.length || 0} orang terdaftar
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <ListChecks className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Item Checklist</p>
              <p className="text-xs font-bold text-slate-800">
                {trip.totalChecklists} item dibuat
              </p>
            </div>
          </div>
        </div>

        {trip.description && (
          <div className="pt-2 text-xs text-slate-600 bg-[#FAF8F5] p-3 rounded-xl border border-[#EFEAE2]">
            <span className="font-semibold text-slate-800">Deskripsi:</span> {trip.description}
          </div>
        )}
      </div>

      {/* Tabs Switcher for Related Data */}
      <div className="flex border-b border-[#EFEAE2] gap-6 text-sm font-bold">
        <button
          onClick={() => setActiveTab("members")}
          className={`pb-3 flex items-center gap-2 transition relative ${
            activeTab === "members"
              ? "text-[#0D7A5F]"
              : "text-slate-400 hover:text-slate-700"
          }`}
        >
          <Users className="w-4 h-4" />
          Daftar Anggota ({trip.members?.length || 0})
          {activeTab === "members" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0D7A5F] rounded-t-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab("itinerary")}
          className={`pb-3 flex items-center gap-2 transition relative ${
            activeTab === "itinerary"
              ? "text-[#0D7A5F]"
              : "text-slate-400 hover:text-slate-700"
          }`}
        >
          <Calendar className="w-4 h-4" />
          Agenda / Itinerary ({trip.itineraries?.length || 0})
          {activeTab === "itinerary" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0D7A5F] rounded-t-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab("transport")}
          className={`pb-3 flex items-center gap-2 transition relative ${
            activeTab === "transport"
              ? "text-[#0D7A5F]"
              : "text-slate-400 hover:text-slate-700"
          }`}
        >
          <Plane className="w-4 h-4" />
          Transportasi ({trip.transportations?.length || 0})
          {activeTab === "transport" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0D7A5F] rounded-t-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab("budget")}
          className={`pb-3 flex items-center gap-2 transition relative ${
            activeTab === "budget"
              ? "text-[#0D7A5F]"
              : "text-slate-400 hover:text-slate-700"
          }`}
        >
          <Wallet className="w-4 h-4" />
          Kategori Budget ({trip.budgetCategories?.length || 0})
          {activeTab === "budget" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0D7A5F] rounded-t-full" />
          )}
        </button>
      </div>

      {/* Tab: Members Table */}
      {activeTab === "members" && (
        <div className="bg-white rounded-2xl border border-[#EFEAE2] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="bg-[#FAF8F5] border-b border-[#EFEAE2] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Nama Anggota</th>
                  <th className="py-3 px-4">Kode Member (Access Code)</th>
                  <th className="py-3 px-4">Peran di Trip</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Tanggal Bergabung</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE2]">
                {trip.members?.map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAF8F5]/60 transition">
                    <td className="py-3 px-4 font-semibold text-slate-900">{m.name}</td>
                    <td className="py-3 px-4 font-mono text-xs font-bold text-slate-600">
                      {m.member_code || "-"}
                    </td>
                    <td className="py-3 px-4">
                      {m.role === "admin" ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          Admin Trip
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600">
                          Member
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {m.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 text-xs">
                      {new Date(m.joined_at || m.created_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Itinerary Table */}
      {activeTab === "itinerary" && (
        <div className="bg-white rounded-2xl border border-[#EFEAE2] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="bg-[#FAF8F5] border-b border-[#EFEAE2] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Tanggal & Waktu</th>
                  <th className="py-3 px-4">Aktivitas / Kegiatan</th>
                  <th className="py-3 px-4">Lokasi</th>
                  <th className="py-3 px-4">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE2]">
                {!trip.itineraries || trip.itineraries.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      Belum ada agenda itinerary yang ditambahkan oleh pemilik perjalanan.
                    </td>
                  </tr>
                ) : (
                  trip.itineraries.map((it) => (
                    <tr key={it.id} className="hover:bg-[#FAF8F5]/60 transition">
                      <td className="py-3 px-4 text-slate-600 font-medium whitespace-nowrap">
                        {it.date ? new Date(it.date).toLocaleDateString("id-ID") : "-"}
                        {it.time && <span className="ml-2 font-mono text-xs text-slate-400">({it.time})</span>}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">{it.activity}</td>
                      <td className="py-3 px-4 text-slate-600">{it.location || "-"}</td>
                      <td className="py-3 px-4 text-slate-500 text-xs">{it.description || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Transportation Table */}
      {activeTab === "transport" && (
        <div className="bg-white rounded-2xl border border-[#EFEAE2] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="bg-[#FAF8F5] border-b border-[#EFEAE2] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Moda & Penyedia</th>
                  <th className="py-3 px-4">Rute (Asal - Tujuan)</th>
                  <th className="py-3 px-4">Waktu Keberangkatan</th>
                  <th className="py-3 px-4">Waktu Kedatangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE2]">
                {!trip.transportations || trip.transportations.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      Belum ada catatan transportasi yang ditambahkan.
                    </td>
                  </tr>
                ) : (
                  trip.transportations.map((tr) => (
                    <tr key={tr.id} className="hover:bg-[#FAF8F5]/60 transition">
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900">{tr.type}</span>
                        {tr.provider && <p className="text-xs text-slate-500">{tr.provider}</p>}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {tr.departure || "?"} → {tr.destination || "?"}
                      </td>
                      <td className="py-3 px-4 text-slate-600 text-xs">
                        {tr.departure_time ? new Date(tr.departure_time).toLocaleString("id-ID") : "-"}
                      </td>
                      <td className="py-3 px-4 text-slate-600 text-xs">
                        {tr.arrival_time ? new Date(tr.arrival_time).toLocaleString("id-ID") : "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Budget Categories Table */}
      {activeTab === "budget" && (
        <div className="bg-white rounded-2xl border border-[#EFEAE2] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="bg-[#FAF8F5] border-b border-[#EFEAE2] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Kategori Budget</th>
                  <th className="py-3 px-4 text-right">Alokasi Acuan (Per Member)</th>
                  <th className="py-3 px-4 text-right">Total Terpakai (Semua Pengeluaran)</th>
                  <th className="py-3 px-4">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE2]">
                {!trip.budgetCategories || trip.budgetCategories.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      Belum ada alokasi kategori budget pada perjalanan ini.
                    </td>
                  </tr>
                ) : (
                  trip.budgetCategories.map((bc) => (
                    <tr key={bc.id} className="hover:bg-[#FAF8F5]/60 transition">
                      <td className="py-3 px-4 font-bold text-slate-900">{bc.name}</td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800">
                        Rp {Number(bc.allocated_amount || 0).toLocaleString("id-ID")}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-[#0D7A5F]">
                        Rp {Number(bc.spent_amount || 0).toLocaleString("id-ID")}
                      </td>
                      <td className="py-3 px-4 text-slate-500 text-xs">{bc.notes || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
