"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Plane,
  Train,
  Motorbike,
  Car,
  Bus,
  Ship,
  Navigation,
  Plus,
  Edit2,
  Trash2,
  Compass,
  AlertCircle,
  Loader2,
  X,
  ChevronDown,
  User,
  Users,
  Calendar,
  MapPin,
  Clock,
  ArrowRight,
  PlusCircle,
  AlertTriangle,
  FileText,
  Building,
} from "lucide-react";
import type { Trip } from "@/lib/trips";
import type { Transportation } from "@/lib/transportations";
import type { MasterTransportationType } from "@/lib/admin-api";
import { useToast } from "@/context/ToastContext";
import { useLocale } from "@/context/LocaleContext";
import { LocationAutocomplete } from "@/components/ui/LocationAutocomplete";
import { ClockTimePicker } from "@/components/ui/ClockTimePicker";

export default function TransportationPage() {
  const { showToast } = useToast();
  const { locale } = useLocale();
  const isId = locale === "id";

  // Trips & Selected Trip state
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string>("");
  const [isLoadingTrips, setIsLoadingTrips] = useState(true);
  const [tripsError, setTripsError] = useState<string | null>(null);

  // Master Transportation Types state
  const [masterTypes, setMasterTypes] = useState<MasterTransportationType[]>([]);
  const [isLoadingMasterTypes, setIsLoadingMasterTypes] = useState(false);

  // Transportation items state
  const [transportations, setTransportations] = useState<Transportation[]>([]);
  const [isLoadingTransport, setIsLoadingTransport] = useState(false);
  const [transportError, setTransportError] = useState<string | null>(null);

  // Filter state
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>("all");

  // Form Modal state (Add / Edit)
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTransport, setEditingTransport] = useState<Transportation | null>(null);
  const [formMasterTypeId, setFormMasterTypeId] = useState<number | null>(null);
  const [formType, setFormType] = useState<string>("");
  const [formProvider, setFormProvider] = useState("");
  const [formDeparture, setFormDeparture] = useState("");
  const [formDestination, setFormDestination] = useState("");
  const [formDepTime, setFormDepTime] = useState("");
  const [formArrTime, setFormArrTime] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Modal state
  const [selectedForDelete, setSelectedForDelete] = useState<Transportation | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // 1. Fetch user trips on mount
  const fetchTrips = async () => {
    setIsLoadingTrips(true);
    setTripsError(null);
    try {
      const res = await fetch("/api/trips", {
        headers: { "Cache-Control": "no-cache" },
      });
      const data = await res.json();
      if (!res.ok || data.status !== "success") {
        setTripsError(data.message || (isId ? "Gagal memuat daftar perjalanan." : "Failed to load trip list."));
        setTrips([]);
      } else {
        const userTrips: Trip[] = data.data || [];
        setTrips(userTrips);

        // Check if URL has ?tripId=...
        const urlParams = new URLSearchParams(window.location.search);
        const queryTripId = urlParams.get("tripId");

        if (queryTripId && userTrips.some((t) => t.id === queryTripId)) {
          setSelectedTripId(queryTripId);
        } else if (userTrips.length > 0) {
          setSelectedTripId(userTrips[0].id);
        }
      }
    } catch (err) {
      console.error("[Fetch Trips Error]", err);
      setTripsError(isId ? "Tidak dapat terhubung ke server backend." : "Unable to connect to the backend server.");
    } finally {
      setIsLoadingTrips(false);
    }
  };

  // Fetch active master transportation types
  const fetchMasterTypes = async () => {
    setIsLoadingMasterTypes(true);
    try {
      const res = await fetch("/api/master/transportation-types", {
        headers: { "Cache-Control": "no-cache" },
      });
      const data = await res.json();
      if (res.ok && data.status === "success") {
        setMasterTypes(data.data || []);
      }
    } catch (err) {
      console.error("[Fetch Master Types Error]", err);
    } finally {
      setIsLoadingMasterTypes(false);
    }
  };

  useEffect(() => {
    fetchTrips();
    fetchMasterTypes();
  }, []);

  const selectedTrip = useMemo(() => {
    return trips.find((t) => t.id === selectedTripId) || null;
  }, [trips, selectedTripId]);

  // 2. Fetch transportations when selectedTripId changes
  const fetchTransportations = async (tripId: string) => {
    if (!tripId) {
      setTransportations([]);
      return;
    }

    setIsLoadingTransport(true);
    setTransportError(null);

    try {
      const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}/transportations`, {
        headers: { "Cache-Control": "no-cache" },
      });
      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setTransportError(data.message || (isId ? "Gagal memuat daftar transportasi." : "Failed to load transportation list."));
        setTransportations([]);
      } else {
        setTransportations(data.data || []);
      }
    } catch (err) {
      console.error("[Fetch Transportations Error]", err);
      setTransportError(
        isId
          ? "Tidak dapat terhubung ke server saat memuat data transportasi."
          : "Unable to connect to server while loading transportation data."
      );
    } finally {
      setIsLoadingTransport(false);
    }
  };

  useEffect(() => {
    if (selectedTripId) {
      setSelectedTypeFilter("all");
      fetchTransportations(selectedTripId);
    } else {
      setTransportations([]);
    }
  }, [selectedTripId]);

  // Filtered transportations
  const filteredTransportations = useMemo(() => {
    if (selectedTypeFilter === "all") return transportations;
    return transportations.filter((t) => {
      if (t.master_transportation_type_id !== undefined && t.master_transportation_type_id !== null) {
        if (String(t.master_transportation_type_id) === selectedTypeFilter) return true;
      }
      return (t.master_type_name || t.type).toLowerCase() === selectedTypeFilter.toLowerCase();
    });
  }, [transportations, selectedTypeFilter]);

  // Dynamic icon helper
  const getIconForType = (nameOrIcon?: string | null) => {
    const lower = (nameOrIcon || "").toLowerCase();
    if (lower.includes("pesawat") || lower.includes("flight") || lower.includes("plane")) return Plane;
    if (lower.includes("kereta") || lower.includes("train")) return Train;
    if (lower.includes("mobil") || lower.includes("car")) return Car;
    if (lower.includes("motor") || lower.includes("bike")) return Motorbike;
    if (lower.includes("bus") || lower.includes("shuttle")) return Bus;
    if (lower.includes("kapal") || lower.includes("ferry") || lower.includes("boat") || lower.includes("ship")) return Ship;
    return Navigation;
  };

  // Dynamic badge color helper
  const getBadgeForType = (name?: string | null) => {
    const lower = (name || "").toLowerCase();
    if (lower.includes("pesawat") || lower.includes("flight")) return "bg-blue-50 text-blue-600 border-blue-200";
    if (lower.includes("kereta") || lower.includes("train")) return "bg-emerald-50 text-emerald-600 border-emerald-200";
    if (lower.includes("mobil") || lower.includes("car")) return "bg-purple-50 text-purple-600 border-purple-200";
    if (lower.includes("motor")) return "bg-gray-50 text-gray-600 border-gray-200";
    if (lower.includes("bus")) return "bg-amber-50 text-amber-600 border-amber-200";
    if (lower.includes("kapal") || lower.includes("ferry")) return "bg-cyan-50 text-cyan-600 border-cyan-200";
    return "bg-orange-50 text-orange-600 border-orange-200";
  };

  // Helpers for type info & badge
  const getTypeMeta = (itemOrName: Transportation | string) => {
    const typeName = typeof itemOrName === "string" ? itemOrName : (itemOrName.master_type_name || itemOrName.type);
    const iconName = typeof itemOrName === "string" ? itemOrName : (itemOrName.master_type_icon || itemOrName.type);
    return {
      key: typeName,
      label: typeName.charAt(0).toUpperCase() + typeName.slice(1),
      icon: getIconForType(iconName),
      bg: getBadgeForType(typeName),
    };
  };

  // Helper date format
  const formatDateTime = (isoStr: string | null) => {
    if (!isoStr) return null;
    try {
      const d = new Date(isoStr);
      if (isNaN(d.getTime())) return null;
      return d.toLocaleDateString(isId ? "id-ID" : "en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoStr;
    }
  };

  const formatDateShort = (dateStr: string) => {
    try {
      const cleanDate = dateStr.split("T")[0];
      const d = new Date(`${cleanDate}T00:00:00`);
      return d.toLocaleDateString(isId ? "id-ID" : "en-US", {
        day: "numeric",
        month: "short",
      });
    } catch {
      return dateStr;
    }
  };

  // Helper to format ISO to datetime-local input value (YYYY-MM-DDTHH:mm)
  const toLocalInputValue = (isoStr: string | null) => {
    if (!isoStr) return "";
    try {
      const d = new Date(isoStr);
      if (isNaN(d.getTime())) return "";
      const pad = (n: number) => String(n).padStart(2, "0");
      const year = d.getFullYear();
      const month = pad(d.getMonth() + 1);
      const day = pad(d.getDate());
      const hours = pad(d.getHours());
      const mins = pad(d.getMinutes());
      return `${year}-${month}-${day}T${hours}:${mins}`;
    } catch {
      return "";
    }
  };

  // Open Add modal
  const handleOpenAdd = () => {
    if (!selectedTrip) return;
    if (editingTransport) {
      setEditingTransport(null);
      const defaultMaster = masterTypes.length > 0 ? masterTypes[0] : null;
      setFormMasterTypeId(defaultMaster ? defaultMaster.id : null);
      setFormType(defaultMaster ? defaultMaster.name : "");
      setFormProvider("");
      setFormDeparture("");
      setFormDestination("");

      const tripStartIso = String(selectedTrip.start_date).split("T")[0];
      setFormDepTime(`${tripStartIso}T08:00`);
      setFormArrTime("");
      setFormDescription("");
    } else {
      if (!formMasterTypeId && !formType) {
        const defaultMaster = masterTypes.length > 0 ? masterTypes[0] : null;
        setFormMasterTypeId(defaultMaster ? defaultMaster.id : null);
        setFormType(defaultMaster ? defaultMaster.name : "");
      }
      if (!formDepTime) {
        const tripStartIso = String(selectedTrip.start_date).split("T")[0];
        setFormDepTime(`${tripStartIso}T08:00`);
      }
    }
    setFormError(null);
    setIsFormOpen(true);
  };

  // Open Edit modal
  const handleOpenEdit = (item: Transportation) => {
    if (editingTransport?.id !== item.id) {
      setEditingTransport(item);
      setFormMasterTypeId(item.master_transportation_type_id || null);
      setFormType(item.master_type_name || item.type || "");
      setFormProvider(item.provider || "");
      setFormDeparture(item.departure || "");
      setFormDestination(item.destination || "");
      setFormDepTime(toLocalInputValue(item.departure_time));
      setFormArrTime(toLocalInputValue(item.arrival_time));
      setFormDescription(item.description || "");
    }
    setFormError(null);
    setIsFormOpen(true);
  };

  // Submit Add or Edit Form
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip) return;

    if (!formMasterTypeId && !formType.trim()) {
      setFormError(isId ? "Jenis transportasi wajib dipilih." : "Transportation type is required.");
      return;
    }

    if (formDepTime && formArrTime) {
      const depDate = new Date(formDepTime);
      const arrDate = new Date(formArrTime);
      if (arrDate < depDate) {
        setFormError(
          isId
            ? "Waktu kedatangan tidak boleh lebih awal dari waktu keberangkatan."
            : "Arrival time cannot be earlier than departure time."
        );
        return;
      }
    }

    setIsSubmitting(true);
    setFormError(null);

    const payload = {
      master_transportation_type_id: formMasterTypeId,
      type: formType.trim(),
      provider: formProvider.trim() || null,
      departure: formDeparture.trim() || null,
      destination: formDestination.trim() || null,
      departure_time: formDepTime ? new Date(formDepTime).toISOString() : null,
      arrival_time: formArrTime ? new Date(formArrTime).toISOString() : null,
      description: formDescription.trim() || null,
    };

    try {
      if (editingTransport) {
        // Edit mode (PATCH)
        const res = await fetch(
          `/api/trips/${encodeURIComponent(selectedTrip.id)}/transportations/${encodeURIComponent(editingTransport.id)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );

        const data = await res.json();
        if (!res.ok || data.status !== "success") {
          const msg = data.message || (isId ? "Gagal memperbarui transportasi." : "Failed to update transportation.");
          setFormError(msg);
          showToast({
            type: "error",
            title: isId ? "Gagal Memperbarui" : "Failed to Update",
            message: msg,
            duration: 4000,
          });
          setIsSubmitting(false);
          return;
        }

        showToast({
          type: "success",
          title: isId ? "Transportasi Diperbarui!" : "Transportation Updated!",
          message: isId
            ? `Rincian transportasi "${payload.provider || payload.type}" berhasil diperbarui.`
            : `Transportation details "${payload.provider || payload.type}" updated successfully.`,
          duration: 3500,
        });
      } else {
        // Add mode (POST)
        const res = await fetch(
          `/api/trips/${encodeURIComponent(selectedTrip.id)}/transportations`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );

        const data = await res.json();
        if (!res.ok || data.status !== "success") {
          const msg = data.message || (isId ? "Gagal menambahkan transportasi." : "Failed to add transportation.");
          setFormError(msg);
          showToast({
            type: "error",
            title: isId ? "Gagal Menambahkan" : "Failed to Add",
            message: msg,
            duration: 4000,
          });
          setIsSubmitting(false);
          return;
        }

        showToast({
          type: "success",
          title: isId ? "Transportasi Ditambahkan!" : "Transportation Added!",
          message: isId
            ? `Transportasi "${payload.provider || payload.type}" berhasil dicatat ke perjalanan.`
            : `Transportation "${payload.provider || payload.type}" recorded for this trip.`,
          duration: 3500,
        });
      }

      setIsFormOpen(false);
      setEditingTransport(null);
      setFormProvider("");
      setFormDeparture("");
      setFormDestination("");
      setFormDepTime("");
      setFormArrTime("");
      setFormDescription("");
      setFormMasterTypeId(null);
      setFormType("");
      await fetchTransportations(selectedTrip.id);
    } catch (err) {
      console.error("[Submit Transportation Error]", err);
      const msg = isId ? "Terjadi kesalahan jaringan saat menyimpan transportasi." : "Network error while saving transportation.";
      setFormError(msg);
      showToast({
        type: "error",
        title: isId ? "Kesalahan Jaringan" : "Network Error",
        message: isId ? "Tidak dapat terhubung ke server saat menyimpan transportasi." : "Unable to connect to server while saving transportation.",
        duration: 4000,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Confirmation
  const handleConfirmDelete = async () => {
    if (!selectedTrip || !selectedForDelete) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      const res = await fetch(
        `/api/trips/${encodeURIComponent(selectedTrip.id)}/transportations/${encodeURIComponent(selectedForDelete.id)}`,
        {
          method: "DELETE",
        }
      );

      const data = await res.json();
      if (!res.ok || data.status !== "success") {
        const msg = data.message || (isId ? "Gagal menghapus transportasi." : "Failed to delete transportation.");
        setDeleteError(msg);
        showToast({
          type: "error",
          title: isId ? "Gagal Menghapus" : "Failed to Delete",
          message: msg,
          duration: 4000,
        });
        setIsDeleting(false);
        return;
      }

      const deletedTitle = selectedForDelete.provider || selectedForDelete.type;
      setSelectedForDelete(null);
      showToast({
        type: "success",
        title: isId ? "Transportasi Dihapus!" : "Transportation Deleted!",
        message: isId
          ? `Rincian transportasi "${deletedTitle}" telah dihapus.`
          : `Transportation details "${deletedTitle}" have been deleted.`,
        duration: 3500,
      });

      await fetchTransportations(selectedTrip.id);
    } catch (err) {
      console.error("[Delete Transportation Error]", err);
      setDeleteError(isId ? "Terjadi kesalahan jaringan saat menghapus transportasi." : "Network error while deleting transportation.");
      showToast({
        type: "error",
        title: isId ? "Kesalahan Jaringan" : "Network Error",
        message: isId ? "Tidak dapat terhubung ke server saat menghapus transportasi." : "Unable to connect to server while deleting transportation.",
        duration: 4000,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── HEADER SECTION ────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
        <div>
          <h2 className="text-xl font-bold text-[#1F2937] flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-orange-100 text-[#EA580C]">
              <Plane size={20} />
            </span>
            {isId ? "Manajemen Transportasi" : "Transportation Management"}
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            {isId
              ? "Simpan nomor tiket, jadwal keberangkatan, rute, dan rincian moda transportasi liburanmu."
              : "Save ticket numbers, departure schedules, routes, and holiday transportation details."}
          </p>
        </div>

        {selectedTrip && (
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold text-xs sm:text-sm transition-all shadow-xs self-start sm:self-center"
          >
            <Plus size={16} />
            <span>{isId ? "Tambah Transportasi" : "Add Transportation"}</span>
          </button>
        )}
      </div>

      {/* ── TRIP SELECTOR BANNER ───────────────────────────────────────── */}
      {isLoadingTrips ? (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs animate-pulse flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-gray-200" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-gray-200 rounded-md w-1/4" />
            <div className="h-3 bg-gray-200 rounded-md w-1/2" />
          </div>
        </div>
      ) : tripsError ? (
        <div className="bg-red-50 rounded-2xl border border-red-200 p-5 text-center">
          <AlertCircle size={24} className="text-red-500 mx-auto mb-2" />
          <p className="text-xs sm:text-sm text-red-700 font-medium mb-3">{tripsError}</p>
          <button
            onClick={fetchTrips}
            className="px-4 py-1.5 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors"
          >
            {isId ? "Coba Lagi" : "Try Again"}
          </button>
        </div>
      ) : trips.length === 0 ? (
        /* Empty State: No Trips */
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 sm:p-12 text-center max-w-xl mx-auto shadow-2xs">
          <div className="w-16 h-16 rounded-2xl bg-orange-50 text-[#F97316] flex items-center justify-center mx-auto mb-4 border border-orange-100">
            <Compass size={28} />
          </div>
          <h3 className="text-base font-bold text-[#1F2937] mb-1.5">
            {isId ? "Belum Ada Perjalanan Tersimpan" : "No Saved Trips Yet"}
          </h3>
          <p className="text-xs sm:text-sm text-[#6B7280] max-w-md mx-auto leading-relaxed mb-6">
            {isId
              ? "Kamu belum memiliki perjalanan aktif. Buat perjalanan pertamamu terlebih dahulu agar dapat mengelola tiket penerbangan, kereta, dan armada transportasi lainnya."
              : "You don't have any active trips yet. Create your first trip to manage flight tickets, trains, and other transportation."}
          </p>
          <Link
            href="/dashboard/create-trip"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs"
          >
            <PlusCircle size={16} />
            <span>{isId ? "Buat Perjalanan Sekarang" : "Create Trip Now"}</span>
          </Link>
        </div>
      ) : (
        /* Trip Selector Controls */
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-4 sm:p-5 shadow-2xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 max-w-md">
              <label
                htmlFor="trip-select"
                className="block text-[11px] font-bold text-[#6B7280] uppercase tracking-wider mb-1.5"
              >
                {isId ? "Pilih Perjalanan Aktif" : "Select Active Trip"}
              </label>
              <div className="relative">
                <select
                  id="trip-select"
                  value={selectedTripId}
                  onChange={(e) => setSelectedTripId(e.target.value)}
                  className="w-full appearance-none pl-3.5 pr-10 py-2.5 bg-gray-50 hover:bg-gray-100/80 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all cursor-pointer"
                >
                  {trips.map((trip) => (
                    <option key={trip.id} value={trip.id}>
                      {trip.trip_name} — {trip.destination}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] pointer-events-none"
                />
              </div>
            </div>

            {selectedTrip && (
              <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-5">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${selectedTrip.trip_type === "solo"
                    ? "bg-amber-50 text-amber-800 border-amber-200"
                    : "bg-purple-50 text-purple-800 border-purple-200"
                    }`}
                >
                  {selectedTrip.trip_type === "solo" ? <User size={12} /> : <Users size={12} />}
                  <span>{selectedTrip.trip_type === "solo" ? "Solo Trip" : "Group Trip"}</span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-gray-100 text-[#4B5563] border border-gray-200">
                  <Calendar size={12} className="text-[#F97316]" />
                  <span>
                    {formatDateShort(selectedTrip.start_date)} - {formatDateShort(selectedTrip.end_date)}
                  </span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-gray-100 text-[#4B5563] border border-gray-200">
                  <MapPin size={12} className="text-[#F97316]" />
                  <span className="truncate max-w-[150px]">{selectedTrip.destination}</span>
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TRANSPORTATION CONTENT ─────────────────────────────────────── */}
      {selectedTrip && (
        <div className="space-y-4">
          {/* Transportation Mode Tabs Filter */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedTypeFilter("all")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-2 ${
                selectedTypeFilter === "all"
                  ? "bg-[#FFF7ED] text-[#EA580C] border-[#FFEDD5] shadow-2xs"
                  : "bg-white text-[#6B7280] border-[#E5E7EB] hover:bg-gray-50"
              }`}
            >
              <Navigation size={14} className={selectedTypeFilter === "all" ? "text-[#F97316]" : "text-gray-400"} />
              <span>{isId ? "Semua Moda" : "All Modes"}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  selectedTypeFilter === "all" ? "bg-[#EA580C] text-white" : "bg-gray-100 text-gray-600"
                }`}
              >
                {transportations.length}
              </span>
            </button>

            {masterTypes.map((mt) => {
              const Icon = getIconForType(mt.icon || mt.name);
              const count = transportations.filter(
                (t) =>
                  (t.master_transportation_type_id !== null &&
                    t.master_transportation_type_id !== undefined &&
                    t.master_transportation_type_id === mt.id) ||
                  (t.master_type_name || t.type).toLowerCase() === mt.name.toLowerCase()
              ).length;
              const isActive =
                selectedTypeFilter === String(mt.id) ||
                selectedTypeFilter.toLowerCase() === mt.name.toLowerCase();

              return (
                <button
                  key={mt.id}
                  type="button"
                  onClick={() => setSelectedTypeFilter(String(mt.id))}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-2 ${
                    isActive
                      ? "bg-[#FFF7ED] text-[#EA580C] border-[#FFEDD5] shadow-2xs"
                      : "bg-white text-[#6B7280] border-[#E5E7EB] hover:bg-gray-50"
                  }`}
                >
                  <Icon size={14} className={isActive ? "text-[#F97316]" : "text-gray-400"} />
                  <span>{mt.name}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isActive ? "bg-[#EA580C] text-white" : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Transportation Loading State */}
          {isLoadingTransport ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs animate-pulse space-y-3"
                >
                  <div className="flex justify-between items-center">
                    <div className="h-6 w-24 bg-gray-200 rounded-md" />
                    <div className="h-5 w-16 bg-gray-200 rounded-md" />
                  </div>
                  <div className="h-5 w-3/4 bg-gray-200 rounded-md" />
                  <div className="h-4 w-1/2 bg-gray-200 rounded-md" />
                  <div className="pt-2 border-t border-gray-100 flex justify-between">
                    <div className="h-4 w-20 bg-gray-200 rounded-md" />
                    <div className="h-4 w-20 bg-gray-200 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          ) : transportError ? (
            /* Error State */
            <div className="bg-red-50 rounded-2xl border border-red-200 p-8 text-center max-w-lg mx-auto">
              <AlertCircle size={28} className="text-red-500 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-red-900 mb-1">
                {isId ? "Gagal Memuat Transportasi" : "Failed to Load Transportation"}
              </h4>
              <p className="text-xs text-red-700 mb-4">{transportError}</p>
              <button
                onClick={() => fetchTransportations(selectedTrip.id)}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors"
              >
                {isId ? "Coba Lagi" : "Try Again"}
              </button>
            </div>
          ) : filteredTransportations.length === 0 ? (
            /* Empty State */
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 sm:p-12 text-center max-w-xl mx-auto shadow-2xs">
              <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#F97316] flex items-center justify-center mx-auto mb-3.5 border border-orange-100">
                <Plane size={24} />
              </div>
              <h3 className="text-base font-bold text-[#1F2937] mb-1">
                {selectedTypeFilter === "all"
                  ? isId
                    ? "Belum Ada Transportasi Tercatat"
                    : "No Transportation Recorded Yet"
                  : isId
                    ? `Tidak Ada Moda ${getTypeMeta(selectedTypeFilter).label}`
                    : `No ${getTypeMeta(selectedTypeFilter).label} Recorded`}
              </h3>
              <p className="text-xs sm:text-sm text-[#6B7280] max-w-md mx-auto leading-relaxed mb-6">
                {selectedTypeFilter === "all"
                  ? isId
                    ? "Catat nomor tiket penerbangan, kereta api, mobil sewaan, atau shuttle bus untuk liburan ini agar seluruh persiapan perjalanan tersimpan rapi."
                    : "Record flight ticket numbers, trains, rental cars, or shuttle buses for this holiday so all your travel plans stay organized."
                  : isId
                    ? `Belum ada rincian transportasi untuk kategori ${getTypeMeta(selectedTypeFilter).label.toLowerCase()} pada perjalanan ini.`
                    : `No transportation details recorded for ${getTypeMeta(selectedTypeFilter).label.toLowerCase()} on this trip yet.`}
              </p>
              <button
                type="button"
                onClick={handleOpenAdd}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs"
              >
                <Plus size={16} />
                <span>{isId ? "Tambah Transportasi Pertama" : "Add First Transportation"}</span>
              </button>
            </div>
          ) : (
            /* Transportations Cards Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredTransportations.map((item) => {
                const meta = getTypeMeta(item.type);
                const IconComponent = meta.icon;
                const depFormatted = formatDateTime(item.departure_time);
                const arrFormatted = formatDateTime(item.arrival_time);

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs hover:shadow-xs hover:border-[#FDBA74] transition-all flex flex-col justify-between space-y-4 group"
                  >
                    <div className="space-y-3">
                      {/* Card Header: Type Badge & Action Buttons */}
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${meta.bg}`}
                        >
                          <IconComponent size={13} />
                          <span>{meta.label}</span>
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-gray-400 hover:text-[#EA580C] hover:bg-orange-50 rounded-lg transition-colors"
                            title={isId ? "Edit Transportasi" : "Edit Transportation"}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedForDelete(item);
                              setDeleteError(null);
                            }}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title={isId ? "Hapus Transportasi" : "Delete Transportation"}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Provider / Fleet Name */}
                      <div>
                        <h4 className="text-sm font-bold text-[#1F2937] leading-snug line-clamp-1">
                          {item.provider || meta.label}
                        </h4>
                        {(item.departure || item.destination) && (
                          <div className="mt-1 flex items-center gap-1.5 text-xs text-[#4B5563] font-medium">
                            <span className="truncate max-w-[120px] sm:max-w-[150px]">
                              {item.departure || (isId ? "Asal" : "Origin")}
                            </span>
                            <ArrowRight size={13} className="text-[#F97316] shrink-0" />
                            <span className="truncate max-w-[120px] sm:max-w-[150px]">
                              {item.destination || (isId ? "Tujuan" : "Destination")}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Departure & Arrival Schedule Box */}
                      <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-[#FAFAFA] border border-gray-100 text-xs">
                        <div>
                          <span className="text-[10px] font-bold text-[#9CA3AF] uppercase block mb-0.5">
                            {isId ? "Keberangkatan" : "Departure"}
                          </span>
                          <span className="font-semibold text-[#1F2937] block leading-tight">
                            {depFormatted || (isId ? "Fleksibel" : "Flexible")}
                          </span>
                          {item.departure && (
                            <span className="text-[11px] text-[#6B7280] truncate block mt-0.5">
                              {item.departure}
                            </span>
                          )}
                        </div>

                        <div>
                          <span className="text-[10px] font-bold text-[#9CA3AF] uppercase block mb-0.5">
                            {isId ? "Kedatangan / Tiba" : "Arrival"}
                          </span>
                          <span className="font-semibold text-[#1F2937] block leading-tight">
                            {arrFormatted || (isId ? "Menyesuaikan" : "TBD")}
                          </span>
                          {item.destination && (
                            <span className="text-[11px] text-[#6B7280] truncate block mt-0.5">
                              {item.destination}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Notes / Description */}
                      {item.description && (
                        <p className="text-xs text-[#6B7280] bg-white p-2.5 rounded-xl border border-gray-100 leading-relaxed whitespace-pre-wrap">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── MODAL: TAMBAH / EDIT TRANSPORTASI ───────────────────────────── */}
      {isFormOpen && selectedTrip && (
        <div
          onClick={() => !isSubmitting && setIsFormOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200 cursor-pointer"
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full border border-[#E5E7EB] shadow-xl overflow-hidden flex flex-col max-h-[90vh] cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[#F3F4F6] flex items-center justify-between bg-white shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-orange-100 text-[#EA580C]">
                  {editingTransport ? <Edit2 size={18} /> : <Plane size={18} />}
                </span>
                <div>
                  <h3 className="font-bold text-base text-[#1F2937]">
                    {editingTransport
                      ? isId
                        ? "Edit Rincian Transportasi"
                        : "Edit Transportation Details"
                      : isId
                        ? "Tambah Transportasi Baru"
                        : "Add New Transportation"}
                  </h3>
                  <p className="text-[11px] text-[#6B7280]">
                    {selectedTrip.trip_name} ({selectedTrip.destination})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isSubmitting && setIsFormOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
                disabled={isSubmitting}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitForm} className="overflow-y-auto p-6 space-y-4 flex-1">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0 text-red-500" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Transportation Type Select */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  {isId ? "Jenis Moda Transportasi" : "Transportation Mode"} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={formMasterTypeId !== null ? String(formMasterTypeId) : ""}
                    onChange={(e) => {
                      const idNum = Number(e.target.value);
                      setFormMasterTypeId(idNum);
                      const found = masterTypes.find((m) => m.id === idNum);
                      if (found) {
                        setFormType(found.name);
                      }
                    }}
                    required
                    className="w-full appearance-none px-3.5 py-2.5 bg-white border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] transition-colors cursor-pointer"
                  >
                    <option value="" disabled>
                      {isId ? "-- Pilih Jenis Moda Transportasi --" : "-- Select Transportation Mode --"}
                    </option>
                    {/* If editing an existing item whose master is inactive, keep displaying it */}
                    {editingTransport &&
                      editingTransport.master_transportation_type_id &&
                      !masterTypes.some((m) => m.id === editingTransport.master_transportation_type_id) && (
                        <option value={String(editingTransport.master_transportation_type_id)}>
                          {editingTransport.master_type_name || editingTransport.type} ({isId ? "Nonaktif" : "Inactive"})
                        </option>
                      )}
                    {masterTypes.map((mt) => (
                      <option key={mt.id} value={String(mt.id)}>
                        {mt.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] pointer-events-none"
                  />
                </div>
              </div>

              {/* Provider / Fleet Name */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  {isId ? "Armada / Maskapai / Nama Penyedia" : "Carrier / Airline / Provider"}{" "}
                  <span className="text-[#9CA3AF] font-normal">{isId ? "(Opsional)" : "(Optional)"}</span>
                </label>
                <input
                  type="text"
                  value={formProvider}
                  onChange={(e) => setFormProvider(e.target.value)}
                  placeholder={
                    isId
                      ? "Contoh: Garuda Indonesia GA 402, KAI Argo Wilis, Rental Avanza"
                      : "Example: Garuda Indonesia GA 402, Express Train, Car Rental"
                  }
                  maxLength={255}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] placeholder-[#9CA3AF] focus:outline-none focus:border-[#F97316] transition-colors"
                />
              </div>

              {/* Departure & Destination Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#374151] mb-1.5">
                    {isId ? "Lokasi Keberangkatan (Asal)" : "Departure Location (Origin)"}{" "}
                    <span className="text-[#9CA3AF] font-normal">{isId ? "(Opsional)" : "(Optional)"}</span>
                  </label>
                  <LocationAutocomplete
                    value={formDeparture}
                    onChange={setFormDeparture}
                    placeholder={isId ? "Contoh: Jakarta (CGK) / Gambir" : "Example: Jakarta (CGK) / Central Station"}
                    maxLength={255}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#374151] mb-1.5">
                    {isId ? "Lokasi Kedatangan (Tujuan)" : "Arrival Location (Destination)"}{" "}
                    <span className="text-[#9CA3AF] font-normal">{isId ? "(Opsional)" : "(Optional)"}</span>
                  </label>
                  <LocationAutocomplete
                    value={formDestination}
                    onChange={setFormDestination}
                    placeholder={isId ? "Contoh: Bali (DPS) / Tugu" : "Example: Bali (DPS) / Main Station"}
                    maxLength={255}
                  />
                </div>
              </div>

              {/* Departure & Arrival Time Row */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#374151] mb-1.5">
                    {isId ? "Jadwal Berangkat" : "Departure Time"}{" "}
                    <span className="text-[#9CA3AF] font-normal">{isId ? "(Opsional)" : "(Optional)"}</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_148px] gap-2">
                    <input
                      type="date"
                      value={formDepTime && formDepTime.includes("T") ? formDepTime.split("T")[0] : ""}
                      onChange={(e) => {
                        const dateVal = e.target.value;
                        const timePart = formDepTime && formDepTime.includes("T") ? formDepTime.split("T")[1].slice(0, 5) : "08:00";
                        setFormDepTime(dateVal ? `${dateVal}T${timePart}` : "");
                      }}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] focus:outline-none focus:border-[#F97316] transition-colors"
                    />
                    <ClockTimePicker
                      value={formDepTime && formDepTime.includes("T") ? formDepTime.split("T")[1].slice(0, 5) : ""}
                      onChange={(timeVal) => {
                        if (!timeVal) {
                          setFormDepTime("");
                          return;
                        }
                        const datePart =
                          (formDepTime && formDepTime.includes("T") ? formDepTime.split("T")[0] : "") ||
                          (selectedTrip?.start_date ? String(selectedTrip.start_date).split("T")[0] : "") ||
                          new Date().toISOString().split("T")[0];
                        setFormDepTime(`${datePart}T${timeVal}`);
                      }}
                      placeholder={isId ? "Pilih jam" : "Time"}
                      defaultHour={8}
                      defaultMinute={0}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#374151] mb-1.5">
                    {isId ? "Perkiraan Tiba" : "Estimated Arrival"}{" "}
                    <span className="text-[#9CA3AF] font-normal">{isId ? "(Opsional)" : "(Optional)"}</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_148px] gap-2">
                    <input
                      type="date"
                      value={formArrTime && formArrTime.includes("T") ? formArrTime.split("T")[0] : ""}
                      onChange={(e) => {
                        const dateVal = e.target.value;
                        const timePart = formArrTime && formArrTime.includes("T") ? formArrTime.split("T")[1].slice(0, 5) : "10:00";
                        setFormArrTime(dateVal ? `${dateVal}T${timePart}` : "");
                      }}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] focus:outline-none focus:border-[#F97316] transition-colors"
                    />
                    <ClockTimePicker
                      value={formArrTime && formArrTime.includes("T") ? formArrTime.split("T")[1].slice(0, 5) : ""}
                      onChange={(timeVal) => {
                        if (!timeVal) {
                          setFormArrTime("");
                          return;
                        }
                        const datePart =
                          (formArrTime && formArrTime.includes("T") ? formArrTime.split("T")[0] : "") ||
                          (formDepTime && formDepTime.includes("T") ? formDepTime.split("T")[0] : "") ||
                          (selectedTrip?.start_date ? String(selectedTrip.start_date).split("T")[0] : "") ||
                          new Date().toISOString().split("T")[0];
                        setFormArrTime(`${datePart}T${timeVal}`);
                      }}
                      placeholder={isId ? "Pilih jam" : "Time"}
                      defaultHour={10}
                      defaultMinute={0}
                    />
                  </div>
                </div>
              </div>

              {/* Description / Notes */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  {isId ? "Rincian Tambahan / Kode Booking / Kontak Driver" : "Additional Details / Booking Code / Driver Contact"}{" "}
                  <span className="text-[#9CA3AF] font-normal">{isId ? "(Opsional)" : "(Optional)"}</span>
                </label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder={
                    isId
                      ? "Tambahkan kode booking tiket, gate terminal bandara, kontak driver atau rincian penting lainnya..."
                      : "Add booking code, airport terminal gate, driver contact, or other important details..."
                  }
                  rows={3}
                  maxLength={1000}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] placeholder-[#9CA3AF] focus:outline-none focus:border-[#F97316] transition-colors resize-none"
                />
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-[#F3F4F6] flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  {isId ? "Batal" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 size={15} className="animate-spin" />}
                  <span>
                    {isSubmitting
                      ? isId
                        ? "Menyimpan..."
                        : "Saving..."
                      : isId
                        ? "Simpan Transportasi"
                        : "Save Transportation"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: KONFIRMASI HAPUS ─────────────────────────────────────── */}
      {selectedForDelete && (
        <div
          onClick={() => !isDeleting && setSelectedForDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200 cursor-pointer"
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full border border-[#E5E7EB] shadow-xl p-6 text-center space-y-4 cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-100">
              <AlertTriangle size={24} />
            </div>

            <div>
              <h3 className="text-base font-bold text-[#1F2937]">
                {isId ? "Hapus Rincian Transportasi?" : "Delete Transportation Details?"}
              </h3>
              <p className="text-xs sm:text-sm text-[#6B7280] mt-1.5 leading-relaxed">
                {isId ? "Apakah kamu yakin ingin menghapus data transportasi " : "Are you sure you want to delete transportation "}
                <span className="font-bold text-[#1F2937]">
                  &quot;{selectedForDelete.provider || selectedForDelete.type}&quot;
                </span>
                {isId
                  ? "? Tindakan ini akan menghapus data tiket/armada dari database secara permanen."
                  : "? This action will permanently delete the ticket/transport entry from the database."}
              </p>
            </div>

            {deleteError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 text-left">
                <AlertCircle size={15} className="shrink-0 text-red-500" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedForDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-gray-700 hover:bg-gray-100 transition-colors"
              >
                {isId ? "Batal" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold transition-all shadow-xs disabled:opacity-50"
              >
                {isDeleting && <Loader2 size={15} className="animate-spin" />}
                <span>
                  {isDeleting
                    ? isId
                      ? "Menghapus..."
                      : "Deleting..."
                    : isId
                      ? "Ya, Hapus"
                      : "Yes, Delete"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
