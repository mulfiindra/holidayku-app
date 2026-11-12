"use client";

import { useEffect, useState } from "react";
import {
  Users,
  Search,
  Filter,
  Compass,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  RefreshCw,
  Mail,
  Ban,
  CheckCircle2,
  AlertTriangle,
  X,
} from "lucide-react";
import type { AdminUser, Pagination } from "@/lib/admin-api";
import { useToast } from "@/context/ToastContext";
import { useLocale } from "@/context/LocaleContext";

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const { locale, dict, formatDate } = useLocale();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Current logged in admin ID
  const [currentAdminId, setCurrentAdminId] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);

  // Modal states for Block & Unblock
  const [userToBlock, setUserToBlock] = useState<AdminUser | null>(null);
  const [blockReason, setBlockReason] = useState("");
  const [userToUnblock, setUserToUnblock] = useState<AdminUser | null>(null);
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);
  const [actionModalError, setActionModalError] = useState<string | null>(null);

  // Fetch current admin user
  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((json) => {
        if (json.status === "success" && json.user) {
          setCurrentAdminId(json.user.id);
        }
      })
      .catch((err) => console.error("[Current Admin Check Error]", err));
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("page", String(currentPage));
      params.set("limit", "10");
      if (search) params.set("search", search);
      if (roleFilter) params.set("role", roleFilter);
      if (statusFilter) params.set("status", statusFilter);

      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();

      if (res.ok && json.status === "success") {
        setUsers(json.data);
        if (json.pagination) {
          setPagination(json.pagination);
        }
      } else {
        setError(json.message || "Gagal memuat daftar pengguna.");
      }
    } catch (err) {
      console.error("[Fetch Users Error]", err);
      setError("Gagal terhubung ke server backend API.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [currentPage, search, roleFilter, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setSearch("");
    setRoleFilter("");
    setStatusFilter("");
    setCurrentPage(1);
  };

  // Open Block Modal (preserving reason draft if reopened for same user)
  const handleOpenBlockModal = (user: AdminUser) => {
    if (userToBlock?.id !== user.id) {
      setUserToBlock(user);
      setBlockReason("");
    }
    setActionModalError(null);
  };

  // Open Unblock Modal
  const handleOpenUnblockModal = (user: AdminUser) => {
    setUserToUnblock(user);
    setActionModalError(null);
  };

  // Confirm Block Action
  const handleConfirmBlock = async () => {
    if (!userToBlock) return;
    setIsSubmittingAction(true);
    setActionModalError(null);

    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userToBlock.id)}/block`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: blockReason.trim() || undefined }),
      });
      const json = await res.json();

      if (res.ok && json.status === "success") {
        showToast({
          type: "success",
          title: locale === "id" ? "Pengguna Berhasil Diblokir" : "User Blocked Successfully",
          message: json.message || (locale === "id" ? `Akses akun "${userToBlock.name}" telah dinonaktifkan.` : `Access for account "${userToBlock.name}" has been disabled.`),
          duration: 4000,
        });
        setUserToBlock(null);
        setBlockReason("");
        await fetchUsers();
      } else {
        const errorMsg = json.message || (locale === "id" ? "Gagal memblokir pengguna." : "Failed to block user.");
        setActionModalError(errorMsg);
        showToast({
          type: "error",
          title: locale === "id" ? "Gagal Memblokir" : "Failed to Block",
          message: errorMsg,
          duration: 4000,
        });
      }
    } catch (err) {
      console.error("[Block User Error]", err);
      setActionModalError(locale === "id" ? "Terjadi kesalahan jaringan saat memblokir pengguna." : "Network error while blocking user.");
      showToast({
        type: "error",
        title: locale === "id" ? "Kesalahan Jaringan" : "Network Error",
        message: locale === "id" ? "Tidak dapat terhubung ke server untuk memblokir pengguna." : "Cannot connect to server to block user.",
        duration: 4000,
      });
    } finally {
      setIsSubmittingAction(false);
    }
  };

  // Confirm Unblock Action
  const handleConfirmUnblock = async () => {
    if (!userToUnblock) return;
    setIsSubmittingAction(true);
    setActionModalError(null);

    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userToUnblock.id)}/unblock`, {
        method: "POST",
      });
      const json = await res.json();

      if (res.ok && json.status === "success") {
        showToast({
          type: "success",
          title: locale === "id" ? "Blokir Berhasil Dibuka" : "User Unblocked Successfully",
          message: json.message || (locale === "id" ? `Akses akun "${userToUnblock.name}" telah dipulihkan.` : `Access for account "${userToUnblock.name}" has been restored.`),
          duration: 4000,
        });
        setUserToUnblock(null);
        await fetchUsers();
      } else {
        const errorMsg = json.message || (locale === "id" ? "Gagal membuka blokir pengguna." : "Failed to unblock user.");
        setActionModalError(errorMsg);
        showToast({
          type: "error",
          title: locale === "id" ? "Gagal Membuka Blokir" : "Failed to Unblock",
          message: errorMsg,
          duration: 4000,
        });
      }
    } catch (err) {
      console.error("[Unblock User Error]", err);
      setActionModalError(locale === "id" ? "Terjadi kesalahan jaringan saat membuka blokir pengguna." : "Network error while unblocking user.");
      showToast({
        type: "error",
        title: locale === "id" ? "Kesalahan Jaringan" : "Network Error",
        message: locale === "id" ? "Tidak dapat terhubung ke server untuk membuka blokir pengguna." : "Cannot connect to server to unblock user.",
        duration: 4000,
      });
    } finally {
      setIsSubmittingAction(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Users className="w-6 h-6 text-[#0D7A5F]" />
            {dict.admin.usersManagementTitle}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {dict.admin.usersManagementSubtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white border border-[#EFEAE2] text-slate-600 shadow-sm">
            {dict.admin.totalRegisteredUsers}: <strong className="text-slate-900">{pagination.total}</strong>
          </span>
          <button
            onClick={fetchUsers}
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
            placeholder={dict.admin.searchUsersPlaceholder}
            className="w-full pl-9 pr-4 py-2 text-xs md:text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] focus:bg-white transition"
          />
        </form>

        {/* Filters & Reset */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
          {/* Role Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs md:text-sm py-2 px-3 rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] transition"
            >
              <option value="">{dict.admin.filterRoleAll}</option>
              <option value="user">{dict.admin.filterRoleUser}</option>
              <option value="app_admin">{dict.admin.filterRoleAdmin}</option>
            </select>
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs md:text-sm py-2 px-3 rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] transition"
          >
            <option value="">{dict.admin.filterStatusAll}</option>
            <option value="active">{dict.admin.filterStatusActive}</option>
            <option value="blocked">{dict.admin.filterStatusBlocked}</option>
          </select>

          {(search || roleFilter || statusFilter) && (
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
          <button onClick={fetchUsers} className="text-xs font-bold underline cursor-pointer">
            {dict.admin.tryAgain}
          </button>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-[#EFEAE2] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs md:text-sm">
            <thead className="bg-[#FAF8F5] border-b border-[#EFEAE2] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">{dict.admin.colUser}</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">{dict.admin.colRole}</th>
                <th className="py-3.5 px-4">{dict.admin.colStatus}</th>
                <th className="py-3.5 px-4">{dict.admin.colRegistered}</th>
                <th className="py-3.5 px-4 text-center">{dict.admin.colTripsMembers}</th>
                <th className="py-3.5 px-4 text-center">{dict.admin.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE2]">
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#0D7A5F] mb-2" />
                    {dict.admin.loadingUsers}
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Users className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    {dict.admin.noUsersFound}
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isCurrentAdmin = u.id === currentAdminId;
                  const isAppAdmin = u.role === "app_admin";
                  const isBlocked = Boolean(u.is_blocked);

                  return (
                    <tr key={u.id} className={`transition ${isBlocked ? "bg-rose-50/20" : "hover:bg-[#FAF8F5]/60"}`}>
                      {/* Name & Avatar */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center shrink-0 border ${
                              isBlocked
                                ? "bg-rose-100 text-rose-700 border-rose-200"
                                : "bg-[#0D7A5F]/10 text-[#0D7A5F] border-[#0D7A5F]/20"
                            }`}
                          >
                            {u.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className={`font-semibold ${isBlocked ? "text-slate-600 line-through decoration-rose-400" : "text-slate-900"}`}>
                              {u.name}
                            </span>
                            {isBlocked && (
                              <span className="block text-[10px] text-rose-600 font-medium">
                                {locale === "id" ? "Akses Ditutup" : "Access Blocked"}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="py-3 px-4 font-mono text-xs text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          {u.email}
                        </div>
                      </td>

                      {/* Role */}
                      <td className="py-3 px-4">
                        {isAppAdmin ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                            <ShieldCheck className="w-3 h-3" />
                            {dict.admin.roleAdmin}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
                            {dict.admin.roleUser}
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        {isBlocked ? (
                          <span
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200"
                            title={u.blocked_at ? `${dict.admin.statusBlocked}: ${formatDate(u.blocked_at)}` : dict.admin.statusBlocked}
                          >
                            <Ban className="w-3 h-3 text-rose-600" />
                            {dict.admin.statusBlocked}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            {dict.admin.statusActive}
                          </span>
                        )}
                      </td>

                      {/* Tanggal Daftar */}
                      <td className="py-3 px-4 text-slate-500 text-xs">
                        {formatDate(u.created_at, {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>

                      {/* Jumlah Perjalanan */}
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-[#0D7A5F] font-bold text-xs">
                          <Compass className="w-3 h-3" />
                          {u.trips_count} {locale === "id" ? "trip" : "trips"}
                        </span>
                      </td>

                      {/* Aksi: Blokir / Buka Blokir */}
                      <td className="py-3 px-4 text-center">
                        {isCurrentAdmin ? (
                          <span className="text-[11px] font-medium text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg">
                            {dict.admin.yourAccount}
                          </span>
                        ) : isAppAdmin ? (
                          <span className="text-[11px] font-medium text-purple-600 bg-purple-50 border border-purple-100 px-2.5 py-1 rounded-lg">
                            Super Admin
                          </span>
                        ) : isBlocked ? (
                          <button
                            type="button"
                            onClick={() => handleOpenUnblockModal(u)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 shadow-2xs transition cursor-pointer"
                            title={dict.admin.actionUnblock}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {dict.admin.actionUnblock}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenBlockModal(u)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 shadow-2xs transition cursor-pointer"
                            title={dict.admin.actionBlock}
                          >
                            <Ban className="w-3.5 h-3.5" />
                            {dict.admin.actionBlock}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-[#EFEAE2] flex items-center justify-between text-xs text-slate-500">
            <span>
              {dict.admin.pagePagination} <strong>{pagination.page}</strong> {dict.admin.ofPagination}{" "}
              <strong>{pagination.totalPages}</strong> (Total {pagination.total} {dict.admin.usersPagination})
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

      {/* ── MODAL: KONFIRMASI BLOKIR USER ───────────────────────────────────── */}
      {userToBlock && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer"
          onClick={() => !isSubmittingAction && setUserToBlock(null)}
        >
          <div
            className="bg-white rounded-3xl border border-[#EFEAE2] shadow-2xl w-full max-w-md p-6 space-y-4 cursor-default animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
                  <Ban className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    {dict.admin.blockUserTitle}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {dict.admin.blockUserDesc}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isSubmittingAction && setUserToBlock(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                disabled={isSubmittingAction}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* User Target Card */}
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">{locale === "id" ? "Nama Pengguna:" : "User Name:"}</span>
                <span className="font-bold text-slate-900">{userToBlock.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Email:</span>
                <span className="font-mono text-slate-800">{userToBlock.email}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">{locale === "id" ? "Total Perjalanan Dimiliki:" : "Total Trips Owned:"}</span>
                <span className="font-semibold text-slate-800">{userToBlock.trips_count} {locale === "id" ? "trip" : "trips"}</span>
              </div>
            </div>

            {/* Notice / Security Info */}
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200/70 text-amber-900 text-xs space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{locale === "id" ? "Konsekuensi Pemblokiran:" : "Consequences of Blocking:"}</span>
              </div>
              <ul className="list-disc pl-5 text-[11px] text-amber-800 space-y-0.5 leading-relaxed">
                <li>{locale === "id" ? "Pengguna tidak akan dapat login atau memperpanjang sesi aktif." : "The user will not be able to log in or renew active sessions."}</li>
                <li>{locale === "id" ? "Seluruh token & sesi aktif yang sedang berjalan akan langsung dibatalkan." : "All current active sessions and tokens will be revoked immediately."}</li>
                <li>{locale === "id" ? "Data perjalanan, itinerary, dan anggaran milik pengguna tetap utuh tersimpan aman di database." : "User trip data, itineraries, and budgets remain safely preserved in the database."}</li>
              </ul>
            </div>

            {/* Optional Reason Input */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {dict.admin.blockReasonLabel}
              </label>
              <input
                type="text"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder={dict.admin.blockReasonPlaceholder}
                maxLength={200}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-[#FAF8F5] focus:outline-none focus:border-rose-500 focus:bg-white transition"
              />
            </div>

            {actionModalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{actionModalError}</span>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setUserToBlock(null)}
                disabled={isSubmittingAction}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                {dict.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmBlock}
                disabled={isSubmittingAction}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition disabled:opacity-50 cursor-pointer"
              >
                {isSubmittingAction ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{dict.admin.processing}</span>
                  </>
                ) : (
                  <>
                    <Ban className="w-4 h-4" />
                    <span>{dict.admin.confirmBlock}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: KONFIRMASI BUKA BLOKIR USER ─────────────────────────────────── */}
      {userToUnblock && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer"
          onClick={() => !isSubmittingAction && setUserToUnblock(null)}
        >
          <div
            className="bg-white rounded-3xl border border-[#EFEAE2] shadow-2xl w-full max-w-md p-6 space-y-4 cursor-default animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    {dict.admin.unblockUserTitle}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {dict.admin.unblockUserDesc}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isSubmittingAction && setUserToUnblock(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                disabled={isSubmittingAction}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* User Target Card */}
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">{locale === "id" ? "Nama Pengguna:" : "User Name:"}</span>
                <span className="font-bold text-slate-900">{userToUnblock.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Email:</span>
                <span className="font-mono text-slate-800">{userToUnblock.email}</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {locale === "id"
                ? "Setelah blokir dibuka, pengguna ini dapat kembali login menggunakan kredensial (email & password) yang dimilikinya dan melanjutkan pengelolaan seluruh data perjalanannya."
                : "Once unblocked, this user will be able to log in again using their credentials and continue managing their trips."}
            </p>

            {actionModalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{actionModalError}</span>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setUserToUnblock(null)}
                disabled={isSubmittingAction}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                {dict.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmUnblock}
                disabled={isSubmittingAction}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition disabled:opacity-50 cursor-pointer"
              >
                {isSubmittingAction ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{dict.admin.processing}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{dict.admin.confirmUnblock}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
