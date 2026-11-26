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
import { useLocale } from "@/context/LocaleContext";

export default function AdminActivityLogsPage() {
  const { locale, dict, formatDate } = useLocale();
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
        setError(json.message || (locale === "en" ? "Failed to load activity logs." : "Gagal memuat log aktivitas."));
      }
    } catch (err) {
      console.error("[Fetch Activity Logs Error]", err);
      setError(locale === "en" ? "Failed to connect to API server." : "Gagal terhubung ke server backend API.");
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
          <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-[#0D7A5F] dark:text-emerald-400" />
            {dict.admin.activityLogsTitle}
          </h1>
          <p className="text-sm text-slate-500 dark:text-gray-400 mt-1">
            {dict.admin.activityLogsSubtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 text-[#0D7A5F] dark:text-emerald-300 shadow-sm">
            <Clock className="w-3.5 h-3.5" />
            {locale === "en" ? "Auto-deleted after 30 days" : "Hapus otomatis > 30 hari"}
          </span>
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white dark:bg-gray-800 border border-[#EFEAE2] dark:border-gray-700 text-slate-600 dark:text-gray-300 shadow-sm">
            {dict.admin.totalLoggedActivities}: <strong className="text-slate-900 dark:text-white">{pagination.total}</strong>
          </span>
          <button
            onClick={fetchLogs}
            disabled={loading}
            className="p-2 rounded-xl bg-white dark:bg-gray-800 border border-[#EFEAE2] dark:border-gray-700 text-slate-600 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-gray-700 shadow-sm transition cursor-pointer"
            title={dict.admin.refresh}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-[#EFEAE2] dark:border-gray-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs md:text-sm py-2 px-3 rounded-xl border border-[#EFEAE2] dark:border-gray-700 bg-[#FAF8F5] dark:bg-gray-800 text-slate-800 dark:text-gray-200 focus:outline-none focus:border-[#0D7A5F] transition"
            >
              <option value="">{dict.admin.filterActionAll}</option>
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
              className="text-xs md:text-sm py-2 px-3 rounded-xl border border-[#EFEAE2] dark:border-gray-700 bg-[#FAF8F5] dark:bg-gray-800 text-slate-800 dark:text-gray-200 focus:outline-none focus:border-[#0D7A5F] transition"
            >
              <option value="">{dict.admin.filterEntityAll}</option>
              <option value="auth">auth</option>
              <option value="master_budget_category">master_budget_category</option>
              <option value="master_transportation_type">master_transportation_type</option>
              <option value="app_settings">app_settings</option>
            </select>
          </div>

          {(actionFilter || entityFilter) && (
            <button
              onClick={handleResetFilters}
              className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 px-3 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
            >
              {dict.admin.resetFilters}
            </button>
          )}
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/40 text-rose-800 dark:text-rose-200 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <span>{error}</span>
          </div>
          <button onClick={fetchLogs} className="text-xs font-bold underline cursor-pointer">
            {dict.admin.tryAgain}
          </button>
        </div>
      )}

      {/* Activity Logs Table */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-[#EFEAE2] dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs md:text-sm">
            <thead className="bg-[#FAF8F5] dark:bg-gray-800/60 border-b border-[#EFEAE2] dark:border-gray-800 text-[11px] font-bold text-slate-500 dark:text-gray-400 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">{dict.admin.colTimestamp}</th>
                <th className="py-3.5 px-4">{dict.admin.colActor}</th>
                <th className="py-3.5 px-4">{dict.admin.colActionName}</th>
                <th className="py-3.5 px-4">{dict.admin.colEntityName}</th>
                <th className="py-3.5 px-4 text-center">{dict.admin.colOutcome}</th>
                <th className="py-3.5 px-4 text-right">{dict.admin.colDetails}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE2] dark:divide-gray-800">
              {loading && logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 dark:text-gray-500">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#0D7A5F] dark:text-emerald-400 mb-2" />
                    {dict.admin.loadingLogs}
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 dark:text-gray-500">
                    <Activity className="w-8 h-8 mx-auto text-slate-300 dark:text-gray-600 mb-2" />
                    {dict.admin.noLogsFound}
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
                          ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-l-4 border-l-[#0D7A5F] dark:border-l-emerald-400"
                          : "hover:bg-[#FAF8F5]/60 dark:hover:bg-gray-800/40"
                      }`}
                    >
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-gray-300 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-gray-500" />
                          {formatDate(log.created_at, {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800 dark:text-gray-100">
                        {log.actor_email || (locale === "en" ? "System" : "Sistem")}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-gray-800 text-slate-700 dark:text-gray-300 border border-slate-200 dark:border-gray-700">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-gray-300 font-mono text-xs">
                        {log.entity_type || "-"}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {log.outcome === "success" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40">
                            <CheckCircle2 className="w-3 h-3" /> {dict.admin.outcomeSuccess}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40">
                            <XCircle className="w-3 h-3" /> {dict.admin.outcomeFailed}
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
                                : "text-[#0D7A5F] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 hover:underline"
                            }`}
                          >
                            <Code className="w-3.5 h-3.5" />
                            {isExpanded ? dict.admin.closeDetail : (locale === "en" ? "View Details" : "Lihat Detail")}
                          </button>
                        ) : (
                          <span className="text-slate-400 dark:text-gray-500 text-xs">-</span>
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
            className="p-5 bg-slate-900 text-slate-100 font-mono text-xs border-t-2 border-[#0D7A5F] dark:border-emerald-400 shadow-inner scroll-mt-20 transition-all animate-in fade-in slide-in-from-top-2 duration-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0D7A5F] dark:bg-emerald-400 animate-pulse" />
                <span className="font-bold text-slate-200 text-sm">
                  {dict.admin.logDetailTitle} #{expandedLogId}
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
                ✕ {dict.admin.closeDetail}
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
          <div className="p-4 border-t border-[#EFEAE2] dark:border-gray-800 flex items-center justify-between text-xs text-slate-500 dark:text-gray-400">
            <span>
              {dict.admin.pagePagination} <strong>{pagination.page}</strong> {dict.admin.ofPagination}{" "}
              <strong>{pagination.totalPages}</strong> ({pagination.total} {dict.admin.totalLoggedActivities})
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1 || loading}
                aria-label={dict.admin.prevPage}
                className="p-1.5 rounded-lg border border-[#EFEAE2] dark:border-gray-700 hover:bg-slate-50 dark:hover:bg-gray-800 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={pagination.page >= pagination.totalPages || loading}
                aria-label={dict.admin.nextPage}
                className="p-1.5 rounded-lg border border-[#EFEAE2] dark:border-gray-700 hover:bg-slate-50 dark:hover:bg-gray-800 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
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
