export interface ChecklistItem {
  id: string;
  trip_id: string;
  item: string;
  member_id?: string | null;
  is_completed?: boolean;
}

export interface ChecklistSummary {
  total_items: number;
  completed_items: number;
  pending_items: number;
  progress_percentage: number;
}

export interface ChecklistInput {
  item: string;
  is_completed?: boolean;
}

const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

/**
 * Retrieves checklist items and progress summary for a trip
 */
export async function getTripChecklistsWithApi(
  token: string,
  tripId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: ChecklistItem[];
  summary?: ChecklistSummary;
  count?: number;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/${encodeURIComponent(tripId)}/checklists`, {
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
        error: data.message || "Gagal memuat daftar checklist.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data || [],
      summary: data.summary,
      count: data.count || 0,
    };
  } catch (err) {
    console.error("[Checklists] Connection error to backend API:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Adds a new checklist item to a trip
 */
export async function createChecklistItemWithApi(
  token: string,
  tripId: string,
  input: ChecklistInput
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: ChecklistItem;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/${encodeURIComponent(tripId)}/checklists`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal menambahkan item checklist.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data,
      message: data.message,
    };
  } catch (err) {
    console.error("[Create Checklist Item] Connection error:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Updates a checklist item (name or toggle status)
 */
export async function updateChecklistItemWithApi(
  token: string,
  tripId: string,
  checklistId: string,
  input: Partial<ChecklistInput>
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: ChecklistItem;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(
      `${API_URL}/trips/${encodeURIComponent(tripId)}/checklists/${encodeURIComponent(checklistId)}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(input),
      }
    );

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal memperbarui item checklist.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data,
      message: data.message,
    };
  } catch (err) {
    console.error("[Update Checklist Item] Connection error:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Deletes a checklist item
 */
export async function deleteChecklistItemWithApi(
  token: string,
  tripId: string,
  checklistId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(
      `${API_URL}/trips/${encodeURIComponent(tripId)}/checklists/${encodeURIComponent(checklistId)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal menghapus item checklist.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      message: data.message,
    };
  } catch (err) {
    console.error("[Delete Checklist Item] Connection error:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}
