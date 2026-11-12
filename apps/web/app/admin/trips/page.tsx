"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Compass,
  Search,
  Filter,
  Calendar,
  MapPin,
  Users,
  Eye,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  RefreshCw,
  Clock,
  ShieldCheck,
  Tag,
} from "lucide-react";
import type { AdminTripSummary, Pagination } from "@/lib/admin-api";
import { useLocale } from "@/context/LocaleContext";

export default function AdminTripsPage() {
  const { locale, dict, formatDate } = useLocale();
  const [trips, setTrips] = useState<AdminTripSummary[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [tripType, setTripType] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);

  const fetchTrips = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("page", String(currentPage));
      params.set("limit", "10");
      if (search) params.set("search", search);
      if (tripType) params.set("trip_type", tripType);
      if (statusFilter) params.set("status", statusFilter);

      const res = await fetch(`/api/admin/trips?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();

      if (res.ok && json.status === "success") {
        setTrips(json.data);
        if (json.pagination) {
          setPagination(json.pagination);
        }
      } else {
        setError(json.message || "Gagal memuat daftar monitoring perjalanan.");
      }
    } catch (err) {
      console.error("[Fetch Admin Trips Error]", err);
      setError("Gagal terhubung ke server backend API.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, [currentPage, search, tripType, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setSearch("");
    setTripType("");
    setStatusFilter("");
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Compass className="w-6 h-6 text-[#0D7A5F]" />
            {dict.admin.tripsMonitoringTitle}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {dict.admin.tripsMonitoringSubtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white border border-[#EFEAE2] text-slate-600 shadow-sm">
            {dict.admin.totalRegisteredTrips}: <strong className="text-slate-900">{pagination.total}</strong>
          </span>
          <button
            onClick={fetchTrips}
            disabled={loading}
            className="p-2 rounded-xl bg-white border border-[#EFEAE2] text-slate-600 hover:text-slate-900 hover:bg-slate-50 shadow-sm transition cursor-pointer"
            title={dict.admin.refresh}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#EFEAE2] shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={dict.admin.searchTripsPlaceholder}
            className="w-full pl-9 pr-4 py-2 text-xs md:text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] focus:bg-white transition"
          />
        </form>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
          <select
            value={tripType}
            onChange={(e) => {
              setTripType(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs md:text-sm py-2 px-3 rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] transition"
          >
            <option value="">{dict.admin.filterTypeAll}</option>
            <option value="solo">{dict.admin.filterTypeSolo}</option>
            <option value="group">{dict.admin.filterTypeGroup}</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs md:text-sm py-2 px-3 rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] transition"
          >
            <option value="">{dict.admin.filterStatusAll}</option>
            <option value="upcoming">{dict.admin.filterTripUpcoming}</option>
            <option value="ongoing">{dict.admin.filterTripOngoing}</option>
            <option value="completed">{dict.admin.filterTripCompleted}</option>
          </select>

          {(search || tripType || statusFilter) && (
            <button
              onClick={handleResetFilters}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 px-3 py-2 rounded-xl hover:bg-rose-50 transition cursor-pointer"
            >
              {dict.admin.resetFilters}
            </button>
          )}
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>{error}</span>
          </div>
          <button onClick={fetchTrips} className="text-xs font-bold underline cursor-pointer">
            {dict.admin.tryAgain}
          </button>
        </div>
      )}

      {/* Trips Table */}
      <div className="bg-white rounded-2xl border border-[#EFEAE2] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs md:text-sm">
            <thead className="bg-[#FAF8F5] border-b border-[#EFEAE2] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">{dict.admin.colTripCodeName}</th>
                <th className="py-3.5 px-4">{dict.admin.colDestination}</th>
                <th className="py-3.5 px-4">{dict.admin.colTripOwner}</th>
                <th className="py-3.5 px-4">{dict.admin.colExecutionDates}</th>
                <th className="py-3.5 px-4 text-center">{dict.admin.colParticipants}</th>
                <th className="py-3.5 px-4 text-center">{dict.admin.colStatusTrip}</th>
                <th className="py-3.5 px-4 text-right">{dict.admin.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE2]">
              {loading && trips.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#0D7A5F] mb-2" />
                    {dict.admin.loadingTrips}
                  </td>
                </tr>
              ) : trips.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Compass className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    {dict.admin.noTripsFound}
                  </td>
                </tr>
              ) : (
                trips.map((t) => (
                  <tr key={t.id} className="hover:bg-[#FAF8F5]/60 transition">
                    <td className="py-3 px-4">
                      <div>
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {t.trip_code}
                        </span>
                        <p className="font-bold text-slate-900 mt-1">{t.trip_name}</p>
                        <span className="text-[10px] text-slate-400 capitalize">
                          {t.trip_type === "solo" ? dict.admin.filterTypeSolo : dict.admin.filterTypeGroup}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#0D7A5F]" />
                        {t.destination}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-800">{t.owner_name || (locale === "id" ? "Tidak diketahui" : "Unknown")}</p>
                      <p className="text-[11px] font-mono text-slate-400">{t.owner_email || "-"}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 text-xs">
                      {formatDate(t.start_date, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      -{" "}
                      {formatDate(t.end_date, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-purple-50 text-purple-700">
                        <Users className="w-3 h-3" />
                        {t.member_count}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {t.status === "upcoming" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">
                          <Calendar className="w-3 h-3" /> {dict.admin.filterTripUpcoming}
                        </span>
                      ) : t.status === "ongoing" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700">
                          <Clock className="w-3 h-3" /> {dict.admin.filterTripOngoing}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                          {dict.admin.filterTripCompleted}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/admin/trips/${t.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#0D7A5F] bg-[#0D7A5F]/10 hover:bg-[#0D7A5F] hover:text-white transition"
                      >
                        <Eye className="w-3.5 h-3.5" /> {dict.admin.actionDetail}
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-[#EFEAE2] flex items-center justify-between text-xs text-slate-500">
            <span>
              {dict.admin.pagePagination} <strong>{pagination.page}</strong> {dict.admin.ofPagination}{" "}
              <strong>{pagination.totalPages}</strong> (Total {pagination.total} {locale === "id" ? "perjalanan" : "trips"})
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1 || loading}
                className="p-1.5 rounded-lg border border-[#EFEAE2] hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={pagination.page >= pagination.totalPages || loading}
                className="p-1.5 rounded-lg border border-[#EFEAE2] hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
