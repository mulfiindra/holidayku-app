import type { TripMember } from "./members";

export interface Trip {
  id: string;
  trip_code: string;
  trip_name: string;
  destination: string;
  trip_type: "solo" | "group";
  start_date: string;
  end_date: string;
  description: string | null;
  budget_notes?: string | null;
  members?: TripMember[];
  created_at: string;
  updated_at: string;
}

export interface TripInput {
  tripName: string;
  destination: string;
  tripType: "solo" | "group";
  startDate: string;
  endDate: string;
  description?: string;
  budget_notes?: string;
  members?: string[];
}

export interface TripSummary {
  totalTrips: number;
  upcomingTrips: number;
  pastTrips: number;
  ongoingTrips: number;
}

const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

/**
 * Retrieves trips owned by the authenticated user
 */
export async function getUserTripsWithApi(token: string): Promise<{
  success: boolean;
  data?: Trip[];
  count?: number;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        error: data.message || "Gagal memuat daftar perjalanan.",
      };
    }

    return {
      success: true,
      data: data.data || [],
      count: data.count || 0,
    };
  } catch (err) {
    console.error("[Trips] Connection error to backend API:", err);
    return {
      success: false,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Retrieves trip details by id for owner
 */
export async function getTripDetailWithApi(token: string, id: string): Promise<{
  success: boolean;
  data?: Trip;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/${encodeURIComponent(id)}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        error: data.message || "Perjalanan tidak ditemukan.",
      };
    }

    return {
      success: true,
      data: data.data,
    };
  } catch (err) {
    console.error("[Trips] Connection error getting trip detail:", err);
    return {
      success: false,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Creates a new trip with backend-generated unique Trip Code
 */
export async function createTripWithApi(token: string, trip: TripInput): Promise<{
  success: boolean;
  data?: Trip;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(trip),
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        error: data.message || "Gagal membuat perjalanan baru.",
      };
    }

    return {
      success: true,
      data: data.data,
      message: data.message,
    };
  } catch (err) {
    console.error("[Trips] Connection error creating trip:", err);
    return {
      success: false,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Updates trip information
 */
export async function updateTripWithApi(
  token: string,
  id: string,
  trip: Partial<TripInput>
): Promise<{
  success: boolean;
  data?: Trip;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(trip),
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        error: data.message || "Gagal memperbarui perjalanan.",
      };
    }

    return {
      success: true,
      data: data.data,
      message: data.message,
    };
  } catch (err) {
    console.error("[Trips] Connection error updating trip:", err);
    return {
      success: false,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Permanently deletes a trip
 */
export async function deleteTripWithApi(token: string, id: string): Promise<{
  success: boolean;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        error: data.message || "Gagal menghapus perjalanan.",
      };
    }

    return {
      success: true,
      message: data.message,
    };
  } catch (err) {
    console.error("[Trips] Connection error deleting trip:", err);
    return {
      success: false,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Retrieves trip statistics for dashboard
 */
export async function getTripSummaryWithApi(token: string): Promise<{
  success: boolean;
  summary?: TripSummary;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/summary`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        error: data.message || "Gagal memuat ringkasan perjalanan.",
      };
    }

    return {
      success: true,
      summary: data.summary,
    };
  } catch (err) {
    console.error("[Trips] Connection error getting trip summary:", err);
    return {
      success: false,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}
