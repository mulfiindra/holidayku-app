export interface Itinerary {
  id: string;
  trip_id: string;
  date: string;
  time: string | null;
  activity: string;
  location: string | null;
  description: string | null;
}

export interface ItineraryInput {
  date: string;
  time?: string | null;
  activity: string;
  location?: string | null;
  description?: string | null;
}

const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

/**
 * Retrieves itineraries for a specific trip
 */
export async function getTripItinerariesWithApi(
  token: string,
  tripId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: Itinerary[];
  count?: number;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/${encodeURIComponent(tripId)}/itineraries`, {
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
        statusCode: res.status,
        error: data.message || "Gagal memuat agenda perjalanan.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data || [],
      count: data.count || 0,
    };
  } catch (err) {
    console.error("[Itineraries] Connection error to backend API:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Retrieves a single itinerary detail
 */
export async function getItineraryDetailWithApi(
  token: string,
  tripId: string,
  itineraryId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: Itinerary;
  error?: string;
}> {
  try {
    const res = await fetch(
      `${API_URL}/trips/${encodeURIComponent(tripId)}/itineraries/${encodeURIComponent(itineraryId)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Agenda tidak ditemukan.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data,
    };
  } catch (err) {
    console.error("[Itineraries] Connection error to backend API:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Creates a new itinerary for a trip
 */
export async function createItineraryWithApi(
  token: string,
  tripId: string,
  input: ItineraryInput
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: Itinerary;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/${encodeURIComponent(tripId)}/itineraries`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal menambahkan agenda.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data,
      message: data.message,
    };
  } catch (err) {
    console.error("[Itineraries] Connection error creating itinerary:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Updates an existing itinerary
 */
export async function updateItineraryWithApi(
  token: string,
  tripId: string,
  itineraryId: string,
  input: Partial<ItineraryInput>
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: Itinerary;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(
      `${API_URL}/trips/${encodeURIComponent(tripId)}/itineraries/${encodeURIComponent(itineraryId)}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(input),
        cache: "no-store",
      }
    );

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal memperbarui agenda.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data,
      message: data.message,
    };
  } catch (err) {
    console.error("[Itineraries] Connection error updating itinerary:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Deletes an itinerary
 */
export async function deleteItineraryWithApi(
  token: string,
  tripId: string,
  itineraryId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(
      `${API_URL}/trips/${encodeURIComponent(tripId)}/itineraries/${encodeURIComponent(itineraryId)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal menghapus agenda.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      message: data.message,
    };
  } catch (err) {
    console.error("[Itineraries] Connection error deleting itinerary:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}
