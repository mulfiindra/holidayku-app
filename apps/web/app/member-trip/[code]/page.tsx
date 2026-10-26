"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import {
  Compass,
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Plane,
  Car,
  Train,
  Ship,
  Bus,
  Wallet,
  Receipt,
  CheckSquare,
  Lock,
  LogOut,
  AlertCircle,
  Loader2,
  Sparkles,
  ChevronRight,
  Info,
} from "lucide-react";
import type {
  MemberTripDetails,
  MemberChecklistsData,
  MemberExpenseItem,
} from "@/lib/members";
import { ToastProvider, useToast } from "@/context/ToastContext";

function MemberTripContent() {
  const routeParams = useParams();
  const rawCode = typeof routeParams?.code === "string" ? routeParams.code : Array.isArray(routeParams?.code) ? routeParams.code[0] : "";
  const code = decodeURIComponent(rawCode || "").trim().toUpperCase();
  const router = useRouter();
  const { showToast } = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [tripData, setTripData] = useState<MemberTripDetails | null>(null);
  const [checklistsData, setChecklistsData] = useState<MemberChecklistsData | null>(null);
  const [expenses, setExpenses] = useState<MemberExpenseItem[]>([]);
  const [activeTab, setActiveTab] = useState<"overview" | "checklists" | "budget" | "expenses">("overview");

  // Checklist form state
  const [newChecklistItem, setNewChecklistItem] = useState("");
  const [isAddingChecklist, setIsAddingChecklist] = useState(false);
  const [checklistError, setChecklistError] = useState<string | null>(null);

  // Expense form state
  const [expenseDesc, setExpenseDesc] = useState("");
  const [expenseCategoryId, setExpenseCategoryId] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState("");
  const [isAddingExpense, setIsAddingExpense] = useState(false);
  const [expenseError, setExpenseError] = useState<string | null>(null);

  // Initial load: authenticate code & load data
  const loadAllData = async () => {
    setIsLoading(true);
    setAuthError(null);

    try {
      // 1. Authenticate / ensure session for this code
      const authRes = await fetch("/api/member/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });

      const authJson = await authRes.json();
      if (!authRes.ok || authJson.status !== "success") {
        setAuthError(authJson.message || "Kode akses tidak valid atau tidak aktif.");
        setIsLoading(false);
        return;
      }

      // Save token backup locally
      if (typeof window !== "undefined" && authJson.token) {
        localStorage.setItem("holidayku_member_token", authJson.token);
      }

      // 2. Fetch Trip Details
      const tripRes = await fetch("/api/member/trip");
      const tripJson = await tripRes.json();
      if (tripRes.ok && tripJson.status === "success") {
        setTripData(tripJson.data);
      }

      // 3. Fetch Checklists
      const checkRes = await fetch("/api/member/checklists");
      const checkJson = await checkRes.json();
      if (checkRes.ok && checkJson.status === "success") {
        setChecklistsData({
          admin_checklists: checkJson.admin_checklists || [],
          personal_checklists: checkJson.personal_checklists || [],
          summary: checkJson.summary || {
            total_personal: 0,
            completed_personal: 0,
            max_personal: 5,
            can_add: true,
          },
        });
      }

      // 4. Fetch Expenses
      const expRes = await fetch("/api/member/expenses");
      const expJson = await expRes.json();
      if (expRes.ok && expJson.status === "success") {
        setExpenses(expJson.data || []);
      }
    } catch (err) {
      console.error("[Member Page Load Error]", err);
      setAuthError("Gagal menghubungkan ke server. Silakan muat ulang halaman.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [code]);

  // Handle Logout
  const handleLogout = async () => {
    try {
      await fetch("/api/member/logout", { method: "POST" });
      if (typeof window !== "undefined") {
        localStorage.removeItem("holidayku_member_token");
        localStorage.removeItem("holidayku_member_code");
      }
      router.push("/");
    } catch (err) {
      router.push("/");
    }
  };

  // Toggle personal checklist status
  const handleToggleChecklist = async (id: string, currentStatus: boolean) => {
    if (!checklistsData) return;

    // Optimistic UI update
    setChecklistsData((prev) => {
      if (!prev) return null;
      const updated = prev.personal_checklists.map((c) =>
        c.id === id ? { ...c, is_completed: !currentStatus } : c
      );
      const completed = updated.filter((c) => c.is_completed).length;
      return {
        ...prev,
        personal_checklists: updated,
        summary: {
          ...prev.summary,
          completed_personal: completed,
        },
      };
    });

    try {
      const res = await fetch(`/api/member/checklists/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_completed: !currentStatus }),
      });
      if (!res.ok) {
        // Rollback on error
        loadChecklistsOnly();
      }
    } catch (err) {
      loadChecklistsOnly();
    }
  };

  // Reload only checklists
  const loadChecklistsOnly = async () => {
    try {
      const res = await fetch("/api/member/checklists");
      const json = await res.json();
      if (res.ok && json.status === "success") {
        setChecklistsData({
          admin_checklists: json.admin_checklists || [],
          personal_checklists: json.personal_checklists || [],
          summary: json.summary,
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Add personal checklist item
  const handleAddChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newChecklistItem.trim();
    if (!trimmed) {
      setChecklistError("Nama item checklist wajib diisi.");
      return;
    }
    if (trimmed.length > 255) {
      setChecklistError("Nama item checklist maksimal 255 karakter.");
      return;
    }

    if (checklistsData && checklistsData.summary.total_personal >= 5) {
      setChecklistError("Batas maksimal 5 checklist pribadi telah tercapai.");
      return;
    }

    setIsAddingChecklist(true);
    setChecklistError(null);

    try {
      const res = await fetch("/api/member/checklists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item: trimmed }),
      });
      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setChecklistError(data.message || "Gagal menambahkan checklist.");
      } else {
        setNewChecklistItem("");
        showToast({
          type: "success",
          title: "Checklist Ditambahkan",
          message: `Item "${trimmed}" berhasil ditambahkan ke checklist pribadi.`,
        });
        loadChecklistsOnly();
      }
    } catch (err) {
      setChecklistError("Terjadi gangguan koneksi.");
    } finally {
      setIsAddingChecklist(false);
    }
  };

  // Delete personal checklist item
  const handleDeleteChecklist = async (id: string, name: string) => {
    try {
      const res = await fetch(`/api/member/checklists/${id}`, { method: "DELETE" });
      if (res.ok) {
        showToast({
          type: "success",
          title: "Checklist Dihapus",
          message: `Item "${name}" berhasil dihapus.`,
        });
        loadChecklistsOnly();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Reload only expenses
  const loadExpensesOnly = async () => {
    try {
      const res = await fetch("/api/member/expenses");
      const json = await res.json();
      if (res.ok && json.status === "success") {
        setExpenses(json.data || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Reload only trip data (for fresh personal budget calculations & categories)
  const loadTripDataOnly = async () => {
    try {
      const tripRes = await fetch("/api/member/trip");
      const tripJson = await tripRes.json();
      if (tripRes.ok && tripJson.status === "success") {
        setTripData(tripJson.data);
      }
    } catch (err) {
      console.error("[Reload Trip Data Error]", err);
    }
  };

  // Add personal expense
  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = expenseDesc.trim();
    if (!trimmed) {
      setExpenseError("Deskripsi pengeluaran wajib diisi.");
      return;
    }
    if (!expenseCategoryId) {
      setExpenseError("Pilih kategori anggaran.");
      return;
    }
    const num = Number(expenseAmount);
    if (isNaN(num) || num <= 0) {
      setExpenseError("Nominal pengeluaran harus lebih dari 0.");
      return;
    }
    if (!expenseDate) {
      setExpenseError("Tanggal pengeluaran wajib diisi.");
      return;
    }

    setIsAddingExpense(true);
    setExpenseError(null);

    try {
      const res = await fetch("/api/member/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: trimmed,
          budget_category_id: expenseCategoryId,
          amount: num,
          expense_date: expenseDate,
        }),
      });
      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setExpenseError(data.message || "Gagal mencatat pengeluaran.");
      } else {
        setExpenseDesc("");
        setExpenseAmount("");
        setExpenseDate("");
        showToast({
          type: "success",
          title: "Pengeluaran Dicatat",
          message: `Rp ${num.toLocaleString("id-ID")} berhasil dicatat ke pengeluaran pribadimu.`,
        });
        loadExpensesOnly();
        loadTripDataOnly();
      }
    } catch (err) {
      setExpenseError("Terjadi gangguan koneksi.");
    } finally {
      setIsAddingExpense(false);
    }
  };

  // Delete personal expense
  const handleDeleteExpense = async (id: string, desc: string) => {
    try {
      const res = await fetch(`/api/member/expenses/${id}`, { method: "DELETE" });
      if (res.ok) {
        showToast({
          type: "success",
          title: "Pengeluaran Dihapus",
          message: `Pengeluaran "${desc}" berhasil dihapus.`,
        });
        loadExpensesOnly();
        loadTripDataOnly();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const getTransportIcon = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes("pesawat") || t.includes("flight") || t.includes("air")) return <Plane size={16} />;
    if (t.includes("kereta") || t.includes("train")) return <Train size={16} />;
    if (t.includes("mobil") || t.includes("rental") || t.includes("car")) return <Car size={16} />;
    if (t.includes("kapal") || t.includes("boat") || t.includes("ferry")) return <Ship size={16} />;
    return <Bus size={16} />;
  };

  // ── LOADING STATE ──────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FDFBF9] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#F97316] mb-4 shadow-xs">
          <Loader2 size={32} className="animate-spin" />
        </div>
        <h2 className="text-xl font-bold text-[#1F2937] mb-1">Memverifikasi Akses Member...</h2>
        <p className="text-sm text-[#6B7280] max-w-sm">
          Menyiapkan rencana perjalanan liburanmu dengan kode <span className="font-mono font-bold text-[#EA580C]">{code}</span>.
        </p>
      </div>
    );
  }

  // ── ERROR STATE (Invalid / Inactive Code) ───────────────────────────────────
  if (authError || !tripData) {
    return (
      <div className="min-h-screen bg-[#FDFBF9] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-red-500 mb-4 shadow-xs">
          <AlertCircle size={32} />
        </div>
        <h2 className="text-2xl font-bold text-[#1F2937] mb-2">Akses Tidak Ditemukan</h2>
        <p className="text-sm text-[#6B7280] max-w-md mb-6 leading-relaxed">
          {authError || "Kode akses perjalanan tidak valid atau telah dinonaktifkan oleh pemilik trip."}
        </p>
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <Link
            href="/"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold transition-colors shadow-xs"
          >
            Kembali ke Landing Page
          </Link>
          <button
            type="button"
            onClick={loadAllData}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white border border-[#E5E7EB] hover:bg-gray-50 text-[#374151] text-xs font-semibold transition-colors cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  const { member, trip, itineraries, transportations, budget_categories } = tripData;
  const totalEstimasiAcuan = (budget_categories || []).reduce(
    (sum, item) => sum + (Number(item.allocated_amount) || 0),
    0
  );
  const totalPersonalSpent = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  return (
    <div className="min-h-screen bg-[#FDFBF9] text-[#1F2937] pb-16">
      {/* ── TOP HEADER / NAVBAR ──────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-[#E5E7EB]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-orange-100 text-[#EA580C]">
              <Compass size={20} />
            </span>
            <span className="text-lg font-bold text-[#1F2937] tracking-tight">Holidayku</span>
          </Link>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-50 border border-orange-200/60">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold text-orange-950">
                Mode Member: <span className="font-bold text-[#EA580C]">{member.name}</span>
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#6B7280] hover:text-red-600 hover:bg-red-50 border border-[#E5E7EB] transition-colors cursor-pointer"
              title="Keluar dari mode member"
            >
              <LogOut size={13} />
              <span className="hidden sm:inline">Ganti Kode</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── HERO BANNER WITH PERSONAL GREETING ───────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-[#FFF7ED] via-[#FFEDD5] to-[#FED7AA] border border-orange-200/80 p-6 sm:p-8 shadow-xs">
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 text-[#C2410C] text-xs font-bold shadow-2xs mb-3 border border-orange-200">
              <Sparkles size={13} className="text-[#F97316]" />
              <span>Personal Holiday Access</span>
            </div>

            {/* MANDATORY PERSONAL GREETING */}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#7C2D12] tracking-tight leading-snug mb-2">
              Hi, {member.name}! 👋
            </h1>
            <p className="text-sm sm:text-base text-[#9A3412] font-medium leading-relaxed mb-6">
              Berikut rencana perjalanan liburanmu ke{" "}
              <span className="font-bold underline decoration-[#F97316] decoration-2 underline-offset-4">
                {trip.destination}
              </span>
              . Simpan checklist dan catat pengeluaran pribadimu di sini.
            </p>

            {/* Quick Trip Badges */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-3 py-1.5 rounded-xl bg-white/90 text-[#374151] font-semibold border border-orange-200/60 flex items-center gap-1.5 shadow-2xs">
                <MapPin size={13} className="text-[#F97316]" />
                {trip.destination}
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-white/90 text-[#374151] font-semibold border border-orange-200/60 flex items-center gap-1.5 shadow-2xs">
                <Calendar size={13} className="text-[#F97316]" />
                {new Date(trip.start_date).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                })}{" "}
                -{" "}
                {new Date(trip.end_date).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-white/90 text-[#374151] font-semibold border border-orange-200/60 font-mono text-[#C2410C] shadow-2xs">
                Trip: {trip.trip_code}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── TABS NAVIGATION ──────────────────────────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">
        <div className="flex items-center gap-1.5 sm:gap-2 border-b border-[#E5E7EB] pb-px overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "overview"
                ? "border-[#F97316] text-[#EA580C]"
                : "border-transparent text-[#6B7280] hover:text-[#1F2937]"
            }`}
          >
            <Compass size={16} />
            <span>Rencana & Agenda</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("checklists")}
            className={`flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "checklists"
                ? "border-[#F97316] text-[#EA580C]"
                : "border-transparent text-[#6B7280] hover:text-[#1F2937]"
            }`}
          >
            <CheckSquare size={16} />
            <span>Checklist</span>
            {checklistsData && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-orange-100 text-[#C2410C]">
                {checklistsData.summary.completed_personal}/{checklistsData.summary.total_personal}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("budget")}
            className={`flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "budget"
                ? "border-[#F97316] text-[#EA580C]"
                : "border-transparent text-[#6B7280] hover:text-[#1F2937]"
            }`}
          >
            <Wallet size={16} />
            <span>Patungan Biaya</span>
            {budget_categories.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-orange-100 text-[#C2410C]">
                {budget_categories.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("expenses")}
            className={`flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "expenses"
                ? "border-[#F97316] text-[#EA580C]"
                : "border-transparent text-[#6B7280] hover:text-[#1F2937]"
            }`}
          >
            <Receipt size={16} />
            <span>Catatan Pribadi</span>
            {expenses.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800">
                {expenses.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ── TAB CONTENT ──────────────────────────────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">
        {/* ── TAB 1: OVERVIEW (ITINERARY & TRANSPORTATION) ────────────────────── */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Description Card if available */}
            {trip.description && (
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs">
                <h3 className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">
                  Catatan dari Pembuat Trip
                </h3>
                <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">
                  {trip.description}
                </p>
              </div>
            )}

            {/* Transportation Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1F2937] flex items-center gap-2">
                  <Plane size={16} className="text-[#F97316]" />
                  <span>Transportasi Perjalanan ({transportations.length})</span>
                </h3>
              </div>

              {transportations.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white border border-[#E5E7EB] text-center text-xs text-[#6B7280]">
                  Belum ada moda transportasi yang dicatat oleh pengelola trip.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {transportations.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="p-2 rounded-xl bg-orange-50 text-[#EA580C]">
                            {getTransportIcon(item.type)}
                          </span>
                          <div>
                            <span className="text-xs font-bold text-[#1F2937] capitalize block">
                              {item.type}
                            </span>
                            {item.provider && (
                              <span className="text-[11px] text-[#6B7280]">{item.provider}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
                        <div>
                          <span className="text-[10px] text-[#9CA3AF] block">Berangkat</span>
                          <span className="font-semibold text-[#1F2937]">{item.departure || "-"}</span>
                          {item.departure_time && (
                            <span className="text-[11px] text-[#6B7280] block">
                              {item.departure_time}
                            </span>
                          )}
                        </div>
                        <ChevronRight size={14} className="text-[#9CA3AF]" />
                        <div className="text-right">
                          <span className="text-[10px] text-[#9CA3AF] block">Tujuan</span>
                          <span className="font-semibold text-[#1F2937]">{item.destination || "-"}</span>
                          {item.arrival_time && (
                            <span className="text-[11px] text-[#6B7280] block">{item.arrival_time}</span>
                          )}
                        </div>
                      </div>

                      {item.description && (
                        <p className="text-[11px] text-[#6B7280] pt-1 border-t border-gray-50 italic">
                          {item.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Itinerary Agendas Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1F2937] flex items-center gap-2">
                  <Calendar size={16} className="text-[#F97316]" />
                  <span>Jadwal Agenda Harian ({itineraries.length})</span>
                </h3>
              </div>

              {itineraries.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white border border-[#E5E7EB] text-center text-xs text-[#6B7280]">
                  Belum ada agenda yang disusun oleh pengelola trip.
                </div>
              ) : (
                <div className="space-y-3">
                  {itineraries.map((agenda, index) => (
                    <div
                      key={agenda.id}
                      className="p-4 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs flex items-start gap-3.5"
                    >
                      <div className="w-8 h-8 rounded-xl bg-orange-100 text-[#EA580C] font-bold text-xs flex items-center justify-center shrink-0">
                        {index + 1}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <h4 className="text-sm font-bold text-[#1F2937]">{agenda.activity}</h4>
                          <div className="flex items-center gap-2 text-xs text-[#6B7280]">
                            {agenda.date && (
                              <span className="flex items-center gap-1 font-medium">
                                <Calendar size={12} className="text-[#F97316]" />
                                {new Date(agenda.date).toLocaleDateString("id-ID", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </span>
                            )}
                            {agenda.time && (
                              <span className="flex items-center gap-1 font-mono font-medium">
                                <Clock size={12} className="text-[#F97316]" />
                                {agenda.time}
                              </span>
                            )}
                          </div>
                        </div>

                        {agenda.location && (
                          <p className="text-xs text-[#6B7280] flex items-center gap-1">
                            <MapPin size={12} className="text-[#9CA3AF]" />
                            <span>{agenda.location}</span>
                          </p>
                        )}

                        {agenda.description && (
                          <p className="text-xs text-[#4B5563] pt-1 leading-relaxed">
                            {agenda.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Patungan Biaya Quick Overview */}
            {budget_categories.length > 0 && (
              <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#F3F4F6]">
                  <div>
                    <h3 className="text-sm font-bold text-[#1F2937] flex items-center gap-2">
                      <Wallet size={16} className="text-[#F97316]" />
                      <span>Estimasi Patungan Biaya</span>
                    </h3>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      Estimasi acuan yang perlu disiapkan tiap orang untuk perjalanan ini.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("budget")}
                    className="text-xs font-bold text-[#F97316] hover:text-[#EA580C] flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>Lihat Rincian</span>
                    <ChevronRight size={14} />
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-orange-50/50 border border-orange-100">
                  <div>
                    <span className="text-[11px] font-bold text-[#9A3412] uppercase tracking-wider block">
                      Total Estimasi Tiap Orang
                    </span>
                    <span className="text-xl font-extrabold text-[#9A3412] tracking-tight">
                      {formatRupiah(totalEstimasiAcuan)}
                    </span>
                  </div>
                  <div className="text-xs text-[#6B7280] sm:text-right">
                    <span>{budget_categories.length} pos acuan biaya perjalanan</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {budget_categories.slice(0, 6).map((cat) => (
                    <div
                      key={cat.id}
                      className="p-3 rounded-xl border border-gray-100 bg-[#FAFAFA] text-xs flex justify-between items-center"
                    >
                      <span className="font-medium text-[#374151] truncate mr-2">
                        {cat.name}
                      </span>
                      <span className="font-bold text-[#1F2937] shrink-0">
                        {formatRupiah(Number(cat.allocated_amount || 0))}
                      </span>
                    </div>
                  ))}
                </div>

                {budget_categories.length > 6 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("budget")}
                    className="w-full py-2 text-xs font-medium text-gray-500 hover:text-gray-700 bg-gray-50 rounded-xl transition-colors cursor-pointer"
                  >
                    +{budget_categories.length - 6} pos biaya lainnya... Klik untuk rincian
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: CHECKLISTS (ADMIN REFERENCE & PERSONAL 5-ITEM) ───────────── */}
        {activeTab === "checklists" && checklistsData && (
          <div className="space-y-6">
            {/* 1. Admin Reference Checklist (Shared, Read-Only for member) */}
            <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#F3F4F6]">
                <div>
                  <h3 className="text-sm font-bold text-[#1F2937] flex items-center gap-1.5">
                    <Lock size={14} className="text-amber-500" />
                    <span>Checklist Referensi Admin / Tim</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                      Read-Only
                    </span>
                  </h3>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Daftar persiapan bersama yang ditetapkan oleh pengelola perjalanan.
                  </p>
                </div>
                <span className="text-xs font-bold text-[#9CA3AF]">
                  {checklistsData.admin_checklists.length} Item
                </span>
              </div>

              {checklistsData.admin_checklists.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#9CA3AF]">
                  Belum ada checklist referensi bersama dari pengelola trip.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {checklistsData.admin_checklists.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-[#FAFAFA] border border-gray-200/80 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                        <span className="text-xs font-medium text-[#374151] truncate">
                          {item.item}
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-400 italic shrink-0">Panduan</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Personal Member Checklist (Max 5 items, Interactive) */}
            <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#F3F4F6]">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#1F2937] flex items-center gap-1.5">
                      <CheckSquare size={16} className="text-[#F97316]" />
                      <span>Checklist Pribadimu</span>
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-bold border ${
                        checklistsData.summary.total_personal >= 5
                          ? "bg-red-50 text-red-700 border-red-200"
                          : "bg-orange-50 text-[#C2410C] border-orange-200"
                      }`}
                    >
                      {checklistsData.summary.total_personal}/5 Item
                    </span>
                  </div>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Susun hingga 5 perlengkapan atau persiapan pribadimu untuk perjalanan ini.
                  </p>
                </div>

                {/* Progress bar */}
                <div className="w-full sm:w-36 bg-gray-100 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-[#F97316] h-full transition-all duration-300"
                    style={{
                      width: `${(checklistsData.summary.completed_personal / (checklistsData.summary.total_personal || 1)) * 100}%`,
                    }}
                  />
                </div>
              </div>

              {/* Add Personal Checklist Form */}
              <form onSubmit={handleAddChecklist} className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    disabled={isAddingChecklist || checklistsData.summary.total_personal >= 5}
                    value={newChecklistItem}
                    onChange={(e) => {
                      setNewChecklistItem(e.target.value);
                      if (checklistError) setChecklistError(null);
                    }}
                    placeholder={
                      checklistsData.summary.total_personal >= 5
                        ? "Batas maksimal 5 item tercapai"
                        : "Tambah persiapan pribadi (contoh: Obat pribadi, Jaket tebal)..."
                    }
                    className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] placeholder-[#9CA3AF] focus:border-[#F97316] focus:outline-none disabled:bg-gray-50 disabled:cursor-not-allowed transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={isAddingChecklist || checklistsData.summary.total_personal >= 5}
                    className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-xl transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed shrink-0 cursor-pointer shadow-xs"
                  >
                    {isAddingChecklist ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Plus size={15} />
                    )}
                    <span>Tambah</span>
                  </button>
                </div>
                {checklistError && (
                  <p className="text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle size={12} />
                    <span>{checklistError}</span>
                  </p>
                )}
              </form>

              {/* List of Personal Checklists */}
              {checklistsData.personal_checklists.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#9CA3AF] border border-dashed border-[#E5E7EB] rounded-xl">
                  Belum ada checklist pribadi. Masukkan item di atas untuk mulai menyusun persiapanmu.
                </div>
              ) : (
                <div className="space-y-2">
                  {checklistsData.personal_checklists.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                        item.is_completed
                          ? "bg-emerald-50/40 border-emerald-200/80"
                          : "bg-white border-gray-200/80 hover:border-gray-300"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleChecklist(item.id, item.is_completed)}
                        className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer group"
                      >
                        {item.is_completed ? (
                          <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                        ) : (
                          <Circle
                            size={18}
                            className="text-gray-300 group-hover:text-[#F97316] shrink-0 transition-colors"
                          />
                        )}
                        <span
                          className={`text-xs sm:text-sm font-medium transition-colors truncate ${
                            item.is_completed
                              ? "line-through text-gray-400"
                              : "text-[#1F2937]"
                          }`}
                        >
                          {item.item}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteChecklist(item.id, item.item)}
                        className="text-gray-400 hover:text-red-500 p-1 rounded-md transition-colors cursor-pointer"
                        title="Hapus checklist pribadi"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── TAB 3: PATUNGAN BIAYA (ACUAN BERSAMA) ──────────────────────────── */}
        {activeTab === "budget" && (
          <div className="space-y-6 max-w-2xl mx-auto">
            {/* Header section matching receipt style */}
            <div className="flex items-center justify-between text-xs pb-1">
              <span className="font-bold tracking-widest text-xs uppercase text-[#4B5563]">
                Patungan Biaya
              </span>
              <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                ✓ Acuan Resmi
              </span>
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
                Patungan biaya
              </h2>
              <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] mt-1">
                Estimasi yang perlu disiapkan tiap orang
              </p>
            </div>

            {/* Receipt Card */}
            <div className="bg-white rounded-3xl border border-[#E5E7EB] shadow-xs p-6 sm:p-8 space-y-6">
              {budget_categories.length === 0 ? (
                <div className="text-center py-10 text-xs text-[#9CA3AF]">
                  Belum ada pos acuan patungan yang ditambahkan oleh pengelola trip.
                </div>
              ) : (
                <>
                  <div className="space-y-4 sm:space-y-5">
                    {budget_categories.map((cat) => (
                      <div key={cat.id} className="space-y-1">
                        <div className="flex items-baseline justify-between text-sm sm:text-base">
                          <span className="font-semibold text-[#1F2937] shrink-0">
                            {cat.name}
                          </span>
                          <div className="flex-1 mx-2 sm:mx-3 border-b-2 border-dotted border-gray-300 relative -top-1" />
                          <span className="font-bold text-[#1F2937] tracking-tight shrink-0 tabular-nums">
                            {formatRupiah(Number(cat.allocated_amount || 0))}
                          </span>
                        </div>
                        {cat.notes && (
                          <p className="text-xs text-[#6B7280] leading-relaxed pr-8">
                            {cat.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Divider */}
                  <div className="border-t-2 border-gray-200 pt-5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-lg sm:text-xl font-extrabold text-[#111827]">
                        Total
                      </span>
                      <span className="text-xl sm:text-2xl font-black text-[#9A3412] tracking-tight tabular-nums">
                        {formatRupiah(totalEstimasiAcuan)}
                      </span>
                    </div>
                  </div>

                  {/* Tip Footer / Trip budget notes */}
                  {tripData.trip.budget_notes ? (
                    <div className="pt-4 border-t border-dashed border-gray-200">
                      <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                        {tripData.trip.budget_notes}
                      </p>
                    </div>
                  ) : (
                    <div className="pt-4 border-t border-dashed border-gray-200">
                      <p className="text-xs text-[#6B7280] italic leading-relaxed">
                        Bawa dana cadangan lebih agar santai dan tenang selama berlibur.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Informational callout card */}
            <div className="p-4 sm:p-5 rounded-2xl bg-orange-50/60 border border-orange-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-[#9A3412] flex items-center gap-1.5">
                  <Info size={14} />
                  <span>Informasi untuk Member</span>
                </h4>
                <p className="text-xs text-[#7C2D12] leading-relaxed">
                  Rincian biaya di atas adalah estimasi yang perlu kamu siapkan. Catat pengeluaran aslimu di tab Catatan Pribadi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("expenses")}
                className="px-4 py-2 text-xs font-bold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-xl transition-all shadow-xs shrink-0 cursor-pointer"
              >
                Catatan Pengeluaran Pribadi →
              </button>
            </div>
          </div>
        )}

        {/* ── TAB 4: PERSONAL EXPENSES TRACKER ────────────────────────────────── */}
        {activeTab === "expenses" && (
          <div className="space-y-6">
            {/* Personal Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs space-y-1">
                <span className="text-xs text-[#6B7280] font-medium block">
                  Total Catatan Pengeluaranmu
                </span>
                <span className="text-xl sm:text-2xl font-bold text-[#1F2937] tracking-tight block">
                  {formatRupiah(totalPersonalSpent)}
                </span>
                <span className="text-[11px] text-gray-500 block">
                  {expenses.length} transaksi pribadi tercatat
                </span>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs space-y-1">
                <span className="text-xs text-[#6B7280] font-medium block">
                  Acuan Patungan Trip
                </span>
                <span className="text-xl sm:text-2xl font-bold text-[#1F2937] tracking-tight block">
                  {formatRupiah(totalEstimasiAcuan)}
                </span>
                <span className="text-[11px] text-gray-500 block">
                  Estimasi acuan per orang ({budget_categories.length} pos)
                </span>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#6B7280] block">
                    Sifat Catatan
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Mandiri
                  </span>
                </div>
                <span className="text-sm font-semibold text-[#1F2937] block pt-1">
                  Catatan Pribadi Member
                </span>
                <span className="text-[11px] text-gray-500 block leading-tight">
                  Khusus catatanmu sendiri, tidak mempengaruhi kalkulasi acuan grup.
                </span>
              </div>
            </div>

            {/* Add Expense Form */}
            <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-[#1F2937] flex items-center gap-1.5 pb-2 border-b border-[#F3F4F6]">
                <Plus size={16} className="text-[#F97316]" />
                <span>Catat Pengeluaran Pribadi Baru</span>
              </h3>

              <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#374151] mb-1">
                    Deskripsi / Keperluan <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    disabled={isAddingExpense}
                    value={expenseDesc}
                    onChange={(e) => setExpenseDesc(e.target.value)}
                    placeholder="Contoh: Makan siang nasi liwet, Tiket masuk wisata"
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] focus:border-[#F97316] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#374151] mb-1">
                    Kategori Anggaran <span className="text-red-500">*</span>
                  </label>
                  <select
                    disabled={isAddingExpense}
                    value={expenseCategoryId}
                    onChange={(e) => setExpenseCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] focus:border-[#F97316] focus:outline-none"
                  >
                    <option value="">-- Pilih Kategori --</option>
                    {budget_categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#374151] mb-1">
                    Nominal (Rp) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    disabled={isAddingExpense}
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    placeholder="Contoh: 50000"
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] focus:border-[#F97316] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#374151] mb-1">
                    Tanggal Transaksi <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    disabled={isAddingExpense}
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] focus:border-[#F97316] focus:outline-none"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={isAddingExpense}
                    className="w-full py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-xl transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
                  >
                    {isAddingExpense ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Plus size={15} />
                    )}
                    <span>Simpan Pengeluaran</span>
                  </button>
                </div>

                {expenseError && (
                  <p className="sm:col-span-2 text-xs text-red-600 flex items-center gap-1 mt-1">
                    <AlertCircle size={12} />
                    <span>{expenseError}</span>
                  </p>
                )}
              </form>
            </div>

            {/* Expenses List */}
            <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-[#1F2937] flex items-center justify-between pb-2 border-b border-[#F3F4F6]">
                <span>Daftar Pengeluaran Pribadi</span>
                <span className="text-xs font-normal text-[#6B7280]">
                  {expenses.length} Transaksi
                </span>
              </h3>

              {expenses.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#9CA3AF]">
                  Belum ada pengeluaran pribadi yang dicatat.
                </div>
              ) : (
                <div className="space-y-2">
                  {expenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="p-3.5 rounded-xl border border-gray-100 bg-[#FAFAFA] flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <span className="font-bold text-[#1F2937] text-xs sm:text-sm block truncate">
                          {exp.description}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] text-[#6B7280]">
                          <span className="px-2 py-0.5 rounded-md bg-orange-50 text-[#C2410C] font-medium">
                            {exp.category_name || "Anggaran"}
                          </span>
                          <span>•</span>
                          <span>
                            {new Date(exp.expense_date).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-bold text-sm text-[#1F2937]">
                          {formatRupiah(Number(exp.amount))}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(exp.id, exp.description)}
                          className="text-gray-400 hover:text-red-500 p-1 rounded-md transition-colors cursor-pointer"
                          title="Hapus pengeluaran"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MemberTripPage() {
  return (
    <ToastProvider>
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#FFFBF8] flex items-center justify-center">
            <Loader2 className="animate-spin text-[#F97316]" size={36} />
          </div>
        }
      >
        <MemberTripContent />
      </Suspense>
    </ToastProvider>
  );
}
