import { sql } from "../../config/database";

export interface ServiceResult<T = any> {
  success: boolean;
  status: number;
  message: string;
  data?: T;
  count?: number;
}

const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export async function listTripExpenses(
  tripId: string,
  userId: string,
  categoryFilter?: string | null
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId)) {
    return { success: false, status: 404, message: "Perjalanan tidak ditemukan." };
  }

  // Verify trip ownership
  const trips = await sql`
    SELECT id, user_id
    FROM trips
    WHERE id = ${tripId}
    LIMIT 1
  `;

  if (trips.length === 0 || trips[0].user_id !== userId) {
    return { success: false, status: 404, message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses." };
  }

  try {
    // Resolve admin's member ID
    const adminMembers = await sql`
      SELECT id, name
      FROM trip_members
      WHERE trip_id = ${tripId} AND user_id = ${userId}
      LIMIT 1
    `;

    if (adminMembers.length === 0) {
      return {
        success: true,
        status: 200,
        message: "Daftar pengeluaran berhasil dimuat.",
        data: [],
        count: 0,
      };
    }

    const adminMemberId = adminMembers[0].id;

    let expenses;
    if (categoryFilter && uuidRegex.test(categoryFilter)) {
      expenses = await sql`
        SELECT 
          e.id, 
          e.trip_id, 
          e.budget_category_id, 
          bc.name AS category_name,
          e.description, 
          e.amount::numeric::float8 AS amount, 
          e.expense_date,
          e.member_id,
          tm.name AS member_name
        FROM expenses e
        JOIN budget_categories bc ON bc.id = e.budget_category_id
        LEFT JOIN trip_members tm ON tm.id = e.member_id
        WHERE e.trip_id = ${tripId} AND e.member_id = ${adminMemberId} AND e.budget_category_id = ${categoryFilter}
        ORDER BY e.expense_date DESC, e.id DESC
      `;
    } else {
      expenses = await sql`
        SELECT 
          e.id, 
          e.trip_id, 
          e.budget_category_id, 
          bc.name AS category_name,
          e.description, 
          e.amount::numeric::float8 AS amount, 
          e.expense_date,
          e.member_id,
          tm.name AS member_name
        FROM expenses e
        JOIN budget_categories bc ON bc.id = e.budget_category_id
        LEFT JOIN trip_members tm ON tm.id = e.member_id
        WHERE e.trip_id = ${tripId} AND e.member_id = ${adminMemberId}
        ORDER BY e.expense_date DESC, e.id DESC
      `;
    }

    return {
      success: true,
      status: 200,
      message: "Daftar pengeluaran berhasil dimuat.",
      data: expenses,
      count: expenses.length,
    };
  } catch (err: any) {
    console.error("[Get Expenses Error]", err);
    return { success: false, status: 500, message: "Terjadi kesalahan server saat memuat daftar pengeluaran." };
  }
}

export async function createTripExpense(
  tripId: string,
  userId: string,
  payload: Record<string, any>
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId)) {
    return { success: false, status: 404, message: "Perjalanan tidak ditemukan." };
  }

  // Verify trip ownership
  const trips = await sql`
    SELECT id, user_id
    FROM trips
    WHERE id = ${tripId}
    LIMIT 1
  `;

  if (trips.length === 0 || trips[0].user_id !== userId) {
    return { success: false, status: 404, message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses." };
  }

  const rawDesc = payload.description !== undefined ? payload.description : payload.notes;
  const description = rawDesc ? String(rawDesc).trim() : "";
  const categoryId = payload.budget_category_id ? String(payload.budget_category_id).trim() : "";
  const amountRaw = payload.amount;
  const dateRaw = payload.expense_date;

  if (!description) {
    return { success: false, status: 400, message: "Deskripsi pengeluaran wajib diisi." };
  }

  if (description.length > 255) {
    return { success: false, status: 400, message: "Deskripsi maksimal 255 karakter." };
  }

  if (!categoryId || !uuidRegex.test(categoryId)) {
    return { success: false, status: 400, message: "Kategori anggaran wajib dipilih." };
  }

  // Verify category belongs to this trip
  const categoryCheck = await sql`
    SELECT id, name
    FROM budget_categories
    WHERE id = ${categoryId} AND trip_id = ${tripId}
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
    return { success: false, status: 400, message: "Nominal pengeluaran wajib diisi." };
  }

  const amount = Number(amountRaw);
  if (isNaN(amount) || amount <= 0) {
    return { success: false, status: 400, message: "Nominal pengeluaran harus berupa angka lebih dari 0." };
  }

  if (amount > 999999999999.99) {
    return { success: false, status: 400, message: "Nominal pengeluaran melebihi batas maksimal." };
  }

  if (!dateRaw) {
    return { success: false, status: 400, message: "Tanggal transaksi pengeluaran wajib diisi." };
  }

  const dateObj = new Date(dateRaw);
  if (isNaN(dateObj.getTime())) {
    return { success: false, status: 400, message: "Format tanggal tidak valid." };
  }

  const expenseDate = String(dateRaw).includes("T")
    ? dateObj.toISOString().split("T")[0]
    : String(dateRaw).split("T")[0];

  // Resolve Admin's member record for this trip
  const adminMembers = await sql`
    SELECT id, name
    FROM trip_members
    WHERE trip_id = ${tripId} AND user_id = ${userId}
    LIMIT 1
  `;

  if (adminMembers.length === 0) {
    return {
      success: false,
      status: 400,
      message: "Data peserta admin tidak ditemukan pada perjalanan ini.",
    };
  }

  const memberId = adminMembers[0].id;
  const memberName = adminMembers[0].name;

  try {
    const [newExpense] = await sql`
      INSERT INTO expenses (trip_id, budget_category_id, member_id, description, amount, expense_date)
      VALUES (${tripId}, ${categoryId}, ${memberId}, ${description}, ${amount}, ${expenseDate})
      RETURNING id, trip_id, budget_category_id, member_id, description, amount::numeric::float8 AS amount, expense_date
    `;

    return {
      success: true,
      status: 201,
      message: "Pengeluaran berhasil dicatat.",
      data: {
        ...newExpense,
        member_name: memberName,
        category_name: categoryCheck[0].name,
      },
    };
  } catch (err: any) {
    console.error("[Create Expense Error]", err);
    return { success: false, status: 500, message: "Terjadi kesalahan server saat mencatat pengeluaran." };
  }
}

export async function getTripExpense(
  tripId: string,
  expenseId: string,
  userId: string
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(expenseId)) {
    return { success: false, status: 404, message: "Pengeluaran tidak ditemukan." };
  }

  // Verify trip ownership
  const trips = await sql`
    SELECT id, user_id
    FROM trips
    WHERE id = ${tripId}
    LIMIT 1
  `;

  if (trips.length === 0 || trips[0].user_id !== userId) {
    return { success: false, status: 404, message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses." };
  }

  const adminMembers = await sql`
    SELECT id, name FROM trip_members WHERE trip_id = ${tripId} AND user_id = ${userId} LIMIT 1
  `;
  const adminMemberId = adminMembers.length > 0 ? adminMembers[0].id : null;

  if (!adminMemberId) {
    return { success: false, status: 404, message: "Pengeluaran tidak ditemukan." };
  }

  const expenses = await sql`
    SELECT 
      e.id, 
      e.trip_id, 
      e.budget_category_id, 
      bc.name AS category_name,
      e.description, 
      e.amount::numeric::float8 AS amount, 
      e.expense_date,
      e.member_id,
      tm.name AS member_name
    FROM expenses e
    JOIN budget_categories bc ON bc.id = e.budget_category_id
    LEFT JOIN trip_members tm ON tm.id = e.member_id
    WHERE e.id = ${expenseId} AND e.trip_id = ${tripId} AND e.member_id = ${adminMemberId}
    LIMIT 1
  `;

  if (expenses.length === 0) {
    return { success: false, status: 404, message: "Pengeluaran tidak ditemukan." };
  }

  return {
    success: true,
    status: 200,
    message: "Detail pengeluaran berhasil dimuat.",
    data: expenses[0],
  };
}

export async function updateTripExpense(
  tripId: string,
  expenseId: string,
  userId: string,
  sessionName: string,
  payload: Record<string, any>
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(expenseId)) {
    return { success: false, status: 404, message: "Pengeluaran tidak ditemukan." };
  }

  // Verify trip ownership
  const trips = await sql`
    SELECT id, user_id
    FROM trips
    WHERE id = ${tripId}
    LIMIT 1
  `;

  if (trips.length === 0 || trips[0].user_id !== userId) {
    return { success: false, status: 404, message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses." };
  }

  const adminMembers = await sql`
    SELECT id, name FROM trip_members WHERE trip_id = ${tripId} AND user_id = ${userId} LIMIT 1
  `;
  const adminMemberId = adminMembers.length > 0 ? adminMembers[0].id : null;
  const adminMemberName = adminMembers.length > 0 ? adminMembers[0].name : sessionName;

  const existingExp = await sql`
    SELECT id, trip_id, budget_category_id, description, amount, expense_date, member_id
    FROM expenses
    WHERE id = ${expenseId} AND trip_id = ${tripId}
    LIMIT 1
  `;

  if (existingExp.length === 0) {
    return { success: false, status: 404, message: "Pengeluaran tidak ditemukan." };
  }

  const current = existingExp[0];
  if (!adminMemberId || current.member_id !== adminMemberId) {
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
      return { success: false, status: 400, message: "Deskripsi pengeluaran tidak boleh kosong." };
    }
    if (descVal.length > 255) {
      return { success: false, status: 400, message: "Deskripsi maksimal 255 karakter." };
    }
  }

  let catIdVal = current.budget_category_id;
  if (payload.budget_category_id !== undefined) {
    const checkCatId = String(payload.budget_category_id).trim();
    if (!checkCatId || !uuidRegex.test(checkCatId)) {
      return { success: false, status: 400, message: "Kategori anggaran tidak valid." };
    }

    const catCheck = await sql`
      SELECT id FROM budget_categories
      WHERE id = ${checkCatId} AND trip_id = ${tripId}
      LIMIT 1
    `;

    if (catCheck.length === 0) {
      return { success: false, status: 400, message: "Kategori anggaran tidak termasuk dalam perjalanan ini." };
    }
    catIdVal = checkCatId;
  }

  let amountVal = Number(current.amount);
  if (payload.amount !== undefined) {
    amountVal = Number(payload.amount);
    if (isNaN(amountVal) || amountVal <= 0) {
      return { success: false, status: 400, message: "Nominal pengeluaran harus berupa angka lebih dari 0." };
    }
    if (amountVal > 999999999999.99) {
      return { success: false, status: 400, message: "Nominal pengeluaran melebihi batas maksimal." };
    }
  }

  let dateVal =
    current.expense_date instanceof Date
      ? current.expense_date.toISOString().split("T")[0]
      : String(current.expense_date).split("T")[0];

  if (payload.expense_date !== undefined) {
    const dateObj = new Date(payload.expense_date);
    if (isNaN(dateObj.getTime())) {
      return { success: false, status: 400, message: "Format tanggal tidak valid." };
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
        expense_date = ${dateVal},
        member_id = ${adminMemberId}
      WHERE id = ${expenseId} AND trip_id = ${tripId} AND member_id = ${adminMemberId}
      RETURNING id, trip_id, budget_category_id, member_id, description, amount::numeric::float8 AS amount, expense_date
    `;

    const [catInfo] = await sql`SELECT name FROM budget_categories WHERE id = ${catIdVal}`;

    return {
      success: true,
      status: 200,
      message: "Pengeluaran berhasil diperbarui.",
      data: {
        ...updated,
        member_name: adminMemberName,
        category_name: catInfo ? catInfo.name : "",
      },
    };
  } catch (err: any) {
    console.error("[Update Expense Error]", err);
    return { success: false, status: 500, message: "Terjadi kesalahan server saat memperbarui pengeluaran." };
  }
}

export async function deleteTripExpense(
  tripId: string,
  expenseId: string,
  userId: string
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(expenseId)) {
    return { success: false, status: 404, message: "Pengeluaran tidak ditemukan." };
  }

  // Verify trip ownership
  const trips = await sql`
    SELECT id, user_id
    FROM trips
    WHERE id = ${tripId}
    LIMIT 1
  `;

  if (trips.length === 0 || trips[0].user_id !== userId) {
    return { success: false, status: 404, message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses." };
  }

  const adminMembers = await sql`
    SELECT id FROM trip_members WHERE trip_id = ${tripId} AND user_id = ${userId} LIMIT 1
  `;
  const adminMemberId = adminMembers.length > 0 ? adminMembers[0].id : null;

  const existingExp = await sql`
    SELECT id, member_id
    FROM expenses
    WHERE id = ${expenseId} AND trip_id = ${tripId}
    LIMIT 1
  `;

  if (existingExp.length === 0) {
    return { success: false, status: 404, message: "Pengeluaran tidak ditemukan." };
  }

  if (!adminMemberId || existingExp[0].member_id !== adminMemberId) {
    return {
      success: false,
      status: 403,
      message: "Anda tidak memiliki akses untuk menghapus pengeluaran ini.",
    };
  }

  try {
    await sql`
      DELETE FROM expenses
      WHERE id = ${expenseId} AND trip_id = ${tripId} AND member_id = ${adminMemberId}
    `;

    return {
      success: true,
      status: 200,
      message: "Pengeluaran berhasil dihapus.",
    };
  } catch (err: any) {
    console.error("[Delete Expense Error]", err);
    return { success: false, status: 500, message: "Terjadi kesalahan server saat menghapus pengeluaran." };
  }
}

