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
import { useLocale } from "@/context/LocaleContext";

export default function AdminTripDetailPage() {
  const { locale, dict, formatDate, formatCurrency } = useLocale();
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
          setError(json.message || (locale === "en" ? "Failed to load trip details." : "Gagal memuat detail perjalanan."));
        }
      } catch (err) {
        console.error("[Fetch Trip Detail Error]", err);
        setError(locale === "en" ? "Failed to connect to API server." : "Gagal terhubung ke server backend API.");
      } finally {
        setLoading(false);
      }
    };

    if (tripId) {
      fetchTripDetail();
    }
  }, [tripId, locale]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#0D7A5F] mb-3" />
        <p className="text-sm font-medium">
          {locale === "en" ? "Loading trip details..." : "Memuat data detail perjalanan..."}
        </p>
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center max-w-lg mx-auto mt-12">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-rose-900 mb-1">
          {locale === "en" ? "Failed to Load Trip Details" : "Gagal Memuat Detail Perjalanan"}
        </h3>
        <p className="text-sm text-rose-700 mb-4">
          {error || (locale === "en" ? "Trip not found." : "Perjalanan tidak ditemukan.")}
        </p>
        <Link
          href="/admin/trips"
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition"
        >
          <ArrowLeft className="w-4 h-4" /> {dict.admin.backToTrips}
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
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition"
        >
          <ArrowLeft className="w-4 h-4" /> {dict.admin.backToTrips}
        </Link>
      </div>

      {/* Read-Only Banner Notice */}
      <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 rounded-2xl p-4 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">
            {locale === "en" ? "System Monitoring Mode (Read-Only)" : "Mode Monitoring Sistem (Read-Only)"}
          </span>
          : {dict.admin.adminOversightNotice}
        </div>
      </div>

      {/* Trip Header Card */}
      <div className="bg-white dark:bg-gray-900 rounded-3xl p-6 md:p-8 border border-[#EFEAE2] dark:border-gray-800 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-gray-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-gray-800 text-slate-800 dark:text-gray-200 border border-slate-200 dark:border-gray-700">
                {trip.trip_code}
              </span>
              <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-[#0D7A5F] dark:text-emerald-300 capitalize">
                {trip.trip_type === "solo" ? "Solo Trip" : "Group Trip"}
              </span>
              {trip.status === "upcoming" ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40">
                  {dict.admin.filterTripUpcoming}
                </span>
              ) : trip.status === "ongoing" ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800/40">
                  {dict.admin.filterTripOngoing}
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-300 border border-slate-200 dark:border-gray-700">
                  {dict.admin.filterTripCompleted}
                </span>
              )}
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {trip.trip_name}
            </h1>
            <p className="text-sm text-slate-500 dark:text-gray-400 flex items-center gap-1.5 mt-1.5">
              <MapPin className="w-4 h-4 text-[#0D7A5F]" />
              {trip.destination}
            </p>
          </div>

          {/* Owner details pill */}
          <div className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-gray-800/60 border border-[#EFEAE2] dark:border-gray-700 min-w-[240px]">
            <p className="text-[11px] font-bold text-slate-400 dark:text-gray-400 uppercase tracking-wider mb-1">
              {dict.admin.ownerLabel}
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {trip.owner_name || (locale === "en" ? "Unknown" : "Tidak diketahui")}
            </p>
            <p className="text-xs text-slate-500 dark:text-gray-400 font-mono">{trip.owner_email || "-"}</p>
          </div>
        </div>

        {/* Date and Description Info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-100 dark:border-blue-800/40">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] text-slate-400 dark:text-gray-400">{dict.admin.tripPeriod}</p>
              <p className="text-xs font-bold text-slate-800 dark:text-gray-100">
                {formatDate(trip.start_date, { day: "numeric", month: "short", year: "numeric" })}{" "}
                -{" "}
                {formatDate(trip.end_date, { day: "numeric", month: "short", year: "numeric" })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-100 dark:border-purple-800/40">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] text-slate-400 dark:text-gray-400">{dict.admin.colParticipants}</p>
              <p className="text-xs font-bold text-slate-800 dark:text-gray-100">
                {trip.members?.length || 0} {dict.admin.registeredMembersCount}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 flex items-center justify-center border border-teal-100 dark:border-teal-800/40">
              <ListChecks className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] text-slate-400 dark:text-gray-400">{dict.nav.checklist || "Checklist"}</p>
              <p className="text-xs font-bold text-slate-800 dark:text-gray-100">
                {trip.totalChecklists} {dict.admin.createdItemsCount}
              </p>
            </div>
          </div>
        </div>

        {trip.description && (
          <div className="pt-2 text-xs text-slate-600 dark:text-gray-300 bg-[#FAF8F5] dark:bg-gray-800/40 p-3 rounded-xl border border-[#EFEAE2] dark:border-gray-800">
            <span className="font-semibold text-slate-800 dark:text-white">
              {dict.admin.colDesc}:
            </span>{" "}
            {trip.description}
          </div>
        )}
      </div>

      {/* Tabs Switcher for Related Data */}
      <div className="flex border-b border-[#EFEAE2] dark:border-gray-800 gap-6 text-sm font-bold overflow-x-auto">
        <button
          onClick={() => setActiveTab("members")}
          className={`pb-3 flex items-center gap-2 transition relative whitespace-nowrap cursor-pointer ${
            activeTab === "members"
              ? "text-[#0D7A5F] dark:text-emerald-400"
              : "text-slate-400 hover:text-slate-700 dark:hover:text-gray-200"
          }`}
        >
          <Users className="w-4 h-4" />
          {dict.admin.tabMembers} ({trip.members?.length || 0})
          {activeTab === "members" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0D7A5F] dark:bg-emerald-400 rounded-t-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab("itinerary")}
          className={`pb-3 flex items-center gap-2 transition relative whitespace-nowrap cursor-pointer ${
            activeTab === "itinerary"
              ? "text-[#0D7A5F] dark:text-emerald-400"
              : "text-slate-400 hover:text-slate-700 dark:hover:text-gray-200"
          }`}
        >
          <Calendar className="w-4 h-4" />
          {dict.admin.tabItinerary} ({trip.itineraries?.length || 0})
          {activeTab === "itinerary" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0D7A5F] dark:bg-emerald-400 rounded-t-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab("transport")}
          className={`pb-3 flex items-center gap-2 transition relative whitespace-nowrap cursor-pointer ${
            activeTab === "transport"
              ? "text-[#0D7A5F] dark:text-emerald-400"
              : "text-slate-400 hover:text-slate-700 dark:hover:text-gray-200"
          }`}
        >
          <Plane className="w-4 h-4" />
          {dict.admin.tabTransportDetail} ({trip.transportations?.length || 0})
          {activeTab === "transport" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0D7A5F] dark:bg-emerald-400 rounded-t-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab("budget")}
          className={`pb-3 flex items-center gap-2 transition relative whitespace-nowrap cursor-pointer ${
            activeTab === "budget"
              ? "text-[#0D7A5F] dark:text-emerald-400"
              : "text-slate-400 hover:text-slate-700 dark:hover:text-gray-200"
          }`}
        >
          <Wallet className="w-4 h-4" />
          {dict.admin.tabBudgetDetail} ({trip.budgetCategories?.length || 0})
          {activeTab === "budget" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0D7A5F] dark:bg-emerald-400 rounded-t-full" />
          )}
        </button>
      </div>

      {/* Tab: Members Table */}
      {activeTab === "members" && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-[#EFEAE2] dark:border-gray-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="bg-[#FAF8F5] dark:bg-gray-800/60 border-b border-[#EFEAE2] dark:border-gray-800 text-[11px] font-bold text-slate-500 dark:text-gray-400 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">{dict.admin.colMemberName}</th>
                  <th className="py-3 px-4">{dict.admin.colAccessCode}</th>
                  <th className="py-3 px-4">{dict.admin.colTripRole}</th>
                  <th className="py-3 px-4">{dict.admin.colStatus}</th>
                  <th className="py-3 px-4">{dict.admin.colJoinedAt}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE2] dark:divide-gray-800">
                {!trip.members || trip.members.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400 dark:text-gray-500">
                      {dict.admin.noMembersFound}
                    </td>
                  </tr>
                ) : (
                  trip.members.map((m) => (
                    <tr key={m.id} className="hover:bg-[#FAF8F5]/60 dark:hover:bg-gray-800/40 transition">
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-gray-100">{m.name}</td>
                      <td className="py-3 px-4 font-mono text-xs font-bold text-slate-600 dark:text-gray-300">
                        {m.member_code || "-"}
                      </td>
                      <td className="py-3 px-4">
                        {m.role === "admin" ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40">
                            Admin Trip
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-300 border border-slate-200 dark:border-gray-700">
                            Member
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {m.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500 dark:text-gray-400 text-xs">
                        {formatDate(m.joined_at || m.created_at, {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Itinerary Table */}
      {activeTab === "itinerary" && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-[#EFEAE2] dark:border-gray-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="bg-[#FAF8F5] dark:bg-gray-800/60 border-b border-[#EFEAE2] dark:border-gray-800 text-[11px] font-bold text-slate-500 dark:text-gray-400 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">{dict.admin.colDateTime}</th>
                  <th className="py-3 px-4">{dict.admin.colActivity}</th>
                  <th className="py-3 px-4">{dict.admin.colLocation}</th>
                  <th className="py-3 px-4">{dict.admin.colNotes}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE2] dark:divide-gray-800">
                {!trip.itineraries || trip.itineraries.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400 dark:text-gray-500">
                      {dict.admin.noItineraryFound}
                    </td>
                  </tr>
                ) : (
                  trip.itineraries.map((it) => (
                    <tr key={it.id} className="hover:bg-[#FAF8F5]/60 dark:hover:bg-gray-800/40 transition">
                      <td className="py-3 px-4 text-slate-600 dark:text-gray-300 font-medium whitespace-nowrap">
                        {it.date ? formatDate(it.date) : "-"}
                        {it.time && <span className="ml-2 font-mono text-xs text-slate-400 dark:text-gray-500">({it.time})</span>}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-gray-100">{it.activity}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-gray-300">{it.location || "-"}</td>
                      <td className="py-3 px-4 text-slate-500 dark:text-gray-400 text-xs">{it.description || "-"}</td>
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
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-[#EFEAE2] dark:border-gray-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="bg-[#FAF8F5] dark:bg-gray-800/60 border-b border-[#EFEAE2] dark:border-gray-800 text-[11px] font-bold text-slate-500 dark:text-gray-400 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">{dict.admin.colModeProvider}</th>
                  <th className="py-3 px-4">{dict.admin.colRoute}</th>
                  <th className="py-3 px-4">{dict.admin.colDeparture}</th>
                  <th className="py-3 px-4">{dict.admin.colArrival}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE2] dark:divide-gray-800">
                {!trip.transportations || trip.transportations.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400 dark:text-gray-500">
                      {dict.admin.noTransportFound}
                    </td>
                  </tr>
                ) : (
                  trip.transportations.map((tr) => (
                    <tr key={tr.id} className="hover:bg-[#FAF8F5]/60 dark:hover:bg-gray-800/40 transition">
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 dark:text-gray-100">{tr.type}</span>
                        {tr.provider && <p className="text-xs text-slate-500 dark:text-gray-400">{tr.provider}</p>}
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-gray-300">
                        {tr.departure || "?"} → {tr.destination || "?"}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-gray-300 text-xs">
                        {tr.departure_time ? formatDate(tr.departure_time, { dateStyle: "medium", timeStyle: "short" }) : "-"}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-gray-300 text-xs">
                        {tr.arrival_time ? formatDate(tr.arrival_time, { dateStyle: "medium", timeStyle: "short" }) : "-"}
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
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-[#EFEAE2] dark:border-gray-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="bg-[#FAF8F5] dark:bg-gray-800/60 border-b border-[#EFEAE2] dark:border-gray-800 text-[11px] font-bold text-slate-500 dark:text-gray-400 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">{dict.admin.colBudgetCategory}</th>
                  <th className="py-3 px-4 text-right">{dict.admin.colAllocatedAmount}</th>
                  <th className="py-3 px-4 text-right">{dict.admin.colSpentAmount}</th>
                  <th className="py-3 px-4">{dict.admin.colNotes}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE2] dark:divide-gray-800">
                {!trip.budgetCategories || trip.budgetCategories.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400 dark:text-gray-500">
                      {dict.admin.noBudgetFound}
                    </td>
                  </tr>
                ) : (
                  trip.budgetCategories.map((bc) => (
                    <tr key={bc.id} className="hover:bg-[#FAF8F5]/60 dark:hover:bg-gray-800/40 transition">
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-gray-100">{bc.name}</td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800 dark:text-gray-200">
                        {formatCurrency(Number(bc.allocated_amount || 0))}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-[#0D7A5F] dark:text-emerald-400">
                        {formatCurrency(Number(bc.spent_amount || 0))}
                      </td>
                      <td className="py-3 px-4 text-slate-500 dark:text-gray-400 text-xs">{bc.notes || "-"}</td>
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
