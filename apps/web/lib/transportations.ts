export interface Transportation {
  id: string;
  trip_id: string;
  master_transportation_type_id?: number;
  type: string;
  master_type_name?: string;
  master_type_icon?: string;
  master_type_is_active?: boolean;
  provider: string | null;
  departure: string | null;
  destination: string | null;
  departure_time: string | null;
  arrival_time: string | null;
  description: string | null;
}

export interface TransportationInput {
  master_transportation_type_id?: number;
  type?: string;
  provider?: string | null;
  departure?: string | null;
  destination?: string | null;
  departure_time?: string | null;
  arrival_time?: string | null;
  description?: string | null;
}

const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

/**
 * Retrieves transportations for a specific trip
 */
export async function getTripTransportationsWithApi(
  token: string,
  tripId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: Transportation[];
  count?: number;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/${encodeURIComponent(tripId)}/transportations`, {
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
        error: data.message || "Gagal memuat daftar transportasi.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data || [],
      count: data.count || 0,
    };
  } catch (err) {
    console.error("[Transportations] Connection error to backend API:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Retrieves a single transportation detail
 */
export async function getTransportationDetailWithApi(
  token: string,
  tripId: string,
  transportationId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: Transportation;
  error?: string;
}> {
  try {
    const res = await fetch(
      `${API_URL}/trips/${encodeURIComponent(tripId)}/transportations/${encodeURIComponent(transportationId)}`,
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
        error: data.message || "Transportasi tidak ditemukan.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data,
    };
  } catch (err) {
    console.error("[Transportations] Connection error to backend API:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Creates a new transportation for a trip
 */
export async function createTransportationWithApi(
  token: string,
  tripId: string,
  input: TransportationInput
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: Transportation;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/${encodeURIComponent(tripId)}/transportations`, {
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
        error: data.message || "Gagal menambahkan transportasi.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data,
      message: data.message,
    };
  } catch (err) {
    console.error("[Transportations] Connection error creating transportation:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Updates an existing transportation
 */
export async function updateTransportationWithApi(
  token: string,
  tripId: string,
  transportationId: string,
  input: Partial<TransportationInput>
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: Transportation;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(
      `${API_URL}/trips/${encodeURIComponent(tripId)}/transportations/${encodeURIComponent(transportationId)}`,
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
        error: data.message || "Gagal memperbarui transportasi.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data,
      message: data.message,
    };
  } catch (err) {
    console.error("[Transportations] Connection error updating transportation:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Deletes a transportation
 */
export async function deleteTransportationWithApi(
  token: string,
  tripId: string,
  transportationId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(
      `${API_URL}/trips/${encodeURIComponent(tripId)}/transportations/${encodeURIComponent(transportationId)}`,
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
        error: data.message || "Gagal menghapus transportasi.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      message: data.message,
    };
  } catch (err) {
    console.error("[Transportations] Connection error deleting transportation:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}
