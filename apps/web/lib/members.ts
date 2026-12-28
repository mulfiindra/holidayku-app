export interface TripMember {
  id: string;
  trip_id: string;
  user_id?: string | null;
  name: string;
  member_code: string;
  role: "admin" | "member";
  status: "active" | "inactive";
  joined_at?: string;
  created_at: string;
  updated_at?: string;
}

export interface MemberAuthResult {
  success: boolean;
  statusCode?: number;
  token?: string;
  member?: {
    id: string;
    name: string;
    role: string;
    member_code: string;
  };
  trip?: {
    id: string;
    trip_code: string;
    trip_name: string;
    destination: string;
    trip_type: "solo" | "group";
    start_date: string;
    end_date: string;
    description: string | null;
  };
  error?: string;
}

export interface MemberTripDetails {
  member: {
    id: string;
    name: string;
    role: string;
    member_code: string;
  };
  trip: {
    id: string;
    trip_code: string;
    trip_name: string;
    destination: string;
    trip_type: "solo" | "group";
    start_date: string;
    end_date: string;
    description: string | null;
    budget_notes?: string | null;
  };
  itineraries: Array<{
    id: string;
    trip_id: string;
    date: string;
    time: string | null;
    activity: string;
    location: string | null;
    description: string | null;
  }>;
  transportations: Array<{
    id: string;
    trip_id: string;
    type: string;
    provider: string | null;
    departure: string | null;
    destination: string | null;
    departure_time: string | null;
    arrival_time: string | null;
    description: string | null;
  }>;
  budget_categories: Array<{
    id: string;
    trip_id: string;
    name: string;
    notes?: string | null;
    allocated_amount: number;
  }>;
  personal_budget_summary?: {
    total_allocated: number;
    reference_budget_per_member?: number;
    category_count: number;
    budget_notes?: string | null;
    budget_status?: string;
  };
}

export interface MemberChecklistItem {
  id: string;
  trip_id: string;
  member_id?: string | null;
  item: string;
  is_completed: boolean;
  source?: "trip" | "personal";
}

export interface MemberChecklistSummary {
  total_items: number;
  completed_items: number;
  pending_items: number;
  progress_percentage: number;
  personal_count: number;
  max_personal: number;
  can_add_personal: boolean;
  // Backward compatibility
  total_personal?: number;
  completed_personal?: number;
  can_add?: boolean;
}

export interface MemberChecklistsData {
  items: MemberChecklistItem[];
  summary: MemberChecklistSummary;
  admin_checklists: MemberChecklistItem[];
  personal_checklists: MemberChecklistItem[];
}

export interface MemberExpenseItem {
  id: string;
  trip_id: string;
  member_id?: string | null;
  budget_category_id: string;
  category_name?: string;
  description: string;
  amount: number;
  expense_date: string;
}

const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

// ── MEMBER PERSONAL ACCESS CLIENT HELPERS ────────────────────────────────────

/**
 * Validates member access code and issues session token
 */
export async function authenticateMemberCodeWithApi(code: string): Promise<MemberAuthResult> {
  try {
    const res = await fetch(`${API_URL}/member/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: code.trim().toUpperCase() }),
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Kode akses tidak valid atau tidak aktif.",
      };
    }

    return {
      success: true,
      statusCode: 200,
      token: data.token,
      member: data.member,
      trip: data.trip,
    };
  } catch (err) {
    console.error("[Members] Connection error authenticating code:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Fetches member trip overview (trip details, itineraries, transportations, budget categories)
 */
export async function getMemberTripWithApi(
  memberToken: string,
  tripId?: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: MemberTripDetails;
  error?: string;
}> {
  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${memberToken}`,
      "X-Member-Token": memberToken,
    };
    if (tripId) {
      headers["X-Trip-Id"] = tripId;
    }

    const url = tripId
      ? `${API_URL}/member/trip?trip_id=${encodeURIComponent(tripId)}`
      : `${API_URL}/member/trip`;

    const res = await fetch(url, {
      method: "GET",
      headers,
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal memuat informasi perjalanan.",
      };
    }

    return {
      success: true,
      statusCode: 200,
      data: {
        member: data.member,
        trip: data.trip,
        itineraries: data.itineraries || [],
        transportations: data.transportations || [],
        budget_categories: data.budget_categories || [],
      },
    };
  } catch (err) {
    console.error("[Members] Connection error fetching member trip:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Fetches admin reference checklists and member's own personal checklists (unified)
 */
export async function getMemberChecklistsWithApi(
  memberToken: string,
  tripId?: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: MemberChecklistsData;
  error?: string;
}> {
  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${memberToken}`,
      "X-Member-Token": memberToken,
    };
    if (tripId) {
      headers["X-Trip-Id"] = tripId;
    }

    const url = tripId
      ? `${API_URL}/member/checklists?trip_id=${encodeURIComponent(tripId)}`
      : `${API_URL}/member/checklists`;

    const res = await fetch(url, {
      method: "GET",
      headers,
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal memuat checklist perjalanan.",
      };
    }

    const adminChecklists: MemberChecklistItem[] = data.admin_checklists || [];
    const personalChecklists: MemberChecklistItem[] = data.personal_checklists || [];
    const items: MemberChecklistItem[] =
      data.items || [...adminChecklists, ...personalChecklists];

    return {
      success: true,
      statusCode: 200,
      data: {
        items,
        admin_checklists: adminChecklists,
        personal_checklists: personalChecklists,
        summary: data.summary || {
          total_items: items.length,
          completed_items: items.filter((i) => i.is_completed).length,
          pending_items: items.filter((i) => !i.is_completed).length,
          progress_percentage: 0,
          personal_count: personalChecklists.length,
          max_personal: 5,
          can_add_personal: personalChecklists.length < 5,
        },
      },
    };
  } catch (err) {
    console.error("[Members] Connection error fetching checklists:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Adds a new personal checklist item for the member (enforces max 5)
 */
export async function createMemberChecklistWithApi(
  memberToken: string,
  input: { item: string; is_completed?: boolean },
  tripId?: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: MemberChecklistItem;
  error?: string;
}> {
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberToken}`,
      "X-Member-Token": memberToken,
    };
    if (tripId) {
      headers["X-Trip-Id"] = tripId;
    }

    const url = tripId
      ? `${API_URL}/member/checklists?trip_id=${encodeURIComponent(tripId)}`
      : `${API_URL}/member/checklists`;

    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(input),
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal menambahkan checklist pribadi.",
      };
    }

    return {
      success: true,
      statusCode: 201,
      data: data.data,
    };
  } catch (err) {
    console.error("[Members] Connection error adding personal checklist:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Updates a checklist item (toggle completed or edit text)
 */
export async function updateMemberChecklistWithApi(
  memberToken: string,
  checklistId: string,
  input: { item?: string; is_completed?: boolean },
  tripId?: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: MemberChecklistItem;
  error?: string;
}> {
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberToken}`,
      "X-Member-Token": memberToken,
    };
    if (tripId) {
      headers["X-Trip-Id"] = tripId;
    }

    const url = tripId
      ? `${API_URL}/member/checklists/${encodeURIComponent(checklistId)}?trip_id=${encodeURIComponent(tripId)}`
      : `${API_URL}/member/checklists/${encodeURIComponent(checklistId)}`;

    const res = await fetch(url, {
      method: "PATCH",
      headers,
      body: JSON.stringify(input),
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal memperbarui checklist.",
      };
    }

    return {
      success: true,
      statusCode: 200,
      data: data.data,
    };
  } catch (err) {
    console.error("[Members] Connection error updating checklist:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Deletes a member's personal checklist item
 */
export async function deleteMemberChecklistWithApi(
  memberToken: string,
  checklistId: string,
  tripId?: string
): Promise<{
  success: boolean;
  statusCode?: number;
  message?: string;
  error?: string;
}> {
  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${memberToken}`,
      "X-Member-Token": memberToken,
    };
    if (tripId) {
      headers["X-Trip-Id"] = tripId;
    }

    const url = tripId
      ? `${API_URL}/member/checklists/${encodeURIComponent(checklistId)}?trip_id=${encodeURIComponent(tripId)}`
      : `${API_URL}/member/checklists/${encodeURIComponent(checklistId)}`;

    const res = await fetch(url, {
      method: "DELETE",
      headers,
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal menghapus checklist pribadi.",
      };
    }

    return {
      success: true,
      statusCode: 200,
      message: data.message,
    };
  } catch (err) {
    console.error("[Members] Connection error deleting checklist:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Fetches member's own personal expenses
 */
export async function getMemberExpensesWithApi(
  memberToken: string,
  tripId?: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: MemberExpenseItem[];
  summary?: { count: number };
  error?: string;
}> {
  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${memberToken}`,
      "X-Member-Token": memberToken,
    };
    if (tripId) {
      headers["X-Trip-Id"] = tripId;
    }

    const url = tripId
      ? `${API_URL}/member/expenses?trip_id=${encodeURIComponent(tripId)}`
      : `${API_URL}/member/expenses`;

    const res = await fetch(url, {
      method: "GET",
      headers,
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal memuat pengeluaran pribadi.",
      };
    }

    return {
      success: true,
      statusCode: 200,
      data: data.data || [],
      summary: data.summary,
    };
  } catch (err) {
    console.error("[Members] Connection error fetching member expenses:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Records a personal expense for the member
 */
export async function createMemberExpenseWithApi(
  memberToken: string,
  input: {
    description: string;
    budget_category_id: string;
    amount: number;
    expense_date: string;
  },
  tripId?: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: MemberExpenseItem;
  error?: string;
}> {
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberToken}`,
      "X-Member-Token": memberToken,
    };
    if (tripId) {
      headers["X-Trip-Id"] = tripId;
    }

    const url = tripId
      ? `${API_URL}/member/expenses?trip_id=${encodeURIComponent(tripId)}`
      : `${API_URL}/member/expenses`;

    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(tripId ? { ...input, trip_id: tripId } : input),
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal mencatat pengeluaran pribadi.",
      };
    }

    return {
      success: true,
      statusCode: 201,
      data: data.data,
    };
  } catch (err) {
    console.error("[Members] Connection error creating member expense:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Updates a member's personal expense
 */
export async function updateMemberExpenseWithApi(
  memberToken: string,
  expenseId: string,
  input: {
    description?: string;
    budget_category_id?: string;
    amount?: number;
    expense_date?: string;
  },
  tripId?: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: MemberExpenseItem;
  error?: string;
}> {
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberToken}`,
      "X-Member-Token": memberToken,
    };
    if (tripId) {
      headers["X-Trip-Id"] = tripId;
    }

    const url = tripId
      ? `${API_URL}/member/expenses/${encodeURIComponent(expenseId)}?trip_id=${encodeURIComponent(tripId)}`
      : `${API_URL}/member/expenses/${encodeURIComponent(expenseId)}`;

    const res = await fetch(url, {
      method: "PATCH",
      headers,
      body: JSON.stringify(tripId ? { ...input, trip_id: tripId } : input),
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal memperbarui pengeluaran.",
      };
    }

    return {
      success: true,
      statusCode: 200,
      data: data.data,
    };
  } catch (err) {
    console.error("[Members] Connection error updating member expense:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Deletes a member's personal expense
 */
export async function deleteMemberExpenseWithApi(
  memberToken: string,
  expenseId: string,
  tripId?: string
): Promise<{
  success: boolean;
  statusCode?: number;
  error?: string;
}> {
  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${memberToken}`,
      "X-Member-Token": memberToken,
    };
    if (tripId) {
      headers["X-Trip-Id"] = tripId;
    }

    const url = tripId
      ? `${API_URL}/member/expenses/${encodeURIComponent(expenseId)}?trip_id=${encodeURIComponent(tripId)}`
      : `${API_URL}/member/expenses/${encodeURIComponent(expenseId)}`;

    const res = await fetch(url, {
      method: "DELETE",
      headers,
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal menghapus pengeluaran.",
      };
    }

    return {
      success: true,
      statusCode: 200,
    };
  } catch (err) {
    console.error("[Members] Connection error deleting member expense:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

// ── ADMIN TRIP MEMBERS MANAGEMENT HELPERS ────────────────────────────────────

/**
 * Retrieves list of members of a trip (admin only)
 */
export async function getTripMembersWithApi(
  adminToken: string,
  tripId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: TripMember[];
  count?: number;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/${encodeURIComponent(tripId)}/members`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal memuat anggota perjalanan.",
      };
    }

    return {
      success: true,
      statusCode: 200,
      data: data.data || [],
      count: data.count || 0,
    };
  } catch (err) {
    console.error("[Members] Connection error getting trip members:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Adds a new member to an existing trip (admin only)
 */
export async function addTripMemberWithApi(
  adminToken: string,
  tripId: string,
  name: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: TripMember;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/${encodeURIComponent(tripId)}/members`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: name.trim() }),
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal menambahkan anggota perjalanan.",
      };
    }

    return {
      success: true,
      statusCode: 201,
      data: data.data,
    };
  } catch (err) {
    console.error("[Members] Connection error adding trip member:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Updates an existing member (name, status) (admin only)
 */
export async function updateTripMemberWithApi(
  adminToken: string,
  tripId: string,
  memberId: string,
  input: { name?: string; status?: "active" | "inactive" }
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: TripMember;
  error?: string;
}> {
  try {
    const res = await fetch(
      `${API_URL}/trips/${encodeURIComponent(tripId)}/members/${encodeURIComponent(memberId)}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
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
        error: data.message || "Gagal memperbarui data anggota.",
      };
    }

    return {
      success: true,
      statusCode: 200,
      data: data.data,
    };
  } catch (err) {
    console.error("[Members] Connection error updating trip member:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Removes a member from a trip (admin only)
 */
export async function deleteTripMemberWithApi(
  adminToken: string,
  tripId: string,
  memberId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  error?: string;
}> {
  try {
    const res = await fetch(
      `${API_URL}/trips/${encodeURIComponent(tripId)}/members/${encodeURIComponent(memberId)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
        cache: "no-store",
      }
    );

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal menghapus anggota perjalanan.",
      };
    }

    return {
      success: true,
      statusCode: 200,
    };
  } catch (err) {
    console.error("[Members] Connection error deleting trip member:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

/**
 * Destroys member session on Elysia API
 */
export async function destroyMemberSessionOnApi(memberToken: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/member/logout`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${memberToken}`,
        "X-Member-Token": memberToken,
      },
      cache: "no-store",
    });
    return res.ok;
  } catch (err) {
    console.error("[Members] Error destroying member session on API:", err);
    return false;
  }
}
