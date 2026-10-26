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
    spent_amount?: number;
    remaining_amount?: number;
    used_percentage?: number;
    is_over_budget?: boolean;
    expense_count?: number;
  }>;
  personal_budget_summary?: {
    total_allocated: number;
    total_spent: number;
    remaining_budget: number;
    used_percentage: number;
    is_over_budget: boolean;
    expense_count: number;
    category_count: number;
    budget_notes?: string | null;
  };
}

export interface MemberChecklistItem {
  id: string;
  trip_id: string;
  member_id?: string | null;
  item: string;
  is_completed: boolean;
}

export interface MemberChecklistsData {
  admin_checklists: MemberChecklistItem[];
  personal_checklists: MemberChecklistItem[];
  summary: {
    total_personal: number;
    completed_personal: number;
    max_personal: number;
    can_add: boolean;
  };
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
export async function getMemberTripWithApi(memberToken: string): Promise<{
  success: boolean;
  statusCode?: number;
  data?: MemberTripDetails;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/member/trip`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${memberToken}`,
        "X-Member-Token": memberToken,
      },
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
 * Fetches admin reference checklists and member's own personal checklists
 */
export async function getMemberChecklistsWithApi(memberToken: string): Promise<{
  success: boolean;
  statusCode?: number;
  data?: MemberChecklistsData;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/member/checklists`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${memberToken}`,
        "X-Member-Token": memberToken,
      },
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

    return {
      success: true,
      statusCode: 200,
      data: {
        admin_checklists: data.admin_checklists || [],
        personal_checklists: data.personal_checklists || [],
        summary: data.summary || {
          total_personal: 0,
          completed_personal: 0,
          max_personal: 5,
          can_add: true,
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
  input: { item: string; is_completed?: boolean }
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: MemberChecklistItem;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/member/checklists`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${memberToken}`,
        "X-Member-Token": memberToken,
      },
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
 * Updates a member's personal checklist item (toggle completed or edit text)
 */
export async function updateMemberChecklistWithApi(
  memberToken: string,
  checklistId: string,
  input: { item?: string; is_completed?: boolean }
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: MemberChecklistItem;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/member/checklists/${encodeURIComponent(checklistId)}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${memberToken}`,
        "X-Member-Token": memberToken,
      },
      body: JSON.stringify(input),
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        statusCode: res.status,
        error: data.message || "Gagal memperbarui checklist pribadi.",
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
  checklistId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/member/checklists/${encodeURIComponent(checklistId)}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${memberToken}`,
        "X-Member-Token": memberToken,
      },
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
export async function getMemberExpensesWithApi(memberToken: string): Promise<{
  success: boolean;
  statusCode?: number;
  data?: MemberExpenseItem[];
  summary?: { total_spent: number; count: number };
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/member/expenses`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${memberToken}`,
        "X-Member-Token": memberToken,
      },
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
  }
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: MemberExpenseItem;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/member/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${memberToken}`,
        "X-Member-Token": memberToken,
      },
      body: JSON.stringify(input),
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
  }
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: MemberExpenseItem;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/member/expenses/${encodeURIComponent(expenseId)}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${memberToken}`,
        "X-Member-Token": memberToken,
      },
      body: JSON.stringify(input),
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
  expenseId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/member/expenses/${encodeURIComponent(expenseId)}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${memberToken}`,
        "X-Member-Token": memberToken,
      },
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
