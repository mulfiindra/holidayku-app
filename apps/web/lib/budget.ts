export interface MemberCategorySpending {
  member_id: string;
  member_name: string;
  member_code: string;
  spent_amount: number;
  remaining_amount: number;
  used_percentage: number;
  is_over_budget: boolean;
  expense_count: number;
}

export interface BudgetCategory {
  id: string;
  trip_id: string;
  name: string;
  notes?: string | null;
  allocated_amount: number; // Reference allocation per member
  member_count?: number;
  total_reference_amount?: number;
  total_spent?: number;
  spent_amount?: number; // Total spent across trip (backward-compatible alias)
  expense_count?: number;
  remaining_amount?: number;
  remaining_reference_amount?: number;
  used_percentage?: number;
  is_over_budget?: boolean;
  unassigned_spent?: number;
  members_spending?: MemberCategorySpending[];
  over_budget_members_count?: number;
}

export interface BudgetCategoryInput {
  name: string;
  allocated_amount: number;
  notes?: string | null;
}

export interface Expense {
  id: string;
  trip_id: string;
  budget_category_id: string;
  category_name?: string;
  description: string;
  amount: number;
  expense_date: string;
  member_id?: string | null;
  member_name?: string | null;
}

export interface ExpenseInput {
  description: string;
  budget_category_id: string;
  amount: number;
  expense_date: string;
  member_id?: string | null;
}

export interface MemberBudgetSummary {
  member_id: string;
  member_name: string;
  member_code: string;
  total_allocated: number;
  total_spent: number;
  remaining_budget: number;
  used_percentage: number;
  is_over_budget: boolean;
  expense_count: number;
}

export interface BudgetSummary {
  total_categories: number;
  total_expenses: number;
  active_member_count?: number;
  reference_budget_per_member?: number;
  total_reference_budget?: number;
  total_spent: number;
  unassigned_spent?: number;
  total_budget: number; // Backward-compatible alias for total_reference_budget
  remaining_budget: number;
  used_percentage: number;
  is_over_budget: boolean;
  members_summary?: MemberBudgetSummary[];
  categories: BudgetCategory[];
  budget_notes?: string | null;
}

const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

// ── Budget Categories API ───────────────────────────────────────────────────

export async function getTripBudgetCategoriesWithApi(
  token: string,
  tripId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: BudgetCategory[];
  count?: number;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/${encodeURIComponent(tripId)}/budget-categories`, {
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
        error: data.message || "Gagal memuat kategori anggaran.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data || [],
      count: data.count || 0,
    };
  } catch (err) {
    console.error("[Budget Categories] Connection error:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

export async function createBudgetCategoryWithApi(
  token: string,
  tripId: string,
  input: BudgetCategoryInput
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: BudgetCategory;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/${encodeURIComponent(tripId)}/budget-categories`, {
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
        error: data.message || "Gagal menambahkan kategori anggaran.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data,
      message: data.message,
    };
  } catch (err) {
    console.error("[Create Budget Category] Connection error:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

export async function updateBudgetCategoryWithApi(
  token: string,
  tripId: string,
  categoryId: string,
  input: Partial<BudgetCategoryInput>
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: BudgetCategory;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(
      `${API_URL}/trips/${encodeURIComponent(tripId)}/budget-categories/${encodeURIComponent(categoryId)}`,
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
        error: data.message || "Gagal memperbarui kategori anggaran.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data,
      message: data.message,
    };
  } catch (err) {
    console.error("[Update Budget Category] Connection error:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

export async function deleteBudgetCategoryWithApi(
  token: string,
  tripId: string,
  categoryId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(
      `${API_URL}/trips/${encodeURIComponent(tripId)}/budget-categories/${encodeURIComponent(categoryId)}`,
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
        error: data.message || "Gagal menghapus kategori anggaran.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      message: data.message,
    };
  } catch (err) {
    console.error("[Delete Budget Category] Connection error:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

// ── Expenses API ─────────────────────────────────────────────────────────────

export async function getTripExpensesWithApi(
  token: string,
  tripId: string,
  categoryId?: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: Expense[];
  count?: number;
  error?: string;
}> {
  try {
    let url = `${API_URL}/trips/${encodeURIComponent(tripId)}/expenses`;
    if (categoryId) {
      url += `?categoryId=${encodeURIComponent(categoryId)}`;
    }

    const res = await fetch(url, {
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
        error: data.message || "Gagal memuat daftar pengeluaran.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data || [],
      count: data.count || 0,
    };
  } catch (err) {
    console.error("[Expenses] Connection error:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

export async function createExpenseWithApi(
  token: string,
  tripId: string,
  input: ExpenseInput
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: Expense;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/${encodeURIComponent(tripId)}/expenses`, {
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
        error: data.message || "Gagal mencatat pengeluaran.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data,
      message: data.message,
    };
  } catch (err) {
    console.error("[Create Expense] Connection error:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

export async function updateExpenseWithApi(
  token: string,
  tripId: string,
  expenseId: string,
  input: Partial<ExpenseInput>
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: Expense;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(
      `${API_URL}/trips/${encodeURIComponent(tripId)}/expenses/${encodeURIComponent(expenseId)}`,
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
        error: data.message || "Gagal memperbarui pengeluaran.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data,
      message: data.message,
    };
  } catch (err) {
    console.error("[Update Expense] Connection error:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

export async function deleteExpenseWithApi(
  token: string,
  tripId: string,
  expenseId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(
      `${API_URL}/trips/${encodeURIComponent(tripId)}/expenses/${encodeURIComponent(expenseId)}`,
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
        error: data.message || "Gagal menghapus pengeluaran.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      message: data.message,
    };
  } catch (err) {
    console.error("[Delete Expense] Connection error:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}

// ── Budget Summary API ──────────────────────────────────────────────────────

export async function getTripBudgetSummaryWithApi(
  token: string,
  tripId: string
): Promise<{
  success: boolean;
  statusCode?: number;
  data?: BudgetSummary;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/trips/${encodeURIComponent(tripId)}/budget-summary`, {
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
        error: data.message || "Gagal memuat ringkasan anggaran.",
      };
    }

    return {
      success: true,
      statusCode: res.status,
      data: data.data,
    };
  } catch (err) {
    console.error("[Budget Summary] Connection error:", err);
    return {
      success: false,
      statusCode: 500,
      error: "Tidak dapat terhubung ke server backend API.",
    };
  }
}
