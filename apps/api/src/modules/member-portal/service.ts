import { sql } from "../../config/database";
import { isSecureRequest } from "../../config/env";
import {
  createMemberSession,
  destroyMemberSession,
  extractMemberToken,
} from "../../shared/auth";

export interface ServiceResult<T = any> {
  success: boolean;
  status: number;
  message: string;
  data?: T;
  [key: string]: any;
}

const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export async function authenticateMember(
  rawCodeInput: string,
  headers?: Record<string, string | undefined>
): Promise<ServiceResult> {
  const rawCode = rawCodeInput ? String(rawCodeInput).trim().toUpperCase() : "";

  if (!rawCode) {
    return {
      success: false,
      status: 400,
      message: "Kode akses wajib diisi.",
    };
  }

  const members = await sql`
    SELECT 
      tm.id, tm.trip_id, tm.name, tm.member_code, tm.role, tm.status,
      t.id AS trip_internal_id, t.trip_code, t.trip_name, t.destination,
      t.trip_type, t.start_date, t.end_date, t.description
    FROM trip_members tm
    JOIN trips t ON t.id = tm.trip_id
    WHERE UPPER(TRIM(tm.member_code)) = ${rawCode}
    LIMIT 1
  `;

  if (members.length === 0 || members[0].status !== "active") {
    return {
      success: false,
      status: 401,
      message: "Kode akses tidak valid atau tidak aktif.",
    };
  }

  const memberRow = members[0];
  const { token } = createMemberSession({
    id: memberRow.id,
    tripId: memberRow.trip_id,
    name: memberRow.name || "Member",
    memberCode: memberRow.member_code,
    role: memberRow.role || "member",
  });

  const secureCookie = isSecureRequest(headers);
  const cookieHeader = [
    `holidayku_member_session=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${7 * 24 * 60 * 60}`,
    ...(secureCookie ? ["Secure"] : []),
  ].join("; ");

  return {
    success: true,
    status: 200,
    message: "Akses member berhasil diverifikasi.",
    token,
    cookieHeader,
    member: {
      id: memberRow.id,
      name: memberRow.name,
      role: memberRow.role,
      member_code: memberRow.member_code,
    },
    trip: {
      id: memberRow.trip_internal_id,
      trip_code: memberRow.trip_code,
      trip_name: memberRow.trip_name,
      destination: memberRow.destination,
      trip_type: memberRow.trip_type,
      start_date: memberRow.start_date,
      end_date: memberRow.end_date,
      description: memberRow.description,
    },
  };
}

export async function getMemberTripDetails(session: {
  memberId: string;
  tripId: string;
  name?: string;
  role?: string;
  memberCode?: string;
}): Promise<ServiceResult> {
  const [trip] = await sql`
    SELECT id, trip_code, trip_name, destination, trip_type, start_date, end_date, description, budget_notes
    FROM trips
    WHERE id = ${session.tripId}
    LIMIT 1
  `;

  if (!trip) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan.",
    };
  }

  const itineraries = await sql`
    SELECT id, trip_id, date, time, activity, location, description
    FROM itineraries
    WHERE trip_id = ${session.tripId}
    ORDER BY date ASC, time ASC NULLS LAST, id ASC
  `;

  const transportations = await sql`
    SELECT
      t.id,
      t.trip_id,
      t.master_transportation_type_id,
      mtt.name AS type,
      mtt.name AS master_type_name,
      mtt.icon AS master_type_icon,
      mtt.is_active AS master_type_is_active,
      t.provider,
      t.departure,
      t.destination,
      t.departure_time,
      t.arrival_time,
      t.description
    FROM transportations t
    JOIN master_transportation_types mtt ON mtt.id = t.master_transportation_type_id
    WHERE t.trip_id = ${session.tripId}
    ORDER BY t.departure_time ASC NULLS LAST, t.id ASC
  `;

  const budgetCategories = await sql`
    SELECT
      bc.id,
      bc.trip_id,
      bc.master_budget_category_id,
      mbc.name,
      mbc.name AS category_name,
      mbc.is_active AS master_category_is_active,
      bc.notes,
      bc.allocated_amount::numeric::float8 AS allocated_amount
    FROM budget_categories bc
    JOIN master_budget_categories mbc ON mbc.id = bc.master_budget_category_id
    WHERE bc.trip_id = ${session.tripId}
    ORDER BY mbc.sort_order ASC, bc.id ASC
  `;

  const totalPersonalAllocated = budgetCategories.reduce((sum, c) => sum + Number(c.allocated_amount), 0);

  const personalBudgetSummary = {
    total_allocated: totalPersonalAllocated,
    reference_budget_per_member: totalPersonalAllocated,
    category_count: budgetCategories.length,
    budget_notes: trip.budget_notes || null,
    budget_status: totalPersonalAllocated > 0 ? "active" : "draft",
  };

  const tripDetails = {
    member: {
      id: session.memberId,
      name: session.name,
      role: session.role,
      member_code: session.memberCode,
    },
    trip,
    itineraries,
    transportations,
    budget_categories: budgetCategories,
    personal_budget_summary: personalBudgetSummary,
  };

  return {
    success: true,
    status: 200,
    message: "Detail perjalanan member berhasil dimuat.",
    ...tripDetails,
    data: tripDetails,
  };
}

export async function getMemberBudgetSummary(session: {
  memberId: string;
  tripId: string;
}): Promise<ServiceResult> {
  try {
    const [tripRow] = await sql`
      SELECT budget_notes FROM trips WHERE id = ${session.tripId} LIMIT 1
    `;

    const budgetCategories = await sql`
      SELECT
        bc.id,
        bc.trip_id,
        bc.master_budget_category_id,
        mbc.name,
        mbc.name AS category_name,
        mbc.is_active AS master_category_is_active,
        bc.notes,
        bc.allocated_amount::numeric::float8 AS allocated_amount
      FROM budget_categories bc
      JOIN master_budget_categories mbc ON mbc.id = bc.master_budget_category_id
      WHERE bc.trip_id = ${session.tripId}
      ORDER BY mbc.sort_order ASC, bc.id ASC
    `;

    const totalPersonalAllocated = budgetCategories.reduce((sum, c) => sum + Number(c.allocated_amount), 0);

    const personalSummaryObj = {
      total_allocated: totalPersonalAllocated,
      reference_budget_per_member: totalPersonalAllocated,
      category_count: budgetCategories.length,
      budget_notes: tripRow?.budget_notes || null,
      budget_status: totalPersonalAllocated > 0 ? "active" : "draft",
    };

    return {
      success: true,
      status: 200,
      message: "Ringkasan anggaran member berhasil dimuat.",
      data: {
        ...personalSummaryObj,
        personal_summary: personalSummaryObj,
        categories: budgetCategories,
      },
    };
  } catch (err: any) {
    console.error("[Get Member Budget Summary Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat memuat ringkasan anggaran member.",
    };
  }
}

export async function getMemberChecklists(session: {
  memberId: string;
  tripId: string;
}): Promise<ServiceResult> {
  try {
    // 1. Shared trip checklists with individual completion for this member
    const adminChecklists = await sql`
      SELECT 
        c.id, 
        c.trip_id, 
        c.item, 
        c.member_id,
        'trip' AS source,
        COALESCE(cc.is_completed, false) AS is_completed
      FROM checklists c
      LEFT JOIN checklist_completions cc 
        ON cc.checklist_id = c.id AND cc.member_id = ${session.memberId}
      WHERE c.trip_id = ${session.tripId} AND c.member_id IS NULL
      ORDER BY c.item ASC, c.id ASC
    `;

    // 2. Personal checklists owned by this member (max 5)
    const personalChecklists = await sql`
      SELECT 
        c.id, 
        c.trip_id, 
        c.item, 
        c.member_id,
        'personal' AS source,
        c.is_completed
      FROM checklists c
      WHERE c.trip_id = ${session.tripId} AND c.member_id = ${session.memberId}
      ORDER BY c.id ASC
    `;

    const combinedItems = [...adminChecklists, ...personalChecklists];
    const totalItems = combinedItems.length;
    const completedItems = combinedItems.filter((i) => i.is_completed).length;
    const pendingItems = totalItems - completedItems;
    const progressPercentage =
      totalItems > 0 ? Number(((completedItems / totalItems) * 100).toFixed(1)) : 0;
    const personalCount = personalChecklists.length;
    const maxPersonal = 5;
    const canAddPersonal = personalCount < 5;

    return {
      success: true,
      status: 200,
      message: "Daftar checklist perjalanan berhasil dimuat.",
      items: combinedItems,
      summary: {
        total_items: totalItems,
        completed_items: completedItems,
        pending_items: pendingItems,
        progress_percentage: progressPercentage,
        personal_count: personalCount,
        max_personal: maxPersonal,
        can_add_personal: canAddPersonal,
        total_personal: personalCount,
        completed_personal: personalChecklists.filter((i) => i.is_completed).length,
        can_add: canAddPersonal,
      },
      admin_checklists: adminChecklists,
      personal_checklists: personalChecklists,
    };
  } catch (err: any) {
    console.error("[Get Member Checklists Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat memuat checklist perjalanan.",
    };
  }
}

export async function addMemberChecklist(
  session: { memberId: string; tripId: string },
  payload: Record<string, any>
): Promise<ServiceResult> {
  const itemName = payload.item !== undefined ? String(payload.item).trim() : "";
  const isCompleted = Boolean(payload.is_completed ?? false);

  if (!itemName) {
    return {
      success: false,
      status: 400,
      message: "Nama item checklist wajib diisi.",
    };
  }

  if (itemName.length > 255) {
    return {
      success: false,
      status: 400,
      message: "Nama item checklist maksimal 255 karakter.",
    };
  }

  try {
    const newItem = await sql.begin(async (tx) => {
      // Lock member row in trip_members to protect from concurrent limit bypass
      const [memberRow] = await tx`
        SELECT id, trip_id
        FROM trip_members
        WHERE id = ${session.memberId} AND trip_id = ${session.tripId}
        FOR UPDATE
      `;

      if (!memberRow) {
        throw new Error("MEMBER_NOT_FOUND");
      }

      // Count only personal items for this member
      const [countRow] = await tx`
        SELECT COUNT(*)::int AS count
        FROM checklists
        WHERE trip_id = ${session.tripId} AND member_id = ${session.memberId}
      `;

      if (countRow.count >= 5) {
        throw new Error("LIMIT_EXCEEDED");
      }

      const [created] = await tx`
        INSERT INTO checklists (trip_id, member_id, item, is_completed)
        VALUES (${session.tripId}, ${session.memberId}, ${itemName}, ${isCompleted})
        RETURNING id, trip_id, member_id, item, is_completed
      `;
      return created;
    });

    return {
      success: true,
      status: 201,
      message: "Item checklist pribadi berhasil ditambahkan.",
      data: {
        ...newItem,
        source: "personal",
      },
    };
  } catch (err: any) {
    if (err?.message === "LIMIT_EXCEEDED") {
      return {
        success: false,
        status: 400,
        message: "Batas maksimal 5 checklist pribadi telah tercapai.",
      };
    }
    if (err?.message === "MEMBER_NOT_FOUND") {
      return {
        success: false,
        status: 404,
        message: "Peserta tidak ditemukan pada perjalanan ini.",
      };
    }
    console.error("[Create Member Checklist Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat menambahkan checklist pribadi.",
    };
  }
}

export async function updateMemberChecklist(
  session: { memberId: string; tripId: string },
  checklistId: string,
  payload: Record<string, any>
): Promise<ServiceResult> {
  if (!uuidRegex.test(checklistId)) {
    return {
      success: false,
      status: 404,
      message: "Item checklist tidak ditemukan.",
    };
  }

  const items = await sql`
    SELECT id, trip_id, member_id, item, is_completed
    FROM checklists
    WHERE id = ${checklistId} AND trip_id = ${session.tripId}
    LIMIT 1
  `;

  if (items.length === 0) {
    return {
      success: false,
      status: 404,
      message: "Item checklist tidak ditemukan.",
    };
  }

  const current = items[0];

  // CASE 1: Trip Requirement (member_id IS NULL)
  if (current.member_id === null) {
    if (payload.item !== undefined && String(payload.item).trim() !== current.item) {
      return {
        success: false,
        status: 403,
        message: "Nama checklist kebutuhan trip hanya dapat diubah oleh Admin.",
      };
    }

    const newIsCompleted =
      payload.is_completed !== undefined ? Boolean(payload.is_completed) : true;

    try {
      const [completion] = await sql`
        INSERT INTO checklist_completions (checklist_id, member_id, is_completed, updated_at)
        VALUES (${checklistId}, ${session.memberId}, ${newIsCompleted}, NOW())
        ON CONFLICT (checklist_id, member_id)
        DO UPDATE SET
          is_completed = EXCLUDED.is_completed,
          updated_at = NOW()
        RETURNING id, checklist_id, member_id, is_completed
      `;

      return {
        success: true,
        status: 200,
        message: "Status checklist berhasil diperbarui.",
        data: {
          id: current.id,
          trip_id: current.trip_id,
          member_id: null,
          item: current.item,
          is_completed: completion.is_completed,
          source: "trip",
        },
      };
    } catch (err: any) {
      console.error("[Update Trip Checklist Completion Error]", err);
      return {
        success: false,
        status: 500,
        message: "Terjadi kesalahan server saat memperbarui status checklist.",
      };
    }
  }

  // CASE 2: Personal Checklist (member_id !== null)
  if (current.member_id !== session.memberId) {
    return {
      success: false,
      status: 403,
      message: "Anda tidak memiliki akses untuk mengubah checklist ini.",
    };
  }

  let newItem = current.item;
  if (payload.item !== undefined) {
    const itemStr = String(payload.item).trim();
    if (!itemStr) {
      return {
        success: false,
        status: 400,
        message: "Nama item checklist tidak boleh kosong.",
      };
    }
    if (itemStr.length > 255) {
      return {
        success: false,
        status: 400,
        message: "Nama item checklist maksimal 255 karakter.",
      };
    }
    newItem = itemStr;
  }

  const newIsCompleted =
    payload.is_completed !== undefined ? Boolean(payload.is_completed) : current.is_completed;

  try {
    const [updated] = await sql`
      UPDATE checklists
      SET item = ${newItem}, is_completed = ${newIsCompleted}
      WHERE id = ${checklistId} AND trip_id = ${session.tripId} AND member_id = ${session.memberId}
      RETURNING id, trip_id, member_id, item, is_completed
    `;

    return {
      success: true,
      status: 200,
      message: "Item checklist berhasil diperbarui.",
      data: {
        ...updated,
        source: "personal",
      },
    };
  } catch (err: any) {
    console.error("[Update Member Checklist Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat memperbarui checklist pribadi.",
    };
  }
}

export async function deleteMemberChecklist(
  session: { memberId: string; tripId: string },
  checklistId: string
): Promise<ServiceResult> {
  if (!uuidRegex.test(checklistId)) {
    return {
      success: false,
      status: 404,
      message: "Item checklist tidak ditemukan.",
    };
  }

  const items = await sql`
    SELECT id, trip_id, member_id
    FROM checklists
    WHERE id = ${checklistId} AND trip_id = ${session.tripId}
    LIMIT 1
  `;

  if (items.length === 0) {
    return {
      success: false,
      status: 404,
      message: "Item checklist tidak ditemukan.",
    };
  }

  const current = items[0];

  if (current.member_id === null) {
    return {
      success: false,
      status: 403,
      message: "Checklist kebutuhan trip tidak dapat dihapus oleh peserta.",
    };
  }

  if (current.member_id !== session.memberId) {
    return {
      success: false,
      status: 403,
      message: "Anda tidak memiliki akses untuk menghapus checklist ini.",
    };
  }

  try {
    await sql`
      DELETE FROM checklists
      WHERE id = ${checklistId} AND trip_id = ${session.tripId} AND member_id = ${session.memberId}
    `;

    return {
      success: true,
      status: 200,
      message: "Item checklist berhasil dihapus.",
    };
  } catch (err: any) {
    console.error("[Delete Member Checklist Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat menghapus checklist pribadi.",
    };
  }
}

export async function getMemberExpenses(session: {
  memberId: string;
  tripId: string;
}): Promise<ServiceResult> {
  try {
    const expenses = await sql`
      SELECT 
        e.id, 
        e.trip_id, 
        e.budget_category_id, 
        bc.name AS category_name,
        e.description, 
        e.amount::numeric::float8 AS amount, 
        e.expense_date,
        e.member_id
      FROM expenses e
      JOIN budget_categories bc ON bc.id = e.budget_category_id
      WHERE e.trip_id = ${session.tripId} AND e.member_id = ${session.memberId}
      ORDER BY e.expense_date DESC, e.id DESC
    `;

    const totalSpent = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);

    return {
      success: true,
      status: 200,
      message: "Daftar pengeluaran pribadi berhasil dimuat.",
      count: expenses.length,
      summary: {
        total_spent: totalSpent,
        count: expenses.length,
      },
      data: expenses,
    };
  } catch (err: any) {
    console.error("[Get Member Expenses Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat memuat pengeluaran pribadi.",
    };
  }
}

export async function createMemberExpense(
  session: { memberId: string; tripId: string },
  payload: Record<string, any>
): Promise<ServiceResult> {
  const rawDesc = payload.description !== undefined ? payload.description : payload.notes;
  const description = rawDesc ? String(rawDesc).trim() : "";
  const categoryId = payload.budget_category_id ? String(payload.budget_category_id).trim() : "";
  const amountRaw = payload.amount;
  const dateRaw = payload.expense_date;

  if (!description) {
    return {
      success: false,
      status: 400,
      message: "Deskripsi pengeluaran wajib diisi.",
    };
  }

  if (description.length > 255) {
    return {
      success: false,
      status: 400,
      message: "Deskripsi maksimal 255 karakter.",
    };
  }

  if (!categoryId || !uuidRegex.test(categoryId)) {
    return {
      success: false,
      status: 400,
      message: "Kategori anggaran wajib dipilih.",
    };
  }

  // Verify category belongs to this trip
  const categoryCheck = await sql`
    SELECT id, name
    FROM budget_categories
    WHERE id = ${categoryId} AND trip_id = ${session.tripId}
    LIMIT 1
  `;

  if (categoryCheck.length === 0) {
    return {
      success: false,
      status: 400,
      message: "Kategori anggaran tidak valid atau tidak termasuk dalam perjalanan ini.",
    };
  }

  if (amountRaw === undefined || amountRaw === null || String(amountRaw).trim() === "") {
    return {
      success: false,
      status: 400,
      message: "Nominal pengeluaran wajib diisi.",
    };
  }

  const amount = Number(amountRaw);
  if (isNaN(amount) || amount <= 0) {
    return {
      success: false,
      status: 400,
      message: "Nominal pengeluaran harus berupa angka lebih dari 0.",
    };
  }

  if (amount > 999999999999.99) {
    return {
      success: false,
      status: 400,
      message: "Nominal pengeluaran melebihi batas maksimal.",
    };
  }

  if (!dateRaw) {
    return {
      success: false,
      status: 400,
      message: "Tanggal transaksi pengeluaran wajib diisi.",
    };
  }

  const dateObj = new Date(dateRaw);
  if (isNaN(dateObj.getTime())) {
    return {
      success: false,
      status: 400,
      message: "Format tanggal tidak valid.",
    };
  }

  const expenseDate = String(dateRaw).includes("T")
    ? dateObj.toISOString().split("T")[0]
    : String(dateRaw).split("T")[0];

  try {
    const [newExpense] = await sql`
      INSERT INTO expenses (trip_id, member_id, budget_category_id, description, amount, expense_date)
      VALUES (${session.tripId}, ${session.memberId}, ${categoryId}, ${description}, ${amount}, ${expenseDate})
      RETURNING id, trip_id, member_id, budget_category_id, description, amount::numeric::float8 AS amount, expense_date
    `;

    return {
      success: true,
      status: 201,
      message: "Pengeluaran pribadi berhasil dicatat.",
      data: {
        ...newExpense,
        category_name: categoryCheck[0].name,
      },
    };
  } catch (err: any) {
    console.error("[Create Member Expense Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat mencatat pengeluaran pribadi.",
    };
  }
}

export async function updateMemberExpense(
  session: { memberId: string; tripId: string },
  expenseId: string,
  payload: Record<string, any>
): Promise<ServiceResult> {
  if (!uuidRegex.test(expenseId)) {
    return {
      success: false,
      status: 404,
      message: "Pengeluaran tidak ditemukan.",
    };
  }

  const existingExp = await sql`
    SELECT id, trip_id, member_id, budget_category_id, description, amount, expense_date
    FROM expenses
    WHERE id = ${expenseId} AND trip_id = ${session.tripId}
    LIMIT 1
  `;

  if (existingExp.length === 0) {
    return {
      success: false,
      status: 404,
      message: "Pengeluaran tidak ditemukan.",
    };
  }

  const current = existingExp[0];
  if (current.member_id !== session.memberId) {
    return {
      success: false,
      status: 403,
      message: "Anda tidak memiliki akses untuk mengubah pengeluaran ini.",
    };
  }

  let descVal = current.description;
  const rawDesc = payload.description !== undefined ? payload.description : payload.notes;
  if (rawDesc !== undefined) {
    descVal = String(rawDesc).trim();
    if (!descVal) {
      return {
        success: false,
        status: 400,
        message: "Deskripsi pengeluaran tidak boleh kosong.",
      };
    }
    if (descVal.length > 255) {
      return {
        success: false,
        status: 400,
        message: "Deskripsi maksimal 255 karakter.",
      };
    }
  }

  let catIdVal = current.budget_category_id;
  if (payload.budget_category_id !== undefined) {
    const checkCatId = String(payload.budget_category_id).trim();
    if (!checkCatId || !uuidRegex.test(checkCatId)) {
      return {
        success: false,
        status: 400,
        message: "Kategori anggaran tidak valid.",
      };
    }

    const catCheck = await sql`
      SELECT id FROM budget_categories
      WHERE id = ${checkCatId} AND trip_id = ${session.tripId}
      LIMIT 1
    `;

    if (catCheck.length === 0) {
      return {
        success: false,
        status: 400,
        message: "Kategori anggaran tidak termasuk dalam perjalanan ini.",
      };
    }
    catIdVal = checkCatId;
  }

  let amountVal = Number(current.amount);
  if (payload.amount !== undefined) {
    amountVal = Number(payload.amount);
    if (isNaN(amountVal) || amountVal <= 0) {
      return {
        success: false,
        status: 400,
        message: "Nominal pengeluaran harus berupa angka lebih dari 0.",
      };
    }
    if (amountVal > 999999999999.99) {
      return {
        success: false,
        status: 400,
        message: "Nominal pengeluaran melebihi batas maksimal.",
      };
    }
  }

  let dateVal =
    current.expense_date instanceof Date
      ? current.expense_date.toISOString().split("T")[0]
      : String(current.expense_date).split("T")[0];

  if (payload.expense_date !== undefined) {
    const dateObj = new Date(payload.expense_date);
    if (isNaN(dateObj.getTime())) {
      return {
        success: false,
        status: 400,
        message: "Format tanggal tidak valid.",
      };
    }
    dateVal = String(payload.expense_date).includes("T")
      ? dateObj.toISOString().split("T")[0]
      : String(payload.expense_date).split("T")[0];
  }

  try {
    const [updated] = await sql`
      UPDATE expenses
      SET
        description = ${descVal},
        budget_category_id = ${catIdVal},
        amount = ${amountVal},
        expense_date = ${dateVal}
      WHERE id = ${expenseId} AND trip_id = ${session.tripId} AND member_id = ${session.memberId}
      RETURNING id, trip_id, member_id, budget_category_id, description, amount::numeric::float8 AS amount, expense_date
    `;

    const [catInfo] = await sql`SELECT name FROM budget_categories WHERE id = ${catIdVal}`;

    return {
      success: true,
      status: 200,
      message: "Pengeluaran pribadi berhasil diperbarui.",
      data: {
        ...updated,
        category_name: catInfo ? catInfo.name : "",
      },
    };
  } catch (err: any) {
    console.error("[Update Member Expense Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat memperbarui pengeluaran.",
    };
  }
}

export async function deleteMemberExpense(
  session: { memberId: string; tripId: string },
  expenseId: string
): Promise<ServiceResult> {
  if (!uuidRegex.test(expenseId)) {
    return {
      success: false,
      status: 404,
      message: "Pengeluaran tidak ditemukan.",
    };
  }

  const existingExp = await sql`
    SELECT id, member_id
    FROM expenses
    WHERE id = ${expenseId} AND trip_id = ${session.tripId}
    LIMIT 1
  `;

  if (existingExp.length === 0) {
    return {
      success: false,
      status: 404,
      message: "Pengeluaran tidak ditemukan.",
    };
  }

  if (existingExp[0].member_id !== session.memberId) {
    return {
      success: false,
      status: 403,
      message: "Anda tidak memiliki akses untuk menghapus pengeluaran ini.",
    };
  }

  try {
    await sql`
      DELETE FROM expenses
      WHERE id = ${expenseId} AND trip_id = ${session.tripId} AND member_id = ${session.memberId}
    `;

    return {
      success: true,
      status: 200,
      message: "Pengeluaran pribadi berhasil dihapus.",
    };
  } catch (err: any) {
    console.error("[Delete Member Expense Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat menghapus pengeluaran.",
    };
  }
}

export function logoutMember(headers: Record<string, string | undefined>): {
  success: boolean;
  status: number;
  message: string;
  cookieHeader: string;
} {
  const token = extractMemberToken(headers);
  destroyMemberSession(token);

  const secureCookie = isSecureRequest(headers);
  const cookieHeader = [
    "holidayku_member_session=",
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
    "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
    ...(secureCookie ? ["Secure"] : []),
  ].join("; ");

  return {
    success: true,
    status: 200,
    message: "Logout member berhasil.",
    cookieHeader,
  };
}

