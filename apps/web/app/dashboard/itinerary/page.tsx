"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  Plus,
  MapPin,
  Edit2,
  Trash2,
  Compass,
  AlertCircle,
  Loader2,
  X,
  ChevronDown,
  User,
  Users,
  CheckCircle2,
  FileText,
  Filter,
  PlusCircle,
  AlertTriangle,
} from "lucide-react";
import type { Trip } from "@/lib/trips";
import type { Itinerary } from "@/lib/itineraries";
import { useToast } from "@/context/ToastContext";
import { useLocale } from "@/context/LocaleContext";
import { LocationAutocomplete } from "@/components/ui/LocationAutocomplete";

export default function ItineraryPage() {
  const { showToast } = useToast();
  const { locale } = useLocale();
  const isId = locale === "id";

  // Trips & selected trip state
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string>("");
  const [isLoadingTrips, setIsLoadingTrips] = useState(true);
  const [tripsError, setTripsError] = useState<string | null>(null);

  // Itinerary state
  const [itineraries, setItineraries] = useState<Itinerary[]>([]);
  const [isLoadingItineraries, setIsLoadingItineraries] = useState(false);
  const [itineraryError, setItineraryError] = useState<string | null>(null);

  // Filter state
  const [selectedDayFilter, setSelectedDayFilter] = useState<string>("all");

  // Form Modal state (Add / Edit)
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItinerary, setEditingItinerary] = useState<Itinerary | null>(null);
  const [formDate, setFormDate] = useState("");
  const [formTime, setFormTime] = useState("");
  const [formActivity, setFormActivity] = useState("");
  const [formLocation, setFormLocation] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Modal state
  const [selectedItineraryForDelete, setSelectedItineraryForDelete] = useState<Itinerary | null>(null);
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

  useEffect(() => {
    fetchTrips();
  }, []);

  // Selected Trip object
  const selectedTrip = useMemo(() => {
    return trips.find((t) => t.id === selectedTripId) || null;
  }, [trips, selectedTripId]);

  // 2. Fetch itineraries when selectedTripId changes
  const fetchItineraries = async (tripId: string) => {
    if (!tripId) {
      setItineraries([]);
      return;
    }

    setIsLoadingItineraries(true);
    setItineraryError(null);

    try {
      const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}/itineraries`, {
        headers: { "Cache-Control": "no-cache" },
      });
      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setItineraryError(data.message || (isId ? "Gagal memuat agenda perjalanan." : "Failed to load trip itinerary."));
        setItineraries([]);
      } else {
        setItineraries(data.data || []);
      }
    } catch (err) {
      console.error("[Fetch Itineraries Error]", err);
      setItineraryError(isId ? "Tidak dapat terhubung ke server saat memuat agenda." : "Unable to connect to server while loading itinerary.");
    } finally {
      setIsLoadingItineraries(false);
    }
  };

  useEffect(() => {
    if (selectedTripId) {
      setSelectedDayFilter("all");
      fetchItineraries(selectedTripId);
    } else {
      setItineraries([]);
    }
  }, [selectedTripId]);

  // Format date helper
  const formatDateIndonesian = (dateStr: string) => {
    try {
      const cleanDate = dateStr.split("T")[0];
      const d = new Date(`${cleanDate}T00:00:00`);
      return d.toLocaleDateString(isId ? "id-ID" : "en-US", {
        weekday: "long",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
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

  const formatTimeDisplay = (timeStr: string | null) => {
    if (!timeStr) return null;
    const parts = timeStr.split(":");
    if (parts.length >= 2) {
      return `${parts[0]}:${parts[1]}`;
    }
    return timeStr;
  };

  // Compute day index ("Hari 1", "Day 1") relative to trip start
  const getDayBadge = (tripStartDate: string, currentDate: string) => {
    try {
      const s = new Date(`${tripStartDate.split("T")[0]}T00:00:00`).getTime();
      const c = new Date(`${currentDate.split("T")[0]}T00:00:00`).getTime();
      const diffDays = Math.round((c - s) / (1000 * 60 * 60 * 24)) + 1;
      return diffDays > 0 ? (isId ? `Hari ${diffDays}` : `Day ${diffDays}`) : "Agenda";
    } catch {
      return "Agenda";
    }
  };

  // Group itineraries by date
  const groupedItineraries = useMemo(() => {
    const filtered =
      selectedDayFilter === "all"
        ? itineraries
        : itineraries.filter((item) => item.date.split("T")[0] === selectedDayFilter);

    const map = new Map<string, Itinerary[]>();
    for (const item of filtered) {
      const dateKey = item.date.split("T")[0];
      if (!map.has(dateKey)) {
        map.set(dateKey, []);
      }
      map.get(dateKey)!.push(item);
    }

    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [itineraries, selectedDayFilter]);

  // Unique list of dates that exist in itineraries or in trip range
  const availableDates = useMemo(() => {
    const dates = new Set<string>();
    itineraries.forEach((item) => dates.add(item.date.split("T")[0]));
    return Array.from(dates).sort();
  }, [itineraries]);

  // Handle open add modal
  const handleOpenAdd = (defaultDate?: string) => {
    if (!selectedTrip) return;
    if (editingItinerary) {
      setEditingItinerary(null);
      const tripStartIso = String(selectedTrip.start_date).split("T")[0];
      setFormDate(defaultDate || tripStartIso);
      setFormTime("");
      setFormActivity("");
      setFormLocation("");
      setFormDescription("");
    } else if (!formDate) {
      const tripStartIso = String(selectedTrip.start_date).split("T")[0];
      setFormDate(defaultDate || tripStartIso);
    }
    setFormError(null);
    setIsFormOpen(true);
  };

  // Handle open edit modal
  const handleOpenEdit = (item: Itinerary) => {
    if (editingItinerary?.id !== item.id) {
      setEditingItinerary(item);
      setFormDate(item.date.split("T")[0]);
      setFormTime(item.time ? item.time.slice(0, 5) : "");
      setFormActivity(item.activity);
      setFormLocation(item.location || "");
      setFormDescription(item.description || "");
    }
    setFormError(null);
    setIsFormOpen(true);
  };

  // Handle submit form (Add or Edit)
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip) return;

    if (!formActivity.trim()) {
      setFormError(isId ? "Nama aktivitas atau kegiatan wajib diisi." : "Activity name is required.");
      return;
    }

    if (!formDate) {
      setFormError(isId ? "Tanggal agenda wajib dipilih." : "Agenda date is required.");
      return;
    }

    const tripStart = String(selectedTrip.start_date).split("T")[0];
    const tripEnd = String(selectedTrip.end_date).split("T")[0];

    if (formDate < tripStart || formDate > tripEnd) {
      setFormError(
        isId
          ? `Tanggal agenda harus berada dalam rentang perjalanan (${tripStart} s/d ${tripEnd}).`
          : `Agenda date must be within the trip range (${tripStart} to ${tripEnd}).`
      );
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    const payload = {
      date: formDate,
      time: formTime ? formTime : null,
      activity: formActivity.trim(),
      location: formLocation.trim() || null,
      description: formDescription.trim() || null,
    };

    try {
      if (editingItinerary) {
        // Edit mode (PATCH)
        const res = await fetch(
          `/api/trips/${encodeURIComponent(selectedTrip.id)}/itineraries/${encodeURIComponent(editingItinerary.id)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );

        const data = await res.json();
        if (!res.ok || data.status !== "success") {
          const msg = data.message || (isId ? "Gagal memperbarui agenda." : "Failed to update agenda.");
          setFormError(msg);
          showToast({
            type: "error",
            title: isId ? "Gagal Memperbarui" : "Failed to Update",
            message: data.message || (isId ? "Gagal memperbarui agenda perjalanan." : "Failed to update trip agenda."),
            duration: 4000,
          });
          setIsSubmitting(false);
          return;
        }

        showToast({
          type: "success",
          title: isId ? "Agenda Diperbarui!" : "Agenda Updated!",
          message: isId
            ? `Agenda "${payload.activity}" berhasil diperbarui.`
            : `Agenda "${payload.activity}" updated successfully.`,
          duration: 3500,
        });
      } else {
        // Add mode (POST)
        const res = await fetch(
          `/api/trips/${encodeURIComponent(selectedTrip.id)}/itineraries`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );

        const data = await res.json();
        if (!res.ok || data.status !== "success") {
          const msg = data.message || (isId ? "Gagal menambahkan agenda." : "Failed to add agenda.");
          setFormError(msg);
          showToast({
            type: "error",
            title: isId ? "Gagal Menambahkan" : "Failed to Add",
            message: data.message || (isId ? "Gagal menambahkan agenda perjalanan." : "Failed to add trip agenda."),
            duration: 4000,
          });
          setIsSubmitting(false);
          return;
        }

        showToast({
          type: "success",
          title: isId ? "Agenda Ditambahkan!" : "Agenda Added!",
          message: isId
            ? `Agenda "${payload.activity}" berhasil disimpan ke jadwal.`
            : `Agenda "${payload.activity}" saved to schedule.`,
          duration: 3500,
        });
      }

      setIsFormOpen(false);
      setEditingItinerary(null);
      setFormActivity("");
      setFormLocation("");
      setFormDescription("");
      setFormTime("");
      await fetchItineraries(selectedTrip.id);
    } catch (err) {
      console.error("[Submit Itinerary Error]", err);
      const msg = isId ? "Terjadi kesalahan jaringan saat menyimpan agenda." : "Network error while saving agenda.";
      setFormError(msg);
      showToast({
        type: "error",
        title: isId ? "Kesalahan Jaringan" : "Network Error",
        message: isId ? "Tidak dapat terhubung ke server saat menyimpan agenda." : "Unable to connect to server while saving agenda.",
        duration: 4000,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle delete itinerary
  const handleConfirmDelete = async () => {
    if (!selectedTrip || !selectedItineraryForDelete) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      const res = await fetch(
        `/api/trips/${encodeURIComponent(selectedTrip.id)}/itineraries/${encodeURIComponent(selectedItineraryForDelete.id)}`,
        {
          method: "DELETE",
        }
      );

      const data = await res.json();
      if (!res.ok || data.status !== "success") {
        const msg = data.message || (isId ? "Gagal menghapus agenda." : "Failed to delete agenda.");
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

      const deletedTitle = selectedItineraryForDelete.activity;
      setSelectedItineraryForDelete(null);
      showToast({
        type: "success",
        title: isId ? "Agenda Dihapus!" : "Agenda Deleted!",
        message: isId
          ? `Agenda "${deletedTitle}" berhasil dihapus dari jadwal.`
          : `Agenda "${deletedTitle}" deleted from schedule.`,
        duration: 3500,
      });

      await fetchItineraries(selectedTrip.id);
    } catch (err) {
      console.error("[Delete Itinerary Error]", err);
      setDeleteError(isId ? "Terjadi kesalahan jaringan saat menghapus agenda." : "Network error while deleting agenda.");
      showToast({
        type: "error",
        title: isId ? "Kesalahan Jaringan" : "Network Error",
        message: isId ? "Tidak dapat terhubung ke server saat menghapus agenda." : "Unable to connect to server while deleting agenda.",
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
              <Calendar size={20} />
            </span>
            {isId ? "Rencana Itinerary" : "Itinerary Planner"}
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            {isId
              ? "Susun jadwal perjalanan harian, waktu aktivitas, dan lokasi destinasi liburanmu."
              : "Organize your daily travel schedule, activity times, and holiday destination locations."}
          </p>
        </div>

        {selectedTrip && (
          <button
            type="button"
            onClick={() => handleOpenAdd()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold text-xs sm:text-sm transition-all shadow-xs self-start sm:self-center"
          >
            <Plus size={16} />
            <span>{isId ? "Tambah Agenda" : "Add Agenda"}</span>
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
              ? "Kamu belum memiliki perjalanan aktif. Buat perjalanan pertamamu terlebih dahulu agar dapat menyusun agenda aktivitas harian."
              : "You don't have any active trips yet. Create your first trip so you can start planning your daily activities."}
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
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                    selectedTrip.trip_type === "solo"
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

      {/* ── ITINERARY CONTENT ──────────────────────────────────────────── */}
      {selectedTrip && (
        <div className="space-y-4">
          {/* Day Filter Tabs */}
          {availableDates.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedDayFilter("all")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                  selectedDayFilter === "all"
                    ? "bg-[#FFF7ED] text-[#EA580C] border-[#FFEDD5] shadow-2xs"
                    : "bg-white text-[#6B7280] border-[#E5E7EB] hover:bg-gray-50"
                }`}
              >
                {isId ? "Semua Tanggal" : "All Dates"} ({itineraries.length})
              </button>

              {availableDates.map((dateStr) => {
                const dayBadge = getDayBadge(selectedTrip.start_date, dateStr);
                const countForDay = itineraries.filter(
                  (i) => i.date.split("T")[0] === dateStr
                ).length;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setSelectedDayFilter(dateStr)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
                      selectedDayFilter === dateStr
                        ? "bg-[#FFF7ED] text-[#EA580C] border-[#FFEDD5] shadow-2xs"
                        : "bg-white text-[#6B7280] border-[#E5E7EB] hover:bg-gray-50"
                    }`}
                  >
                    <span>{dayBadge}</span>
                    <span className="text-[11px] font-normal opacity-80">
                      ({formatDateShort(dateStr)})
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        selectedDayFilter === dateStr
                          ? "bg-[#EA580C] text-white"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {countForDay}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Itinerary Loading State */}
          {isLoadingItineraries ? (
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 shadow-2xs space-y-4">
              <div className="flex items-center gap-3 animate-pulse">
                <div className="h-6 w-32 bg-gray-200 rounded-md" />
                <div className="h-5 w-20 bg-gray-200 rounded-md" />
              </div>
              <div className="space-y-3 pt-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="p-4 rounded-xl border border-gray-100 bg-[#FAFAFA] animate-pulse flex items-start gap-4"
                  >
                    <div className="h-6 w-16 bg-gray-200 rounded-md shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-1/3 bg-gray-200 rounded-md" />
                      <div className="h-3 w-1/4 bg-gray-200 rounded-md" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : itineraryError ? (
            /* Itinerary Error State */
            <div className="bg-red-50 rounded-2xl border border-red-200 p-8 text-center max-w-lg mx-auto">
              <AlertCircle size={28} className="text-red-500 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-red-900 mb-1">
                {isId ? "Gagal Memuat Agenda" : "Failed to Load Itinerary"}
              </h4>
              <p className="text-xs text-red-700 mb-4">{itineraryError}</p>
              <button
                onClick={() => fetchItineraries(selectedTrip.id)}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors"
              >
                {isId ? "Coba Lagi" : "Try Again"}
              </button>
            </div>
          ) : itineraries.length === 0 ? (
            /* Empty State: Trip Has No Agendas */
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 sm:p-12 text-center max-w-xl mx-auto shadow-2xs">
              <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#F97316] flex items-center justify-center mx-auto mb-3.5 border border-orange-100">
                <Calendar size={24} />
              </div>
              <h3 className="text-base font-bold text-[#1F2937] mb-1">
                {isId ? "Belum Ada Agenda Perjalanan" : "No Trip Agenda Yet"}
              </h3>
              <p className="text-xs sm:text-sm text-[#6B7280] max-w-md mx-auto leading-relaxed mb-6">
                {isId ? (
                  <>
                    Rencanakan waktu kedatangan, tempat menginap, kuliner, dan objek wisata yang ingin kamu kunjungi di{" "}
                    <span className="font-semibold text-[#1F2937]">{selectedTrip.destination}</span>.
                  </>
                ) : (
                  <>
                    Plan your arrival time, accommodation, dining spots, and attractions to visit in{" "}
                    <span className="font-semibold text-[#1F2937]">{selectedTrip.destination}</span>.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={() => handleOpenAdd()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs"
              >
                <Plus size={16} />
                <span>{isId ? "Tambah Agenda Pertama" : "Add First Agenda"}</span>
              </button>
            </div>
          ) : (
            /* Itinerary Timeline List */
            <div className="space-y-6">
              {groupedItineraries.map(([dateKey, items]) => {
                const dayBadge = getDayBadge(selectedTrip.start_date, dateKey);
                const formattedDate = formatDateIndonesian(dateKey);

                return (
                  <div
                    key={dateKey}
                    className="bg-white rounded-2xl border border-[#E5E7EB] p-5 sm:p-6 shadow-2xs space-y-4"
                  >
                    {/* Day Group Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-gray-100 gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#FFF7ED] text-[#EA580C] border border-[#FFEDD5]">
                          {dayBadge}
                        </span>
                        <h3 className="text-sm sm:text-base font-bold text-[#1F2937]">
                          {formattedDate}
                        </h3>
                        <span className="text-xs text-[#9CA3AF] font-medium">
                          ({items.length} {isId ? "aktivitas" : items.length === 1 ? "activity" : "activities"})
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenAdd(dateKey)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#EA580C] hover:bg-orange-50 border border-transparent hover:border-orange-100 transition-colors self-start sm:self-auto"
                      >
                        <Plus size={14} />
                        <span>{isId ? "Tambah di Tanggal Ini" : "Add on This Date"}</span>
                      </button>
                    </div>

                    {/* Activities List */}
                    <div className="space-y-3">
                      {items.map((item) => {
                        const timeFormatted = formatTimeDisplay(item.time);

                        return (
                          <div
                            key={item.id}
                            className="p-3.5 sm:p-4 rounded-xl border border-gray-100 bg-[#FAFAFA] hover:bg-white hover:border-[#FDBA74] hover:shadow-2xs transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-3 group"
                          >
                            <div className="flex items-start gap-3.5 flex-1 min-w-0">
                              {/* Time Pill */}
                              <div className="shrink-0 pt-0.5">
                                {timeFormatted ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C] bg-orange-50 border border-orange-100 px-2.5 py-1 rounded-lg">
                                    <Clock size={12} />
                                    <span>{timeFormatted}</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9CA3AF] bg-gray-100 px-2 py-1 rounded-lg">
                                    <Clock size={12} />
                                    <span>{isId ? "Fleksibel" : "Flexible"}</span>
                                  </span>
                                )}
                              </div>

                              {/* Activity Information */}
                              <div className="flex-1 min-w-0">
                                <h4 className="text-xs sm:text-sm font-bold text-[#1F2937] leading-snug break-words">
                                  {item.activity}
                                </h4>

                                {item.location && (
                                  <p className="text-xs text-[#6B7280] mt-1 flex items-center gap-1.5 break-words">
                                    <MapPin size={13} className="text-[#F97316] shrink-0" />
                                    <span>{item.location}</span>
                                  </p>
                                )}

                                {item.description && (
                                  <div className="mt-2 text-xs text-[#4B5563] bg-white/80 p-2.5 rounded-lg border border-gray-100 whitespace-pre-wrap leading-relaxed">
                                    {item.description}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex items-center gap-1 sm:self-start shrink-0 pt-1 border-t sm:border-t-0 border-gray-100">
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(item)}
                                className="inline-flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-medium text-gray-600 hover:text-[#EA580C] hover:bg-orange-50 transition-colors"
                                title={isId ? "Edit Agenda" : "Edit Agenda"}
                              >
                                <Edit2 size={14} />
                                <span className="hidden sm:inline">Edit</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedItineraryForDelete(item);
                                  setDeleteError(null);
                                }}
                                className="inline-flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-medium text-gray-600 hover:text-red-600 hover:bg-red-50 transition-colors"
                                title={isId ? "Hapus Agenda" : "Delete Agenda"}
                              >
                                <Trash2 size={14} />
                                <span className="hidden sm:inline">{isId ? "Hapus" : "Delete"}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── MODAL: TAMBAH / EDIT AGENDA ─────────────────────────────────── */}
      {isFormOpen && selectedTrip && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200 cursor-pointer"
          onClick={() => !isSubmitting && setIsFormOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full border border-[#E5E7EB] shadow-xl overflow-hidden flex flex-col max-h-[90vh] cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[#F3F4F6] flex items-center justify-between bg-white shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-orange-100 text-[#EA580C]">
                  {editingItinerary ? <Edit2 size={18} /> : <Calendar size={18} />}
                </span>
                <div>
                  <h3 className="font-bold text-base text-[#1F2937]">
                    {editingItinerary
                      ? isId
                        ? "Edit Agenda Perjalanan"
                        : "Edit Trip Agenda"
                      : isId
                        ? "Tambah Agenda Baru"
                        : "Add New Agenda"}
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

            {/* Modal Body Form */}
            <form onSubmit={handleSubmitForm} className="overflow-y-auto p-6 space-y-4 flex-1">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0 text-red-500" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Date Input */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  {isId ? "Tanggal Agenda" : "Agenda Date"} <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formDate}
                  min={String(selectedTrip.start_date).split("T")[0]}
                  max={String(selectedTrip.end_date).split("T")[0]}
                  onChange={(e) => setFormDate(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] focus:outline-none focus:border-[#F97316] transition-colors"
                />
                <p className="text-[11px] text-[#9CA3AF] mt-1">
                  {isId ? "Rentang perjalanan:" : "Trip range:"} {formatDateShort(selectedTrip.start_date)}{" "}
                  {isId ? "s/d" : "to"} {formatDateShort(selectedTrip.end_date)}
                </p>
              </div>

              {/* Time Input */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  {isId ? "Waktu Aktivitas" : "Activity Time"}{" "}
                  <span className="text-[#9CA3AF] font-normal">{isId ? "(Opsional)" : "(Optional)"}</span>
                </label>
                <div className="relative">
                  <Clock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                  <input
                    type="time"
                    value={formTime}
                    onChange={(e) => setFormTime(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] focus:outline-none focus:border-[#F97316] transition-colors"
                  />
                </div>
                <p className="text-[11px] text-[#9CA3AF] mt-1">
                  {isId
                    ? "Biarkan kosong jika aktivitas bersifat fleksibel tanpa waktu spesifik."
                    : "Leave blank if the activity has a flexible schedule without a specific time."}
                </p>
              </div>

              {/* Activity Name */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  {isId ? "Nama Aktivitas / Kegiatan" : "Activity Name"} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formActivity}
                  onChange={(e) => setFormActivity(e.target.value)}
                  placeholder={isId ? "Contoh: Check-in Villa & Istirahat Siang" : "Example: Villa Check-in & Afternoon Rest"}
                  maxLength={255}
                  required
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] placeholder-[#9CA3AF] focus:outline-none focus:border-[#F97316] transition-colors"
                />
              </div>

              {/* Location Input */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  {isId ? "Lokasi Destinasi" : "Location"}{" "}
                  <span className="text-[#9CA3AF] font-normal">{isId ? "(Opsional)" : "(Optional)"}</span>
                </label>
                <LocationAutocomplete
                  value={formLocation}
                  onChange={setFormLocation}
                  placeholder={isId ? "Contoh: Seminyak, Bali atau Pantai Kuta" : "Example: Seminyak, Bali or Kuta Beach"}
                  maxLength={255}
                />
              </div>

              {/* Description Input */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  {isId ? "Catatan / Rincian" : "Notes / Details"}{" "}
                  <span className="text-[#9CA3AF] font-normal">{isId ? "(Opsional)" : "(Optional)"}</span>
                </label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder={
                    isId
                      ? "Tambahkan catatan khusus, rincian reservasi, atau barang yang perlu dibawa..."
                      : "Add special notes, reservation details, or items to bring..."
                  }
                  rows={3}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] placeholder-[#9CA3AF] focus:outline-none focus:border-[#F97316] transition-colors resize-none"
                />
              </div>

              {/* Modal Footer Actions */}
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
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting && <Loader2 size={15} className="animate-spin" />}
                  <span>
                    {isSubmitting
                      ? isId
                        ? "Menyimpan..."
                        : "Saving..."
                      : isId
                        ? "Simpan Agenda"
                        : "Save Agenda"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: KONFIRMASI HAPUS ─────────────────────────────────────── */}
      {selectedItineraryForDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200 cursor-pointer"
          onClick={() => !isDeleting && setSelectedItineraryForDelete(null)}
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
                {isId ? "Hapus Agenda Perjalanan?" : "Delete Trip Agenda?"}
              </h3>
              <p className="text-xs sm:text-sm text-[#6B7280] mt-1.5 leading-relaxed">
                {isId ? "Apakah kamu yakin ingin menghapus aktivitas " : "Are you sure you want to delete activity "}
                <span className="font-bold text-[#1F2937]">
                  &quot;{selectedItineraryForDelete.activity}&quot;
                </span>
                {isId
                  ? "? Tindakan ini akan menghapus data agenda dari database secara permanen."
                  : "? This action will permanently delete the agenda item from the database."}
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
                onClick={() => setSelectedItineraryForDelete(null)}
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
