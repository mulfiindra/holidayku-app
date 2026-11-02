"use client";

import { useEffect, useState, useRef } from "react";
import {
  Activity,
  Search,
  Filter,
  Calendar,
  User,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Code,
  Clock,
} from "lucide-react";
import type { ActivityLog, Pagination } from "@/lib/admin-api";

export default function AdminActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [actionFilter, setActionFilter] = useState("");
  const [entityFilter, setEntityFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const detailsPanelRef = useRef<HTMLDivElement>(null);

  const handleToggleLogDetail = (logId: string) => {
    if (expandedLogId === logId) {
      setExpandedLogId(null);
    } else {
      setExpandedLogId(logId);
      // Scroll smoothly to detail section once rendered
      setTimeout(() => {
        if (detailsPanelRef.current) {
          detailsPanelRef.current.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      }, 60);
    }
  };

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("page", String(currentPage));
      params.set("limit", "20");
      if (actionFilter) params.set("action", actionFilter);
      if (entityFilter) params.set("entity_type", entityFilter);

      const res = await fetch(`/api/admin/activity-logs?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();

      if (res.ok && json.status === "success") {
        setLogs(json.data);
        if (json.pagination) {
          setPagination(json.pagination);
        }
      } else {
        setError(json.message || "Gagal memuat log aktivitas.");
      }
    } catch (err) {
      console.error("[Fetch Activity Logs Error]", err);
      setError("Gagal terhubung ke server backend API.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [currentPage, actionFilter, entityFilter]);

  const handleResetFilters = () => {
    setActionFilter("");
    setEntityFilter("");
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-[#0D7A5F]" />
            Log Aktivitas Sistem
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Audit trail pencatatan aktivitas administratif, keamanan login, dan perubahan data master aplikasi.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white border border-[#EFEAE2] text-slate-600 shadow-sm">
            Total Log: <strong className="text-slate-900">{pagination.total}</strong>
          </span>
          <button
            onClick={fetchLogs}
            disabled={loading}
            className="p-2 rounded-xl bg-white border border-[#EFEAE2] text-slate-600 hover:text-slate-900 hover:bg-slate-50 shadow-sm transition"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#EFEAE2] shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs md:text-sm py-2 px-3 rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] transition"
            >
              <option value="">Semua Aksi (Action)</option>
              <option value="admin_login">admin_login</option>
              <option value="create_master">create_master_*</option>
              <option value="update_master">update_master_*</option>
              <option value="deactivate_master">deactivate_master_*</option>
              <option value="delete_master">delete_master_*</option>
              <option value="update_app_settings">update_app_settings</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={entityFilter}
              onChange={(e) => {
                setEntityFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs md:text-sm py-2 px-3 rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] transition"
            >
              <option value="">Semua Tipe Entitas</option>
              <option value="auth">auth</option>
              <option value="master_budget_category">master_budget_category</option>
              <option value="master_transportation_type">master_transportation_type</option>
              <option value="app_settings">app_settings</option>
            </select>
          </div>

          {(actionFilter || entityFilter) && (
            <button
              onClick={handleResetFilters}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 px-3 py-2 rounded-xl hover:bg-rose-50 transition"
            >
              Reset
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
          <button onClick={fetchLogs} className="text-xs font-bold underline">
            Coba lagi
          </button>
        </div>
      )}

      {/* Activity Logs Table */}
      <div className="bg-white rounded-2xl border border-[#EFEAE2] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs md:text-sm">
            <thead className="bg-[#FAF8F5] border-b border-[#EFEAE2] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Waktu (Timestamp)</th>
                <th className="py-3.5 px-4">Aktor (Pelaku)</th>
                <th className="py-3.5 px-4">Aksi (Action)</th>
                <th className="py-3.5 px-4">Tipe Entitas</th>
                <th className="py-3.5 px-4 text-center">Hasil (Outcome)</th>
                <th className="py-3.5 px-4 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE2]">
              {loading && logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#0D7A5F] mb-2" />
                    Memuat log aktivitas...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Activity className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    Belum ada log aktivitas tercatat.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const isExpanded = expandedLogId === log.id;
                  return (
                    <tr
                      key={log.id}
                      className={`transition ${
                        isExpanded
                          ? "bg-emerald-50/70 border-l-4 border-l-[#0D7A5F]"
                          : "hover:bg-[#FAF8F5]/60"
                      }`}
                    >
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {new Date(log.created_at).toLocaleString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800">
                        {log.actor_email || "System"}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-mono text-xs">
                        {log.entity_type || "-"}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {log.outcome === "success" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700">
                            <CheckCircle2 className="w-3 h-3" /> Sukses
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700">
                            <XCircle className="w-3 h-3" /> Gagal
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {log.details ? (
                          <button
                            type="button"
                            onClick={() => handleToggleLogDetail(log.id)}
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg transition cursor-pointer ${
                              isExpanded
                                ? "bg-slate-800 text-white shadow-xs"
                                : "text-[#0D7A5F] hover:bg-emerald-50 hover:underline"
                            }`}
                          >
                            <Code className="w-3.5 h-3.5" />
                            {isExpanded ? "Tutup Detail" : "Lihat Detail"}
                          </button>
                        ) : (
                          <span className="text-slate-400 text-xs">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Expanded JSON details modal/panel */}
        {expandedLogId && (
          <div
            ref={detailsPanelRef}
            id="log-details-section"
            className="p-5 bg-slate-900 text-slate-100 font-mono text-xs border-t-2 border-[#0D7A5F] shadow-inner scroll-mt-20 transition-all animate-in fade-in slide-in-from-top-2 duration-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0D7A5F] animate-pulse" />
                <span className="font-bold text-slate-200 text-sm">
                  Payload Detail Log #{expandedLogId}
                </span>
                {logs.find((l) => l.id === expandedLogId) && (
                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">
                    {logs.find((l) => l.id === expandedLogId)?.action}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setExpandedLogId(null)}
                className="px-2.5 py-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition text-xs flex items-center gap-1 cursor-pointer"
              >
                ✕ Tutup
              </button>
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap p-3 bg-slate-950/70 rounded-xl border border-slate-800/80 max-h-96">
              {JSON.stringify(
                logs.find((l) => l.id === expandedLogId)?.details || {},
                null,
                2
              )}
            </pre>
          </div>
        )}

        {/* Pagination Footer */}
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-[#EFEAE2] flex items-center justify-between text-xs text-slate-500">
            <span>
              Halaman <strong>{pagination.page}</strong> dari{" "}
              <strong>{pagination.totalPages}</strong> (Total {pagination.total} log)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1 || loading}
                className="p-1.5 rounded-lg border border-[#EFEAE2] hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={pagination.page >= pagination.totalPages || loading}
                className="p-1.5 rounded-lg border border-[#EFEAE2] hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition"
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
