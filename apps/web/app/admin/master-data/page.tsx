"use client";

import { useEffect, useState } from "react";
import {
  Database,
  Wallet,
  Plane,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  RefreshCw,
  Info,
  X,
  Check,
  ShieldAlert,
} from "lucide-react";
import type { MasterBudgetCategory, MasterTransportationType } from "@/lib/admin-api";
import { useToast } from "@/context/ToastContext";
import { useLocale } from "@/context/LocaleContext";

export default function AdminMasterDataPage() {
  const { showToast } = useToast();
  const { locale, dict } = useLocale();
  const [activeTab, setActiveTab] = useState<"budget" | "transport">("budget");

  // Budget Categories state
  const [budgetCategories, setBudgetCategories] = useState<MasterBudgetCategory[]>([]);
  const [loadingBudget, setLoadingBudget] = useState(true);

  // Transport Types state
  const [transportTypes, setTransportTypes] = useState<MasterTransportationType[]>([]);
  const [loadingTransport, setLoadingTransport] = useState(true);

  // Modals state
  const [showAddBudgetModal, setShowAddBudgetModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState<MasterBudgetCategory | null>(null);
  const [showAddTransportModal, setShowAddTransportModal] = useState(false);
  const [editingTransport, setEditingTransport] = useState<MasterTransportationType | null>(null);

  // Form states
  const [budgetName, setBudgetName] = useState("");
  const [budgetDesc, setBudgetDesc] = useState("");
  const [budgetSort, setBudgetSort] = useState(0);
  const [budgetActive, setBudgetActive] = useState(true);
  const [submittingBudget, setSubmittingBudget] = useState(false);

  const [transportName, setTransportName] = useState("");
  const [transportIcon, setTransportIcon] = useState("Plane");
  const [transportSort, setTransportSort] = useState(0);
  const [transportActive, setTransportActive] = useState(true);
  const [submittingTransport, setSubmittingTransport] = useState(false);

  // Fetch Budget Categories
  const fetchBudgetCategories = async () => {
    setLoadingBudget(true);
    try {
      const res = await fetch("/api/admin/master/budget-categories", { cache: "no-store" });
      const json = await res.json();
      if (res.ok && json.status === "success") {
        setBudgetCategories(json.data);
      }
    } catch (err) {
      console.error("[Fetch Master Budget Error]", err);
    } finally {
      setLoadingBudget(false);
    }
  };

  // Fetch Transportation Types
  const fetchTransportTypes = async () => {
    setLoadingTransport(true);
    try {
      const res = await fetch("/api/admin/master/transportation-types", { cache: "no-store" });
      const json = await res.json();
      if (res.ok && json.status === "success") {
        setTransportTypes(json.data);
      }
    } catch (err) {
      console.error("[Fetch Master Transport Error]", err);
    } finally {
      setLoadingTransport(false);
    }
  };

  useEffect(() => {
    fetchBudgetCategories();
    fetchTransportTypes();
  }, []);

  // Open Add Budget Modal
  const handleOpenAddBudget = () => {
    if (editingBudget) {
      setBudgetName("");
      setBudgetDesc("");
      setBudgetSort(budgetCategories.length + 1);
      setBudgetActive(true);
      setEditingBudget(null);
    } else if (!budgetName) {
      setBudgetSort(budgetCategories.length + 1);
      setBudgetActive(true);
    }
    setShowAddBudgetModal(true);
  };

  // Open Edit Budget Modal
  const handleOpenEditBudget = (cat: MasterBudgetCategory) => {
    if (editingBudget?.id !== cat.id) {
      setEditingBudget(cat);
      setBudgetName(cat.name);
      setBudgetDesc(cat.description || "");
      setBudgetSort(cat.sort_order);
      setBudgetActive(cat.is_active);
    }
    setShowAddBudgetModal(false);
  };

  // Submit Budget (Create or Edit)
  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!budgetName.trim()) return;

    setSubmittingBudget(true);
    try {
      const isEdit = Boolean(editingBudget);
      const url = isEdit
        ? `/api/admin/master/budget-categories/${editingBudget!.id}`
        : `/api/admin/master/budget-categories`;
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: budgetName.trim(),
          description: budgetDesc.trim() || null,
          sort_order: budgetSort,
          is_active: budgetActive,
        }),
      });

      const json = await res.json();
      if (res.ok && json.status === "success") {
        showToast({
          type: "success",
          title: locale === "id" ? "Berhasil" : "Success",
          message: json.message || (editingBudget ? dict.admin.budgetCategoryUpdated : dict.admin.budgetCategoryAdded),
        });
        setShowAddBudgetModal(false);
        setEditingBudget(null);
        setBudgetName("");
        setBudgetDesc("");
        setBudgetSort(budgetCategories.length + 1);
        setBudgetActive(true);
        fetchBudgetCategories();
      } else {
        showToast({
          type: "error",
          title: locale === "id" ? "Gagal Menyimpan" : "Failed to Save",
          message: json.message || (locale === "id" ? "Terjadi kesalahan saat menyimpan kategori." : "An error occurred while saving category."),
        });
      }
    } catch (err) {
      console.error("[Save Budget Error]", err);
      showToast({
        type: "error",
        title: locale === "id" ? "Kesalahan Koneksi" : "Connection Error",
        message: locale === "id" ? "Gagal menghubungi server API." : "Failed to connect to API server.",
      });
    } finally {
      setSubmittingBudget(false);
    }
  };

  // Safe Deactivate / Delete Budget
  const handleDeleteBudget = async (cat: MasterBudgetCategory) => {
    const isUsed = cat.usage_count > 0;
    const confirmMsg = isUsed
      ? (locale === "id"
          ? `Kategori "${cat.name}" sedang digunakan oleh ${cat.usage_count} perjalanan. Kategori akan dinonaktifkan (safe deactivation) agar tidak muncul pada template baru tanpa menghapus data perjalanan yang ada. Lanjutkan?`
          : `Category "${cat.name}" is currently used in ${cat.usage_count} trips. It will be safely deactivated so it won't appear on new trips without altering existing trip records. Continue?`)
      : (locale === "id"
          ? `Hapus kategori master "${cat.name}" secara permanen?`
          : `Permanently delete master category "${cat.name}"?`);

    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await fetch(`/api/admin/master/budget-categories/${cat.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (res.ok && json.status === "success") {
        showToast({
          type: json.action === "deactivated" ? "info" : "success",
          title: json.action === "deactivated" ? (locale === "id" ? "Kategori Dinonaktifkan" : "Category Deactivated") : (locale === "id" ? "Kategori Dihapus" : "Category Deleted"),
          message: json.message,
        });
        fetchBudgetCategories();
      } else {
        showToast({
          type: "error",
          title: locale === "id" ? "Gagal" : "Failed",
          message: json.message || (locale === "id" ? "Gagal memproses penghapusan." : "Failed to process deletion."),
        });
      }
    } catch (err) {
      console.error("[Delete Budget Error]", err);
    }
  };

  // Open Add Transport Modal
  const handleOpenAddTransport = () => {
    if (editingTransport) {
      setTransportName("");
      setTransportIcon("Plane");
      setTransportSort(transportTypes.length + 1);
      setTransportActive(true);
      setEditingTransport(null);
    } else if (!transportName) {
      setTransportSort(transportTypes.length + 1);
      setTransportActive(true);
    }
    setShowAddTransportModal(true);
  };

  // Open Edit Transport Modal
  const handleOpenEditTransport = (t: MasterTransportationType) => {
    if (editingTransport?.id !== t.id) {
      setEditingTransport(t);
      setTransportName(t.name);
      setTransportIcon(t.icon || "Plane");
      setTransportSort(t.sort_order);
      setTransportActive(t.is_active);
    }
    setShowAddTransportModal(false);
  };

  // Submit Transport (Create or Edit)
  const handleSaveTransport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transportName.trim()) return;

    setSubmittingTransport(true);
    try {
      const isEdit = Boolean(editingTransport);
      const url = isEdit
        ? `/api/admin/master/transportation-types/${editingTransport!.id}`
        : `/api/admin/master/transportation-types`;
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: transportName.trim(),
          icon: transportIcon.trim(),
          sort_order: transportSort,
          is_active: transportActive,
        }),
      });

      const json = await res.json();
      if (res.ok && json.status === "success") {
        showToast({
          type: "success",
          title: locale === "id" ? "Berhasil" : "Success",
          message: json.message || (editingTransport ? dict.admin.transportTypeUpdated : dict.admin.transportTypeAdded),
        });
        setShowAddTransportModal(false);
        setEditingTransport(null);
        setTransportName("");
        setTransportIcon("Plane");
        setTransportSort(transportTypes.length + 1);
        setTransportActive(true);
        fetchTransportTypes();
      } else {
        showToast({
          type: "error",
          title: locale === "id" ? "Gagal Menyimpan" : "Failed to Save",
          message: json.message || (locale === "id" ? "Terjadi kesalahan saat menyimpan jenis transportasi." : "An error occurred while saving transport mode."),
        });
      }
    } catch (err) {
      console.error("[Save Transport Error]", err);
      showToast({
        type: "error",
        title: locale === "id" ? "Kesalahan Koneksi" : "Connection Error",
        message: locale === "id" ? "Gagal menghubungi server API." : "Failed to connect to API server.",
      });
    } finally {
      setSubmittingTransport(false);
    }
  };

  // Safe Deactivate / Delete Transport
  const handleDeleteTransport = async (t: MasterTransportationType) => {
    const isUsed = t.usage_count > 0;
    const confirmMsg = isUsed
      ? (locale === "id"
          ? `Jenis transportasi "${t.name}" sedang digunakan oleh ${t.usage_count} catatan perjalanan. Status akan dinonaktifkan tanpa menghapus riwayat perjalanan yang ada. Lanjutkan?`
          : `Transport mode "${t.name}" is used in ${t.usage_count} trip records. It will be safely deactivated without altering existing trip records. Continue?`)
      : (locale === "id"
          ? `Hapus jenis transportasi master "${t.name}" secara permanen?`
          : `Permanently delete master transport mode "${t.name}"?`);

    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await fetch(`/api/admin/master/transportation-types/${t.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (res.ok && json.status === "success") {
        showToast({
          type: json.action === "deactivated" ? "info" : "success",
          title: json.action === "deactivated" ? (locale === "id" ? "Status Dinonaktifkan" : "Status Deactivated") : (locale === "id" ? "Berhasil Dihapus" : "Successfully Deleted"),
          message: json.message,
        });
        fetchTransportTypes();
      } else {
        showToast({
          type: "error",
          title: locale === "id" ? "Gagal" : "Failed",
          message: json.message || (locale === "id" ? "Gagal memproses penghapusan." : "Failed to process deletion."),
        });
      }
    } catch (err) {
      console.error("[Delete Transport Error]", err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Database className="w-6 h-6 text-[#0D7A5F]" />
            {dict.admin.masterDataTitle}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {dict.admin.masterDataSubtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === "budget" ? (
            <button
              onClick={handleOpenAddBudget}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0D7A5F] text-white rounded-xl text-xs md:text-sm font-semibold hover:bg-[#0A5C47] shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> {dict.admin.addBudgetCategory}
            </button>
          ) : (
            <button
              onClick={handleOpenAddTransport}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0D7A5F] text-white rounded-xl text-xs md:text-sm font-semibold hover:bg-[#0A5C47] shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> {dict.admin.addTransportType}
            </button>
          )}
        </div>
      </div>

      {/* Info Callout: Separation of Global Master vs Trip Instances */}
      <div className="border border-amber-200/80 rounded-2xl p-4 text-xs text-amber-900 flex items-start gap-3">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-amber-950">
            {locale === "id" ? "Prinsip Integritas Data Master:" : "Master Data Integrity Principle:"}
          </p>
          <p className="text-amber-800 leading-relaxed">
            {dict.admin.masterDataNotice}
          </p>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex border-b border-[#EFEAE2] gap-6 text-sm font-bold">
        <button
          onClick={() => setActiveTab("budget")}
          className={`pb-3 flex items-center gap-2 transition relative cursor-pointer ${
            activeTab === "budget"
              ? "text-[#0D7A5F]"
              : "text-slate-400 hover:text-slate-700"
          }`}
        >
          <Wallet className="w-4 h-4" />
          {dict.admin.tabBudget} ({budgetCategories.length})
          {activeTab === "budget" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0D7A5F] rounded-t-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab("transport")}
          className={`pb-3 flex items-center gap-2 transition relative cursor-pointer ${
            activeTab === "transport"
              ? "text-[#0D7A5F]"
              : "text-slate-400 hover:text-slate-700"
          }`}
        >
          <Plane className="w-4 h-4" />
          {dict.admin.tabTransport} ({transportTypes.length})
          {activeTab === "transport" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0D7A5F] rounded-t-full" />
          )}
        </button>
      </div>

      {/* Tab 1: Budget Categories Table */}
      {activeTab === "budget" && (
        <div className="bg-white rounded-2xl border border-[#EFEAE2] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="bg-[#FAF8F5] border-b border-[#EFEAE2] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4 w-12 text-center">{dict.admin.colOrder}</th>
                  <th className="py-3.5 px-4">{dict.admin.colName}</th>
                  <th className="py-3.5 px-4">{dict.admin.colDesc}</th>
                  <th className="py-3.5 px-4 text-center">{locale === "id" ? "Digunakan di Perjalanan" : "Used in Trips"}</th>
                  <th className="py-3.5 px-4 text-center">{dict.admin.colActiveStatus}</th>
                  <th className="py-3.5 px-4 text-right">{dict.admin.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE2]">
                {loadingBudget ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#0D7A5F] mb-2" />
                      {dict.admin.loadingMasterData}
                    </td>
                  </tr>
                ) : budgetCategories.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      {locale === "id" ? "Belum ada data kategori budget master." : "No master budget categories yet."}
                    </td>
                  </tr>
                ) : (
                  budgetCategories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-[#FAF8F5]/60 transition">
                      <td className="py-3 px-4 text-center font-bold text-slate-400">
                        {cat.sort_order}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {cat.name}
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                        {cat.description || "-"}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-blue-50 text-blue-700">
                          {cat.usage_count} {locale === "id" ? "perjalanan" : "trips"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {cat.is_active ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                            <CheckCircle2 className="w-3 h-3" /> {dict.admin.activeBadge}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-500">
                            <XCircle className="w-3 h-3" /> {dict.admin.inactiveBadge}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEditBudget(cat)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0D7A5F] hover:bg-emerald-50 transition cursor-pointer"
                            title={dict.common.edit}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteBudget(cat)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            title={cat.usage_count > 0 ? (locale === "id" ? "Nonaktifkan Kategori" : "Deactivate Category") : (locale === "id" ? "Hapus Kategori" : "Delete Category")}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Transportation Types Table */}
      {activeTab === "transport" && (
        <div className="bg-white rounded-2xl border border-[#EFEAE2] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="bg-[#FAF8F5] border-b border-[#EFEAE2] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4 w-12 text-center">{dict.admin.colOrder}</th>
                  <th className="py-3.5 px-4">{dict.admin.colName}</th>
                  <th className="py-3.5 px-4">{dict.admin.itemIcon}</th>
                  <th className="py-3.5 px-4 text-center">{locale === "id" ? "Digunakan di Perjalanan" : "Used in Trips"}</th>
                  <th className="py-3.5 px-4 text-center">{dict.admin.colActiveStatus}</th>
                  <th className="py-3.5 px-4 text-right">{dict.admin.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE2]">
                {loadingTransport ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#0D7A5F] mb-2" />
                      {dict.admin.loadingMasterData}
                    </td>
                  </tr>
                ) : transportTypes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      {locale === "id" ? "Belum ada data jenis transportasi master." : "No master transportation modes yet."}
                    </td>
                  </tr>
                ) : (
                  transportTypes.map((t) => (
                    <tr key={t.id} className="hover:bg-[#FAF8F5]/60 transition">
                      <td className="py-3 px-4 text-center font-bold text-slate-400">
                        {t.sort_order}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-emerald-50 text-[#0D7A5F] flex items-center justify-center">
                          <Plane className="w-3.5 h-3.5" />
                        </span>
                        {t.name}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500">
                        {t.icon || "Plane"}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-blue-50 text-blue-700">
                          {t.usage_count} {locale === "id" ? "catatan" : "records"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {t.is_active ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                            <CheckCircle2 className="w-3 h-3" /> {dict.admin.activeBadge}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-500">
                            <XCircle className="w-3 h-3" /> {dict.admin.inactiveBadge}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEditTransport(t)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0D7A5F] hover:bg-emerald-50 transition cursor-pointer"
                            title={dict.common.edit}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteTransport(t)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            title={t.usage_count > 0 ? (locale === "id" ? "Nonaktifkan" : "Deactivate") : (locale === "id" ? "Hapus" : "Delete")}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Add/Edit Budget Category */}
      {(showAddBudgetModal || editingBudget) && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 cursor-pointer"
          onClick={() => {
            setShowAddBudgetModal(false);
            setEditingBudget(null);
          }}
        >
          <div
            className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-[#EFEAE2] space-y-4 cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 text-base">
                {editingBudget ? dict.admin.editBudgetCategory : dict.admin.addBudgetCategory}
              </h3>
              <button
                onClick={() => {
                  setShowAddBudgetModal(false);
                  setEditingBudget(null);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBudget} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {dict.admin.itemName} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={budgetName}
                  onChange={(e) => setBudgetName(e.target.value)}
                  placeholder={locale === "id" ? "Contoh: Akomodasi, Makanan, dsb" : "e.g. Accommodation, Food, etc"}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {dict.admin.itemDesc}
                </label>
                <textarea
                  value={budgetDesc}
                  onChange={(e) => setBudgetDesc(e.target.value)}
                  rows={3}
                  placeholder={locale === "id" ? "Deskripsi singkat jenis pengeluaran pada kategori ini" : "Brief description of expenses for this category"}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] focus:bg-white transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {dict.admin.itemOrder}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={budgetSort}
                    onChange={(e) => setBudgetSort(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] focus:bg-white transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {dict.admin.isActive}
                  </label>
                  <select
                    value={budgetActive ? "true" : "false"}
                    onChange={(e) => setBudgetActive(e.target.value === "true")}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] transition"
                  >
                    <option value="true">{dict.admin.activeBadge}</option>
                    <option value="false">{dict.admin.inactiveBadge}</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddBudgetModal(false);
                    setEditingBudget(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  {dict.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submittingBudget}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0D7A5F] text-white rounded-xl text-xs font-semibold hover:bg-[#0A5C47] transition disabled:opacity-50 cursor-pointer"
                >
                  {submittingBudget && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {dict.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add/Edit Transportation Type */}
      {(showAddTransportModal || editingTransport) && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 cursor-pointer"
          onClick={() => {
            setShowAddTransportModal(false);
            setEditingTransport(null);
          }}
        >
          <div
            className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-[#EFEAE2] space-y-4 cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 text-base">
                {editingTransport ? dict.admin.editTransportType : dict.admin.addTransportType}
              </h3>
              <button
                onClick={() => {
                  setShowAddTransportModal(false);
                  setEditingTransport(null);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTransport} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {dict.admin.itemName} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={transportName}
                  onChange={(e) => setTransportName(e.target.value)}
                  placeholder={locale === "id" ? "Contoh: Pesawat, Kereta Api, dsb" : "e.g. Flight, Train, etc"}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {dict.admin.itemIcon}
                </label>
                <select
                  value={transportIcon}
                  onChange={(e) => setTransportIcon(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] transition"
                >
                  <option value="Plane">{locale === "id" ? "Pesawat (Plane)" : "Flight (Plane)"}</option>
                  <option value="Train">{locale === "id" ? "Kereta Api (Train)" : "Train (Train)"}</option>
                  <option value="Bus">Bus</option>
                  <option value="Ship">{locale === "id" ? "Kapal Laut (Ship)" : "Ferry / Ship"}</option>
                  <option value="Car">{locale === "id" ? "Mobil (Car)" : "Car"}</option>
                  <option value="Bike">{locale === "id" ? "Motor / Sepeda (Bike)" : "Motorcycle / Bike"}</option>
                  <option value="MoreHorizontal">{locale === "id" ? "Lainnya (MoreHorizontal)" : "Other (MoreHorizontal)"}</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {dict.admin.itemOrder}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={transportSort}
                    onChange={(e) => setTransportSort(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] focus:bg-white transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {dict.admin.isActive}
                  </label>
                  <select
                    value={transportActive ? "true" : "false"}
                    onChange={(e) => setTransportActive(e.target.value === "true")}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] transition"
                  >
                    <option value="true">{dict.admin.activeBadge}</option>
                    <option value="false">{dict.admin.inactiveBadge}</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddTransportModal(false);
                    setEditingTransport(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  {dict.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submittingTransport}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0D7A5F] text-white rounded-xl text-xs font-semibold hover:bg-[#0A5C47] transition disabled:opacity-50 cursor-pointer"
                >
                  {submittingTransport && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {dict.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
