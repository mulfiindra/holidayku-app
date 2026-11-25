"use client";

import { useEffect, useState, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter, useParams, useSearchParams } from "next/navigation";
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
  LogOut,
  AlertCircle,
  Loader2,
  Sparkles,
  ChevronRight,
  Info,
  Users,
  User,
  ShieldCheck,
  Check,
} from "lucide-react";
import type {
  MemberTripDetails,
  MemberChecklistsData,
  MemberExpenseItem,
  MemberChecklistItem,
} from "@/lib/members";
import { useToast } from "@/context/ToastContext";
import { useLocale } from "@/context/LocaleContext";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

function MemberTripContent() {
  const { locale, dict, formatCurrency, formatDate } = useLocale();
  const routeParams = useParams();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const rawCode = typeof routeParams?.code === "string" ? routeParams.code : Array.isArray(routeParams?.code) ? routeParams.code[0] : "";
  const code = decodeURIComponent(rawCode || "").trim();
  const router = useRouter();
  const { showToast } = useToast();

  const isTripUuid = useMemo(
    () => /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(code),
    [code]
  );

  const getApiUrl = (endpoint: string) => {
    if (isTripUuid) {
      const sep = endpoint.includes("?") ? "&" : "?";
      return `${endpoint}${sep}trip_id=${encodeURIComponent(code)}`;
    }
    return endpoint;
  };

  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [tripData, setTripData] = useState<MemberTripDetails | null>(null);
  const [checklistsData, setChecklistsData] = useState<MemberChecklistsData | null>(null);
  const [checklistFilter, setChecklistFilter] = useState<"all" | "pending" | "completed">("all");
  const [togglingChecklistIds, setTogglingChecklistIds] = useState<Set<string>>(new Set());
  const [expenses, setExpenses] = useState<MemberExpenseItem[]>([]);
  const [activeTab, setActiveTab] = useState<"overview" | "checklists" | "budget" | "expenses">(() => {
    if (tabParam === "checklists" || tabParam === "budget" || tabParam === "expenses") {
      return tabParam;
    }
    return "overview";
  });

  const allChecklistItems = useMemo(() => checklistsData?.items || [], [checklistsData?.items]);
  const filteredChecklistItems = useMemo(() => {
    if (checklistFilter === "pending") {
      return allChecklistItems.filter((i) => !i.is_completed);
    }
    if (checklistFilter === "completed") {
      return allChecklistItems.filter((i) => i.is_completed);
    }
    return allChecklistItems;
  }, [allChecklistItems, checklistFilter]);

  const totalChecklistCount = checklistsData?.summary?.total_items ?? allChecklistItems.length;
  const completedChecklistCount =
    checklistsData?.summary?.completed_items ?? allChecklistItems.filter((i) => i.is_completed).length;
  const pendingChecklistCount =
    checklistsData?.summary?.pending_items ?? totalChecklistCount - completedChecklistCount;
  const progressChecklistPercent =
    checklistsData?.summary?.progress_percentage ??
    (totalChecklistCount > 0
      ? Number(((completedChecklistCount / totalChecklistCount) * 100).toFixed(1))
      : 0);
  const personalChecklistCount =
    checklistsData?.summary?.personal_count ??
    allChecklistItems.filter((i) => i.source === "personal").length;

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
      if (!isTripUuid) {
        // 1. Regular Member flow: Authenticate member access code
        const authRes = await fetch("/api/member/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: code.toUpperCase() }),
        });

        const authJson = await authRes.json();
        if (!authRes.ok || authJson.status !== "success") {
          setAuthError(
            authJson.message ||
              (locale === "id"
                ? "Kode akses tidak valid atau tidak aktif."
                : "Access code is invalid or inactive.")
          );
          setIsLoading(false);
          return;
        }
      }

      // 2. Fetch Trip Details
      const tripRes = await fetch(getApiUrl("/api/member/trip"));
      const tripJson = await tripRes.json();
      if (!tripRes.ok || tripJson.status !== "success") {
        setAuthError(
          tripJson.message ||
            (isTripUuid
              ? locale === "id"
                ? "Sesi Admin tidak valid atau Anda tidak memiliki akses ke perjalanan ini."
                : "Invalid Admin session or you do not have access to this trip."
              : locale === "id"
              ? "Gagal memuat informasi perjalanan."
              : "Failed to load trip information.")
        );
        setIsLoading(false);
        return;
      }
      setTripData(tripJson.data);

      // 3. Fetch Checklists
      const checkRes = await fetch(getApiUrl("/api/member/checklists"));
      const checkJson = await checkRes.json();
      if (checkRes.ok && checkJson.status === "success") {
        const items: MemberChecklistItem[] = checkJson.items || checkJson.data || [];
        setChecklistsData({
          items,
          admin_checklists: checkJson.admin_checklists || [],
          personal_checklists: checkJson.personal_checklists || [],
          summary: checkJson.summary || {
            total_items: items.length,
            completed_items: items.filter((i) => i.is_completed).length,
            pending_items: items.filter((i) => !i.is_completed).length,
            progress_percentage:
              items.length > 0
                ? Number(((items.filter((i) => i.is_completed).length / items.length) * 100).toFixed(1))
                : 0,
            personal_count: items.filter((i) => i.source === "personal").length,
            max_personal: 5,
            can_add_personal: items.filter((i) => i.source === "personal").length < 5,
            total_personal: items.filter((i) => i.source === "personal").length,
            completed_personal: items.filter((i) => i.source === "personal" && i.is_completed).length,
          },
        });
      }

      // 4. Fetch Expenses
      const expRes = await fetch(getApiUrl("/api/member/expenses"));
      const expJson = await expRes.json();
      if (expRes.ok && expJson.status === "success") {
        setExpenses(expJson.data || []);
      }
    } catch (err) {
      console.error("[Member Page Load Error]", err);
      setAuthError(
        locale === "id"
          ? "Gagal menghubungkan ke server. Silakan muat ulang halaman."
          : "Failed to connect to the server. Please reload the page."
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [code, isTripUuid]);

  // Handle Logout
  const handleLogout = async () => {
    try {
      await fetch("/api/member/logout", { method: "POST" });
      router.push("/");
    } catch (err) {
      router.push("/");
    }
  };

  // Toggle checklist status (works for both trip and personal items)
  const handleToggleChecklist = async (item: MemberChecklistItem) => {
    if (!checklistsData) return;

    const nextCompleted = !item.is_completed;
    setTogglingChecklistIds((prev) => new Set(prev).add(item.id));

    // Optimistic UI update
    setChecklistsData((prev) => {
      if (!prev) return null;
      const updatedItems = (prev.items || []).map((c) =>
        c.id === item.id ? { ...c, is_completed: nextCompleted } : c
      );
      const totalCount = updatedItems.length;
      const completedCount = updatedItems.filter((c) => c.is_completed).length;
      const pendingCount = totalCount - completedCount;
      const progressPercent =
        totalCount > 0 ? Number(((completedCount / totalCount) * 100).toFixed(1)) : 0;

      return {
        ...prev,
        items: updatedItems,
        summary: {
          ...prev.summary,
          total_items: totalCount,
          completed_items: completedCount,
          pending_items: pendingCount,
          progress_percentage: progressPercent,
        },
      };
    });

    try {
      const res = await fetch(getApiUrl(`/api/member/checklists/${encodeURIComponent(item.id)}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_completed: nextCompleted }),
      });
      const data = await res.json();

      if (res.status === 404) {
        showToast({
          type: "error",
          title: locale === "id" ? "Item Tidak Tersedia" : "Item Unavailable",
          message:
            locale === "id"
              ? "Item checklist ini sudah tidak ada atau telah dihapus oleh Admin."
              : "This checklist item no longer exists or has been removed by the Admin.",
        });
        await loadChecklistsOnly();
      } else if (!res.ok || data.status !== "success") {
        showToast({
          type: "error",
          title: locale === "id" ? "Gagal Mengubah Status" : "Failed to Update Status",
          message:
            data.message ||
            (locale === "id"
              ? "Gagal memperbarui status checklist."
              : "Failed to update checklist status."),
        });
        await loadChecklistsOnly();
      }
    } catch (err) {
      console.error("[Toggle Checklist Error]", err);
      showToast({
        type: "error",
        title: locale === "id" ? "Gangguan Jaringan" : "Network Error",
        message:
          locale === "id"
            ? "Terjadi kesalahan saat menghubungi server."
            : "An error occurred while contacting the server.",
      });
      await loadChecklistsOnly();
    } finally {
      setTogglingChecklistIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  // Reload only checklists
  const loadChecklistsOnly = async () => {
    try {
      const res = await fetch(getApiUrl("/api/member/checklists"));
      const json = await res.json();
      if (res.ok && json.status === "success") {
        const items: MemberChecklistItem[] = json.items || json.data || [];
        setChecklistsData({
          items,
          admin_checklists: json.admin_checklists || [],
          personal_checklists: json.personal_checklists || [],
          summary: json.summary || {
            total_items: items.length,
            completed_items: items.filter((i) => i.is_completed).length,
            pending_items: items.filter((i) => !i.is_completed).length,
            progress_percentage:
              items.length > 0
                ? Number(((items.filter((i) => i.is_completed).length / items.length) * 100).toFixed(1))
                : 0,
            personal_count: items.filter((i) => i.source === "personal").length,
            max_personal: 5,
            can_add_personal: items.filter((i) => i.source === "personal").length < 5,
            total_personal: items.filter((i) => i.source === "personal").length,
            completed_personal: items.filter((i) => i.source === "personal" && i.is_completed).length,
          },
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Add personal checklist item (strictly maximum 5 per member)
  const handleAddChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newChecklistItem.trim();
    if (!trimmed) {
      setChecklistError(
        locale === "id" ? "Nama item checklist wajib diisi." : "Checklist item name is required."
      );
      return;
    }
    if (trimmed.length > 255) {
      setChecklistError(
        locale === "id"
          ? "Nama item checklist maksimal 255 karakter."
          : "Checklist item name must be at most 255 characters."
      );
      return;
    }

    const currentPersonal =
      checklistsData?.summary?.personal_count ??
      (checklistsData?.items?.filter((i) => i.source === "personal").length ?? 0);

    if (currentPersonal >= 5) {
      setChecklistError(
        locale === "id"
          ? "Batas maksimal 5 checklist pribadi telah tercapai."
          : "Maximum limit of 5 personal checklist items has been reached."
      );
      return;
    }

    setIsAddingChecklist(true);
    setChecklistError(null);

    try {
      const res = await fetch(getApiUrl("/api/member/checklists"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item: trimmed }),
      });
      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setChecklistError(
          data.message ||
            (locale === "id"
              ? "Gagal menambahkan checklist pribadi."
              : "Failed to add personal checklist item.")
        );
        showToast({
          type: "error",
          title: locale === "id" ? "Gagal Menambahkan" : "Failed to Add",
          message:
            data.message ||
            (locale === "id" ? "Gagal menambahkan checklist." : "Failed to add checklist."),
        });
      } else {
        setNewChecklistItem("");
        showToast({
          type: "success",
          title: locale === "id" ? "Checklist Ditambahkan" : "Checklist Added",
          message:
            locale === "id"
              ? `Item "${trimmed}" berhasil ditambahkan ke checklist pribadi.`
              : `Item "${trimmed}" was added to your personal checklist.`,
        });
        await loadChecklistsOnly();
      }
    } catch (err) {
      setChecklistError(
        locale === "id"
          ? "Terjadi gangguan koneksi ke server."
          : "Connection error while reaching the server."
      );
    } finally {
      setIsAddingChecklist(false);
    }
  };

  // Delete personal checklist item
  const handleDeleteChecklist = async (id: string, name: string) => {
    try {
      const res = await fetch(getApiUrl(`/api/member/checklists/${encodeURIComponent(id)}`), { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || data.status !== "success") {
        showToast({
          type: "error",
          title: locale === "id" ? "Gagal Menghapus" : "Failed to Delete",
          message:
            data.message ||
            (locale === "id"
              ? "Gagal menghapus item checklist pribadi."
              : "Failed to delete personal checklist item."),
        });
      } else {
        showToast({
          type: "success",
          title: locale === "id" ? "Checklist Dihapus" : "Checklist Deleted",
          message:
            locale === "id"
              ? `Item "${name}" berhasil dihapus.`
              : `Item "${name}" has been deleted.`,
        });
        await loadChecklistsOnly();
      }
    } catch (err) {
      console.error(err);
      showToast({
        type: "error",
        title: locale === "id" ? "Kesalahan Jaringan" : "Network Error",
        message:
          locale === "id"
            ? "Terjadi kesalahan saat menghubungi server."
            : "An error occurred while contacting the server.",
      });
    }
  };

  // Reload only expenses
  const loadExpensesOnly = async () => {
    try {
      const res = await fetch(getApiUrl("/api/member/expenses"));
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
      const tripRes = await fetch(getApiUrl("/api/member/trip"));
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
      setExpenseError(
        locale === "id" ? "Deskripsi pengeluaran wajib diisi." : "Expense description is required."
      );
      return;
    }
    if (!expenseCategoryId) {
      setExpenseError(
        locale === "id" ? "Pilih kategori anggaran." : "Please select a budget category."
      );
      return;
    }
    const num = Number(expenseAmount);
    if (isNaN(num) || num <= 0) {
      setExpenseError(
        locale === "id"
          ? "Nominal pengeluaran harus lebih dari 0."
          : "Expense amount must be greater than 0."
      );
      return;
    }
    if (!expenseDate) {
      setExpenseError(
        locale === "id" ? "Tanggal pengeluaran wajib diisi." : "Expense date is required."
      );
      return;
    }

    setIsAddingExpense(true);
    setExpenseError(null);

    try {
      const res = await fetch(getApiUrl("/api/member/expenses"), {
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
        setExpenseError(
          data.message ||
            (locale === "id" ? "Gagal mencatat pengeluaran." : "Failed to record expense.")
        );
      } else {
        setExpenseDesc("");
        setExpenseAmount("");
        setExpenseDate("");
        showToast({
          type: "success",
          title: locale === "id" ? "Pengeluaran Dicatat" : "Expense Recorded",
          message:
            locale === "id"
              ? `${formatCurrency(num)} berhasil dicatat ke pengeluaran pribadimu.`
              : `${formatCurrency(num)} has been recorded to your personal expenses.`,
        });
        loadExpensesOnly();
        loadTripDataOnly();
      }
    } catch (err) {
      setExpenseError(
        locale === "id" ? "Terjadi gangguan koneksi." : "A connection error occurred."
      );
    } finally {
      setIsAddingExpense(false);
    }
  };

  // Delete personal expense
  const handleDeleteExpense = async (id: string, desc: string) => {
    try {
      const res = await fetch(getApiUrl(`/api/member/expenses/${encodeURIComponent(id)}`), { method: "DELETE" });
      if (res.ok) {
        showToast({
          type: "success",
          title: locale === "id" ? "Pengeluaran Dihapus" : "Expense Deleted",
          message:
            locale === "id"
              ? `Pengeluaran "${desc}" berhasil dihapus.`
              : `Expense "${desc}" has been deleted.`,
        });
        loadExpensesOnly();
        loadTripDataOnly();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const formatRupiah = (val: number) => formatCurrency(val);

  const getTransportIcon = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes("pesawat") || t.includes("flight") || t.includes("air")) return <Plane size={16} />;
    if (t.includes("kereta") || t.includes("train")) return <Train size={16} />;
    if (t.includes("mobil") || t.includes("rental") || t.includes("car")) return <Car size={16} />;
    if (t.includes("kapal") || t.includes("boat") || t.includes("ferry")) return <Ship size={16} />;
    return <Bus size={16} />;
  };

  const formatTransportDateTime = (val: string | null | undefined) => {
    if (!val) return null;
    try {
      const trimmed = val.trim();
      // If it's pure time format (HH:mm or HH:mm:ss)
      if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(trimmed)) {
        const parts = trimmed.split(":");
        return `${parts[0].padStart(2, "0")}:${parts[1].padStart(2, "0")}`;
      }
      const d = new Date(trimmed);
      if (isNaN(d.getTime())) return val;

      const dateStr = formatDate(d, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      const hours = String(d.getHours()).padStart(2, "0");
      const minutes = String(d.getMinutes()).padStart(2, "0");

      return `${dateStr}, ${hours}:${minutes}`;
    } catch {
      return val;
    }
  };

  const formatAgendaTime = (timeStr: string | null | undefined) => {
    if (!timeStr) return null;
    const str = timeStr.trim();
    if (str.includes("T")) {
      try {
        const d = new Date(str);
        if (!isNaN(d.getTime())) {
          const hours = String(d.getHours()).padStart(2, "0");
          const minutes = String(d.getMinutes()).padStart(2, "0");
          return `${hours}:${minutes}`;
        }
      } catch {
        // fallback
      }
    }
    const parts = str.split(":");
    if (parts.length >= 2) {
      return `${parts[0].padStart(2, "0")}:${parts[1].padStart(2, "0")}`;
    }
    return str;
  };

  const formatDateClean = (dateStr: string | null | undefined) => {
    if (!dateStr) return "";
    try {
      const cleanDate = dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
      return formatDate(`${cleanDate}T00:00:00`, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  // ── LOADING STATE ──────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FDFBF9] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#F97316] mb-4 shadow-xs">
          <Loader2 size={32} className="animate-spin" />
        </div>
        <h2 className="text-xl font-bold text-[#1F2937] mb-1">
          {isTripUuid
            ? locale === "id"
              ? "Memuat Rencana Perjalanan..."
              : "Loading Trip Plan..."
            : locale === "id"
            ? "Memverifikasi Akses Member..."
            : "Verifying Member Access..."}
        </h2>
        <p className="text-sm text-[#6B7280] max-w-sm">
          {isTripUuid ? (
            locale === "id" ? (
              "Menyiapkan rencana perjalanan liburan dan checklist pribadimu."
            ) : (
              "Preparing your holiday itinerary and personal checklist."
            )
          ) : locale === "id" ? (
            <>
              Menyiapkan rencana perjalanan liburanmu dengan kode <span className="font-mono font-bold text-[#EA580C]">{code}</span>.
            </>
          ) : (
            <>
              Preparing your holiday itinerary with access code <span className="font-mono font-bold text-[#EA580C]">{code}</span>.
            </>
          )}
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
        <h2 className="text-2xl font-bold text-[#1F2937] mb-2">
          {locale === "id" ? "Akses Tidak Ditemukan" : "Access Not Found"}
        </h2>
        <p className="text-sm text-[#6B7280] max-w-md mb-6 leading-relaxed">
          {authError ||
            (isTripUuid
              ? locale === "id"
                ? "Data perjalanan tidak ditemukan atau Anda tidak memiliki izin untuk mengakses trip ini."
                : "Trip data was not found or you do not have permission to access this trip."
              : locale === "id"
              ? "Kode akses perjalanan tidak valid atau telah dinonaktifkan oleh pemilik trip."
              : "The trip access code is invalid or has been deactivated by the trip owner.")}
        </p>
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <Link
            href={isTripUuid ? "/dashboard/checklist" : "/"}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold transition-colors shadow-xs"
          >
            {isTripUuid
              ? locale === "id"
                ? "Kembali ke Master Checklist"
                : "Back to Master Checklist"
              : locale === "id"
              ? "Kembali ke Landing Page"
              : "Back to Landing Page"}
          </Link>
          <button
            type="button"
            onClick={loadAllData}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white border border-[#E5E7EB] hover:bg-gray-50 text-[#374151] text-xs font-semibold transition-colors cursor-pointer"
          >
            {locale === "id" ? "Coba Lagi" : "Try Again"}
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


  return (
    <div className="min-h-screen bg-[#FDFBF9] dark:bg-gray-950 text-[#1F2937] dark:text-gray-100 pb-16 transition-colors duration-200">
      {/* ── TOP HEADER / NAVBAR ──────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-[#E5E7EB] dark:border-gray-800 transition-colors">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-orange-100 dark:bg-orange-950/60 text-[#EA580C] dark:text-orange-400">
              <Compass size={20} />
            </span>
            <span className="text-lg font-bold text-[#1F2937] dark:text-white tracking-tight">Holidayku</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <LanguageSwitcher />
            <ThemeSwitcher />

            {member.role === "admin" ? (
              <>
                <Link
                  href={`/dashboard/checklist?tripId=${encodeURIComponent(trip.id)}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-gray-800 text-[#EA580C] dark:text-orange-400 border border-orange-200 dark:border-gray-700 hover:bg-orange-50 dark:hover:bg-gray-700 transition-colors shadow-2xs"
                  title={locale === "id" ? "Kembali ke master checklist pengelola trip" : "Back to trip organizer master checklist"}
                >
                  <ShieldCheck size={14} />
                  <span className="hidden sm:inline">{locale === "id" ? "Master Checklist Admin" : "Admin Checklist Master"}</span>
                </Link>

                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-50 dark:bg-orange-950/40 border border-orange-200/60 dark:border-orange-900/40">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-semibold text-orange-950 dark:text-orange-300">
                    {locale === "id" ? "Mode Admin:" : "Admin Mode:"} <span className="font-bold text-[#EA580C] dark:text-orange-400">{member.name}</span>
                  </span>
                </div>

                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#6B7280] dark:text-gray-300 hover:text-[#1F2937] dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 border border-[#E5E7EB] dark:border-gray-700 transition-colors"
                  title={locale === "id" ? "Kembali ke Dashboard Utama" : "Back to Main Dashboard"}
                >
                  <span className="hidden sm:inline">Dashboard</span>
                </Link>
              </>
            ) : (
              <>
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-50 dark:bg-orange-950/40 border border-orange-200/60 dark:border-orange-900/40">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-semibold text-orange-950 dark:text-orange-300">
                    {locale === "id" ? "Mode Member:" : "Member Mode:"} <span className="font-bold text-[#EA580C] dark:text-orange-400">{member.name}</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#6B7280] dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 border border-[#E5E7EB] dark:border-gray-700 transition-colors cursor-pointer"
                  title={locale === "id" ? "Keluar dari mode member" : "Exit member mode"}
                >
                  <LogOut size={13} />
                  <span className="hidden sm:inline">{locale === "id" ? "Ganti Kode" : "Change Code"}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── HERO BANNER WITH PERSONAL GREETING ───────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-[#FFF7ED] via-[#FFEDD5] to-[#FED7AA] dark:from-orange-950/40 dark:via-gray-900 dark:to-orange-950/20 border border-orange-200/80 dark:border-orange-900/40 p-6 sm:p-8 shadow-xs">
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 dark:bg-gray-800/80 text-[#C2410C] dark:text-orange-400 text-xs font-bold shadow-2xs mb-3 border border-orange-200 dark:border-gray-700">
              <Sparkles size={13} className="text-[#F97316]" />
              <span>{locale === "id" ? "Akses Liburan Pribadi" : "Personal Holiday Access"}</span>
            </div>

            {/* MANDATORY PERSONAL GREETING */}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#7C2D12] dark:text-orange-200 tracking-tight leading-snug mb-2">
              {locale === "id" ? `Halo, ${member.name}! 👋` : `Hi, ${member.name}! 👋`}
            </h1>
            <p className="text-sm sm:text-base text-[#9A3412] dark:text-orange-300/90 font-medium leading-relaxed mb-6">
              {locale === "id"
                ? `Berikut rencana perjalanan liburanmu ke `
                : `Here is your holiday itinerary to `}
              <span className="font-bold underline decoration-[#F97316] decoration-2 underline-offset-4">
                {trip.destination}
              </span>
              {locale === "id"
                ? `. Simpan checklist dan catat pengeluaran pribadimu di sini.`
                : `. Keep your checklist and track your personal expenses here.`}
            </p>

            {/* Quick Trip Badges */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-3 py-1.5 rounded-xl bg-white/90 dark:bg-gray-800 text-[#374151] dark:text-gray-200 font-semibold border border-orange-200/60 dark:border-gray-700 flex items-center gap-1.5 shadow-2xs">
                <MapPin size={13} className="text-[#F97316]" />
                {trip.destination}
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-white/90 dark:bg-gray-800 text-[#374151] dark:text-gray-200 font-semibold border border-orange-200/60 dark:border-gray-700 flex items-center gap-1.5 shadow-2xs">
                <Calendar size={13} className="text-[#F97316]" />
                {formatDateClean(trip.start_date)} - {formatDateClean(trip.end_date)}
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-white/90 dark:bg-gray-800 text-[#374151] dark:text-gray-200 font-semibold border border-orange-200/60 dark:border-gray-700 font-mono text-[#C2410C] dark:text-orange-400 shadow-2xs">
                Trip: {trip.trip_code}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── TABS NAVIGATION ──────────────────────────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">
        <div className="flex items-center gap-1.5 sm:gap-2 border-b border-[#E5E7EB] dark:border-gray-800 pb-px overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "overview"
                ? "border-[#F97316] text-[#EA580C] dark:text-[#F97316]"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
            }`}
          >
            <Compass size={16} />
            <span>{locale === "en" ? "Plan & Agenda" : "Rencana & Agenda"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("checklists")}
            className={`flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "checklists"
                ? "border-[#F97316] text-[#EA580C] dark:text-[#F97316]"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
            }`}
          >
            <CheckSquare size={16} />
            <span>Checklist</span>
            {checklistsData && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 dark:bg-orange-950/50 text-[#C2410C] dark:text-orange-300 border border-orange-200/60 dark:border-orange-800/40">
                {completedChecklistCount}/{totalChecklistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("budget")}
            className={`flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "budget"
                ? "border-[#F97316] text-[#EA580C] dark:text-[#F97316]"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
            }`}
          >
            <Wallet size={16} />
            <span>{locale === "en" ? "Shared Budget" : "Acuan Biaya"}</span>
            {budget_categories.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 dark:bg-orange-950/50 text-[#C2410C] dark:text-orange-300 border border-orange-200/60 dark:border-orange-800/40">
                {budget_categories.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("expenses")}
            className={`flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "expenses"
                ? "border-[#F97316] text-[#EA580C] dark:text-[#F97316]"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
            }`}
          >
            <Receipt size={16} />
            <span>{locale === "en" ? "Personal Notes" : "Catatan Pribadi"}</span>
            {expenses.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40">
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
                  {locale === "id" ? "Catatan dari Pembuat Trip" : "Notes from Trip Organizer"}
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
                  <span>
                    {locale === "id"
                      ? `Transportasi Perjalanan (${transportations.length})`
                      : `Trip Transportation (${transportations.length})`}
                  </span>
                </h3>
              </div>

              {transportations.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white border border-[#E5E7EB] text-center text-xs text-[#6B7280]">
                  {locale === "id"
                    ? "Belum ada moda transportasi yang dicatat oleh pengelola trip."
                    : "No transportation has been added by the trip organizer yet."}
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
                          <span className="text-[10px] text-[#9CA3AF] block">
                            {locale === "id" ? "Berangkat" : "Departure"}
                          </span>
                          <span className="font-semibold text-[#1F2937]">{item.departure || "-"}</span>
                          {item.departure_time && (
                            <span className="text-[11px] text-[#6B7280] block">
                              {formatTransportDateTime(item.departure_time)}
                            </span>
                          )}
                        </div>
                        <ChevronRight size={14} className="text-[#9CA3AF]" />
                        <div className="text-right">
                          <span className="text-[10px] text-[#9CA3AF] block">
                            {locale === "id" ? "Tujuan" : "Destination"}
                          </span>
                          <span className="font-semibold text-[#1F2937]">{item.destination || "-"}</span>
                          {item.arrival_time && (
                            <span className="text-[11px] text-[#6B7280] block">
                              {formatTransportDateTime(item.arrival_time)}
                            </span>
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
                  <span>
                    {locale === "id"
                      ? `Jadwal Agenda Harian (${itineraries.length})`
                      : `Daily Agenda Schedule (${itineraries.length})`}
                  </span>
                </h3>
              </div>

              {itineraries.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white border border-[#E5E7EB] text-center text-xs text-[#6B7280]">
                  {locale === "id"
                    ? "Belum ada agenda yang disusun oleh pengelola trip."
                    : "No itinerary activities have been added by the trip organizer yet."}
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
                                {formatDateClean(agenda.date)}
                              </span>
                            )}
                            {agenda.time && (
                              <span className="flex items-center gap-1 font-mono font-medium">
                                <Clock size={12} className="text-[#F97316]" />
                                {formatAgendaTime(agenda.time)}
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
                      <span>{locale === "id" ? "Estimasi Acuan Biaya" : "Shared Budget Estimate"}</span>
                    </h3>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      {locale === "id"
                        ? "Estimasi acuan yang perlu disiapkan tiap orang untuk perjalanan ini."
                        : "Estimated reference budget each person should prepare for this trip."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("budget")}
                    className="text-xs font-bold text-[#F97316] hover:text-[#EA580C] flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>{locale === "id" ? "Lihat Rincian" : "View Details"}</span>
                    <ChevronRight size={14} />
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-white border border-[#E5E7EB]">
                  <div>
                    <span className="text-[11px] font-bold text-[#9A3412] uppercase tracking-wider block">
                      {locale === "id" ? "Total Estimasi Tiap Orang" : "Estimated Total per Person"}
                    </span>
                    <span className="text-xl font-extrabold text-[#9A3412] tracking-tight">
                      {formatRupiah(totalEstimasiAcuan)}
                    </span>
                  </div>
                  <div className="text-xs text-[#6B7280] sm:text-right">
                    <span>
                      {locale === "id"
                        ? `${budget_categories.length} pos acuan biaya perjalanan`
                        : `${budget_categories.length} trip budget categories`}
                    </span>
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
                    {locale === "id"
                      ? `+${budget_categories.length - 6} pos biaya lainnya... Klik untuk rincian`
                      : `+${budget_categories.length - 6} more categories... Click for details`}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: UNIFIED CHECKLIST (SHARED & PERSONAL INDIVIDUAL PROGRESS) ───────────── */}
        {activeTab === "checklists" && checklistsData && (
          <div className="space-y-6">
            {/* 1. Progress Stat Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {/* Total Kebutuhan */}
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-4 sm:p-5 shadow-2xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] sm:text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {locale === "en" ? "Total Items" : "Total Kebutuhan"}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-950/40 text-[#F97316] dark:text-orange-400 flex items-center justify-center border border-orange-100 dark:border-orange-800/40">
                    <CheckSquare size={16} />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
                  {totalChecklistCount}
                </p>
                <p className="text-[10px] sm:text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  {locale === "en" ? "Trip & personal prep" : "Trip & persiapan pribadi"}
                </p>
              </div>

              {/* Selesai Disiapkan */}
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-4 sm:p-5 shadow-2xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] sm:text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {locale === "en" ? "Completed" : "Selesai Disiapkan"}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-100 dark:border-emerald-800/40">
                    <CheckCircle2 size={16} />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">
                  {completedChecklistCount}
                </p>
                <p className="text-[10px] sm:text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-1">
                  {locale === "en" ? "Ready to pack" : "Sudah siap dibawa"}
                </p>
              </div>

              {/* Belum Disiapkan */}
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-4 sm:p-5 shadow-2xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] sm:text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {locale === "en" ? "Needs Prep" : "Belum Disiapkan"}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-100 dark:border-amber-800/40">
                    <Clock size={16} />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-amber-600 dark:text-amber-400 tracking-tight">
                  {pendingChecklistCount}
                </p>
                <p className="text-[10px] sm:text-[11px] text-amber-700 dark:text-amber-400 font-medium mt-1">
                  {locale === "en" ? "Needs to be prepared" : "Perlu disiapkan"}
                </p>
              </div>

              {/* Kesiapan Perjalanan */}
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-4 sm:p-5 shadow-2xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] sm:text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {locale === "en" ? "Readiness" : "Kesiapan"}
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                      progressChecklistPercent === 100
                        ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50"
                        : progressChecklistPercent > 50
                        ? "bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800/50"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700"
                    }`}
                  >
                    {progressChecklistPercent === 100
                      ? (locale === "en" ? "Complete" : "Lengkap")
                      : progressChecklistPercent > 50
                      ? (locale === "en" ? "Almost Ready" : "Hampir Siap")
                      : (locale === "en" ? "Started" : "Awal")}
                  </span>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
                  {progressChecklistPercent}%
                </p>
                {/* Progress bar */}
                <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2 mt-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      progressChecklistPercent === 100
                        ? "bg-emerald-500"
                        : progressChecklistPercent > 50
                        ? "bg-[#F97316]"
                        : "bg-amber-500"
                    }`}
                    style={{ width: `${Math.min(progressChecklistPercent, 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 2. Personal Checklist Add Form Card with Quota 0/5 */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 flex items-center justify-center border border-purple-100 dark:border-purple-800/40 shrink-0">
                    <User size={16} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                        {locale === "en" ? "Additional Personal Checklist" : "Checklist Tambahan Pribadi"}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                          personalChecklistCount >= 5
                            ? "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800/40"
                            : "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800/40"
                        }`}
                      >
                        {personalChecklistCount}/5 {locale === "en" ? "Personal Items" : "Item Pribadi"}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {locale === "en"
                        ? "Add special packing items for your own needs (max. 5 items)."
                        : "Tambah perlengkapan khusus untuk kebutuhanmu sendiri (maks. 5 item)."}
                    </p>
                  </div>
                </div>
              </div>

              {/* Form Input */}
              <form onSubmit={handleAddChecklist} className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    disabled={isAddingChecklist || personalChecklistCount >= 5}
                    value={newChecklistItem}
                    onChange={(e) => {
                      setNewChecklistItem(e.target.value);
                      if (checklistError) setChecklistError(null);
                    }}
                    placeholder={
                      personalChecklistCount >= 5
                        ? (locale === "en" ? "Maximum limit of 5 personal items reached" : "Batas maksimal 5 item pribadi tercapai")
                        : (locale === "en" ? "Add personal prep item (e.g., Personal medication, Warm jacket)..." : "Tambah persiapan pribadi (contoh: Obat pribadi, Jaket tebal)...")
                    }
                    className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:border-[#F97316] dark:focus:border-[#F97316] focus:bg-white dark:focus:bg-gray-800 focus:outline-none disabled:bg-gray-100 dark:disabled:bg-gray-800/40 disabled:cursor-not-allowed transition-all"
                    maxLength={255}
                  />
                  <button
                    type="submit"
                    disabled={isAddingChecklist || personalChecklistCount >= 5 || !newChecklistItem.trim()}
                    className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-xl transition-all flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed shrink-0 cursor-pointer shadow-2xs"
                  >
                    {isAddingChecklist ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Plus size={15} />
                    )}
                    <span>{locale === "en" ? "Add" : "Tambah"}</span>
                  </button>
                </div>
                {checklistError && (
                  <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                    <AlertCircle size={12} />
                    <span>{checklistError}</span>
                  </p>
                )}
              </form>
            </div>

            {/* 3. Filter Tabs Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800/90 p-1 rounded-xl self-start border border-gray-200/80 dark:border-gray-700/80">
                <button
                  type="button"
                  onClick={() => setChecklistFilter("all")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                    checklistFilter === "all"
                      ? "bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-xs border-gray-200/60 dark:border-gray-700"
                      : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/50 dark:hover:bg-gray-700/50"
                  }`}
                >
                  {locale === "en" ? "All" : "Semua"} ({totalChecklistCount})
                </button>
                <button
                  type="button"
                  onClick={() => setChecklistFilter("pending")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                    checklistFilter === "pending"
                      ? "bg-white dark:bg-gray-900 text-amber-700 dark:text-amber-400 shadow-xs border-amber-200/60 dark:border-amber-800/60"
                      : "border-transparent text-gray-500 dark:text-gray-400 hover:text-amber-700 dark:hover:text-amber-300 hover:bg-amber-50/50 dark:hover:bg-amber-950/30"
                  }`}
                >
                  {locale === "en" ? "Pending" : "Belum Selesai"} ({pendingChecklistCount})
                </button>
                <button
                  type="button"
                  onClick={() => setChecklistFilter("completed")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                    checklistFilter === "completed"
                      ? "bg-white dark:bg-gray-900 text-emerald-700 dark:text-emerald-400 shadow-xs border-emerald-200/60 dark:border-emerald-800/60"
                      : "border-transparent text-gray-500 dark:text-gray-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30"
                  }`}
                >
                  {locale === "en" ? "Completed" : "Selesai"} ({completedChecklistCount})
                </button>
              </div>

              <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                  <span>{locale === "en" ? "Trip Essentials" : "Kebutuhan Trip"}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0" />
                  <span>{locale === "en" ? "Personal" : "Pribadi"}</span>
                </span>
              </div>
            </div>

            {/* 4. Unified Checklist Items List */}
            {filteredChecklistItems.length === 0 ? (
              <div className="py-12 text-center text-xs text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-2xs space-y-2">
                <CheckSquare size={28} className="mx-auto text-gray-300 dark:text-gray-600 mb-1" />
                <p className="font-semibold text-gray-700 dark:text-gray-200">
                  {checklistFilter === "pending"
                    ? (locale === "en" ? "All items on this list have been prepared! 🎉" : "Semua item pada daftar ini telah selesai disiapkan! 🎉")
                    : checklistFilter === "completed"
                    ? (locale === "en" ? "No items marked completed yet." : "Belum ada item yang dicentang selesai.")
                    : (locale === "en" ? "No checklist items for this trip yet." : "Belum ada item checklist pada perjalanan ini.")}
                </p>
                <p className="text-[11px] text-gray-400 dark:text-gray-500">
                  {checklistFilter === "all"
                    ? (locale === "en" ? "Trip checklist from admin or your personal items will appear here." : "Checklist trip dari admin atau item pribadimu akan muncul di sini.")
                    : (locale === "en" ? "Change the filter above to view other items." : "Ganti filter di atas untuk melihat item lainnya.")}
                </p>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-2xs divide-y divide-gray-100 dark:divide-gray-800">
                {filteredChecklistItems.map((item) => {
                  const isToggling = togglingChecklistIds.has(item.id);
                  const isTripSource = item.source === "trip";

                  return (
                    <div
                      key={item.id}
                      className={`p-3.5 sm:p-4 flex items-center justify-between gap-3 transition-colors ${
                        item.is_completed
                          ? "bg-slate-50/70 dark:bg-gray-900/60"
                          : "bg-white dark:bg-gray-900 hover:bg-orange-50/20 dark:hover:bg-gray-800/40"
                      }`}
                    >
                      {/* Checkbox & Item info */}
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        {/* Checkbox button */}
                        <button
                          type="button"
                          onClick={() => handleToggleChecklist(item)}
                          disabled={isToggling}
                          aria-label={item.is_completed ? (locale === "en" ? "Mark incomplete" : "Tandai belum selesai") : (locale === "en" ? "Mark complete" : "Tandai selesai")}
                          className={`w-5 h-5 rounded-lg flex items-center justify-center border transition-all shrink-0 cursor-pointer ${
                            item.is_completed
                              ? "bg-emerald-500 border-emerald-500 text-white shadow-2xs"
                              : "border-gray-300 dark:border-gray-600 hover:border-[#F97316] dark:hover:border-[#F97316] bg-white dark:bg-gray-800 text-transparent"
                          } ${isToggling ? "opacity-50" : ""}`}
                        >
                          {isToggling ? (
                            <Loader2 size={12} className="animate-spin text-current" />
                          ) : item.is_completed ? (
                            <Check size={13} strokeWidth={3} />
                          ) : null}
                        </button>

                        {/* Item text & Source label */}
                        <div
                          onClick={() => handleToggleChecklist(item)}
                          className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 flex-1 min-w-0 cursor-pointer select-none"
                        >
                          <span
                            className={`text-xs sm:text-sm truncate transition-colors ${
                              item.is_completed
                                ? "line-through text-gray-400 dark:text-gray-400 font-normal"
                                : "font-semibold text-gray-900 dark:text-gray-100"
                            }`}
                          >
                            {item.item}
                          </span>

                          <span className="shrink-0 self-start sm:self-auto">
                            {isTripSource ? (
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border transition-opacity ${
                                item.is_completed ? "opacity-75 " : ""
                              }bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/40`}>
                                <Users size={10} />
                                <span>{locale === "en" ? "Trip Essentials" : "Kebutuhan Trip"}</span>
                              </span>
                            ) : (
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border transition-opacity ${
                                item.is_completed ? "opacity-75 " : ""
                              }bg-purple-50 dark:bg-purple-950/40 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-800/40`}>
                                <User size={10} />
                                <span>{locale === "en" ? "Personal" : "Pribadi"}</span>
                              </span>
                            )}
                          </span>
                        </div>
                      </div>

                      {/* Actions: Delete only for personal items */}
                      <div className="flex items-center gap-1 shrink-0">
                        {!isTripSource ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteChecklist(item.id, item.item)}
                            className="p-1.5 rounded-lg text-gray-400 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                            title={locale === "en" ? "Delete personal checklist item" : "Hapus item checklist pribadi"}
                          >
                            <Trash2 size={14} />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: PATUNGAN BIAYA (ACUAN BERSAMA) ──────────────────────────── */}
        {activeTab === "budget" && (
          <div className="space-y-6 max-w-2xl mx-auto">
            {/* Header section matching receipt style */}
            <div className="flex items-center justify-between text-xs pb-1">
              <span className="font-bold tracking-widest text-xs uppercase text-[#4B5563]">
                {locale === "id" ? "Acuan Biaya" : "Shared Budget"}
              </span>
              <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                {locale === "id" ? "✓ Acuan Resmi" : "✓ Official Reference"}
              </span>
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
                {locale === "id" ? "Acuan biaya" : "Shared budget"}
              </h2>
              <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] mt-1">
                {locale === "id"
                  ? "Estimasi yang perlu disiapkan tiap orang"
                  : "Estimated amount each person should prepare"}
              </p>
            </div>

            {/* Receipt Card */}
            <div className="bg-white rounded-3xl border border-[#E5E7EB] shadow-xs p-6 sm:p-8 space-y-6">
              {budget_categories.length === 0 ? (
                <div className="text-center py-10 text-xs text-[#9CA3AF]">
                  {locale === "id"
                    ? "Belum ada pos acuan yang ditambahkan oleh pengelola trip."
                    : "No budget categories have been added by the trip organizer yet."}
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
                        {locale === "id"
                          ? "Bawa dana cadangan lebih agar santai dan tenang selama berlibur."
                          : "Bring extra backup funds to stay relaxed and worry-free during your holiday."}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Informational callout card */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E5E7EB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-[#9A3412] flex items-center gap-1.5">
                  <Info size={14} />
                  <span>{locale === "id" ? "Informasi untuk Member" : "Information for Member"}</span>
                </h4>
                <p className="text-xs text-[#7C2D12] leading-relaxed">
                  {locale === "id"
                    ? "Rincian biaya di atas adalah estimasi yang perlu kamu siapkan. Catat pengeluaran aslimu di tab Catatan Pribadi."
                    : "The breakdown above is an estimate you need to prepare. Record your actual spending in the Personal Notes tab."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("expenses")}
                className="px-4 py-2 text-xs font-bold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-xl transition-all shadow-xs shrink-0 cursor-pointer"
              >
                {locale === "id" ? "Catatan Pengeluaran Pribadi →" : "Personal Expense Notes →"}
              </button>
            </div>
          </div>
        )}

        {/* ── TAB 4: PERSONAL EXPENSES TRACKER ────────────────────────────────── */}
        {activeTab === "expenses" && (
          <div className="space-y-6">
            {/* Personal Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs space-y-1">
                <span className="text-xs text-[#6B7280] font-medium block">
                  {locale === "id" ? "Estimasi Acuan per Orang" : "Estimated Budget per Person"}
                </span>
                <span className="text-xl sm:text-2xl font-bold text-[#1F2937] tracking-tight block">
                  {formatRupiah(totalEstimasiAcuan)}
                </span>
                <span className="text-[11px] text-gray-500 block">
                  {locale === "id"
                    ? `Acuan (${budget_categories.length} pos biaya)`
                    : `Reference (${budget_categories.length} categories)`}
                </span>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#6B7280] block">
                    {locale === "id" ? "Status Acuan Trip" : "Trip Reference Status"}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {locale === "id" ? "Mandiri" : "Personal"}
                  </span>
                </div>
                <span className="text-sm font-semibold text-[#1F2937] block pt-1">
                  {locale === "id" ? "Catatan Pribadi Member" : "Member Personal Notes"}
                </span>
                <span className="text-[11px] text-gray-500 block leading-tight">
                  {locale === "id"
                    ? "Khusus catatanmu sendiri, tidak memengaruhi estimasi acuan grup."
                    : "Strictly for your own records; does not affect the group's budget estimate."}
                </span>
              </div>
            </div>

            {/* Add Expense Form */}
            <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-[#1F2937] flex items-center gap-1.5 pb-2 border-b border-[#F3F4F6]">
                <Plus size={16} className="text-[#F97316]" />
                <span>{locale === "id" ? "Catat Pengeluaran Pribadi Baru" : "Record New Personal Expense"}</span>
              </h3>

              <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#374151] mb-1">
                    {locale === "id" ? "Deskripsi / Keperluan" : "Description / Purpose"} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    disabled={isAddingExpense}
                    value={expenseDesc}
                    onChange={(e) => setExpenseDesc(e.target.value)}
                    placeholder={
                      locale === "id"
                        ? "Contoh: Makan siang nasi liwet, Tiket masuk wisata"
                        : "e.g., Lunch, Attraction entrance ticket"
                    }
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] focus:border-[#F97316] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#374151] mb-1">
                    {locale === "id" ? "Kategori Anggaran" : "Budget Category"} <span className="text-red-500">*</span>
                  </label>
                  <select
                    disabled={isAddingExpense}
                    value={expenseCategoryId}
                    onChange={(e) => setExpenseCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] focus:border-[#F97316] focus:outline-none"
                  >
                    <option value="">
                      {locale === "id" ? "-- Pilih Kategori --" : "-- Select Category --"}
                    </option>
                    {budget_categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#374151] mb-1">
                    {locale === "id" ? "Nominal (Rp)" : "Amount (IDR)"} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    disabled={isAddingExpense}
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    placeholder={locale === "id" ? "Contoh: 50000" : "e.g., 50000"}
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] focus:border-[#F97316] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#374151] mb-1">
                    {locale === "id" ? "Tanggal Transaksi" : "Transaction Date"} <span className="text-red-500">*</span>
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
                    <span>{locale === "id" ? "Simpan Pengeluaran" : "Save Expense"}</span>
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
                <span>{locale === "id" ? "Daftar Pengeluaran Pribadi" : "Personal Expense List"}</span>
                <span className="text-xs font-normal text-[#6B7280]">
                  {locale === "id" ? `${expenses.length} Transaksi` : `${expenses.length} Transactions`}
                </span>
              </h3>

              {expenses.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#9CA3AF]">
                  {locale === "id"
                    ? "Belum ada pengeluaran pribadi yang dicatat."
                    : "No personal expenses have been recorded yet."}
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
                            {exp.category_name || (locale === "id" ? "Anggaran" : "Budget")}
                          </span>
                          <span>•</span>
                          <span>
                            {formatDateClean(exp.expense_date)}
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
                          title={locale === "id" ? "Hapus pengeluaran" : "Delete expense"}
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
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FFFBF8] dark:bg-gray-950 flex items-center justify-center">
          <Loader2 className="animate-spin text-[#F97316]" size={36} />
        </div>
      }
    >
      <MemberTripContent />
    </Suspense>
  );
}
