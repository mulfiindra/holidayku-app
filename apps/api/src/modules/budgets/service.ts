import { sql } from "../../config/database";

export interface ServiceResult<T = any> {
  success: boolean;
  status: number;
  message: string;
  data?: T;
  count?: number;
}

const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export async function listTripBudgetCategories(tripId: string, userId: string): Promise<ServiceResult> {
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
    const categories = await sql`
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
      WHERE bc.trip_id = ${tripId}
      ORDER BY mbc.sort_order ASC, bc.id ASC
    `;

    return {
      success: true,
      status: 200,
      message: "Daftar kategori anggaran berhasil dimuat.",
      data: categories,
      count: categories.length,
    };
  } catch (err: any) {
    console.error("[Get Budget Categories Error]", err);
    return { success: false, status: 500, message: "Terjadi kesalahan server saat memuat kategori anggaran." };
  }
}

export async function createTripBudgetCategory(tripId: string, userId: string, payload: Record<string, any>): Promise<ServiceResult> {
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

  let masterCatId: number | null = null;
  if (payload.master_budget_category_id !== undefined && payload.master_budget_category_id !== null) {
    const parsed = parseInt(String(payload.master_budget_category_id), 10);
    if (!isNaN(parsed) && parsed > 0) {
      masterCatId = parsed;
    }
  }

  let masterCatRecord: any = null;
  if (masterCatId !== null) {
    const [mc] = await sql`
      SELECT id, name, is_active FROM master_budget_categories WHERE id = ${masterCatId} LIMIT 1
    `;
    if (!mc) {
      return { success: false, status: 400, message: "Kategori anggaran master tidak ditemukan." };
    }
    if (!mc.is_active) {
      return { success: false, status: 400, message: "Kategori anggaran master yang dipilih sedang nonaktif." };
    }
    masterCatRecord = mc;
  } else if (payload.name || payload.category_name) {
    const nameStr = String(payload.name || payload.category_name).trim();
    const [mc] = await sql`
      SELECT id, name, is_active FROM master_budget_categories
      WHERE (
        LOWER(name) = LOWER(${nameStr})
        OR (LOWER(${nameStr}) LIKE '%tiket%' AND LOWER(name) LIKE '%tiket%')
        OR (LOWER(${nameStr}) LIKE '%hotel%' AND LOWER(name) LIKE '%akomodasi%')
        OR (LOWER(${nameStr}) LIKE '%penginapan%' AND LOWER(name) LIKE '%akomodasi%')
        OR (LOWER(${nameStr}) LIKE '%kuliner%' AND LOWER(name) LIKE '%makanan%')
        OR (LOWER(${nameStr}) LIKE '%makan%' AND LOWER(name) LIKE '%makanan%')
        OR (LOWER(${nameStr}) LIKE '%konsumsi%' AND LOWER(name) LIKE '%makanan%')
        OR (LOWER(${nameStr}) LIKE '%transport%' AND LOWER(name) LIKE '%transportasi%')
        OR (LOWER(${nameStr}) LIKE '%oleh%' AND LOWER(name) LIKE '%belanja%')
        OR (LOWER(${nameStr}) LIKE '%belanja%' AND LOWER(name) LIKE '%belanja%')
        OR (LOWER(${nameStr}) LIKE '%hiburan%' AND LOWER(name) LIKE '%hiburan%')
      ) AND is_active = true
      ORDER BY sort_order ASC
      LIMIT 1
    `;
    if (mc) {
      masterCatRecord = mc;
      masterCatId = mc.id;
    }
  }

  if (!masterCatRecord || masterCatId === null) {
    return { success: false, status: 400, message: "Kategori anggaran master wajib dipilih dan harus dalam status aktif." };
  }

  // Check duplicate master category in trip
  const existing = await sql`
    SELECT id FROM budget_categories
    WHERE trip_id = ${tripId} AND master_budget_category_id = ${masterCatId}
    LIMIT 1
  `;

  if (existing.length > 0) {
    return {
      success: false,
      status: 400,
      message: `Kategori anggaran '${masterCatRecord.name}' sudah ada pada perjalanan ini.`,
    };
  }

  const name = masterCatRecord.name;
  const allocatedRaw = payload.allocated_amount;
  const notes = payload.notes !== undefined ? (payload.notes ? String(payload.notes).trim() : null) : null;

  if (notes && notes.length > 500) {
    return { success: false, status: 400, message: "Catatan kategori maksimal 500 karakter." };
  }

  if (allocatedRaw === undefined || allocatedRaw === null || String(allocatedRaw).trim() === "") {
    return { success: false, status: 400, message: "Alokasi anggaran wajib diisi." };
  }

  const allocatedAmount = Number(allocatedRaw);
  if (isNaN(allocatedAmount) || allocatedAmount < 0) {
    return { success: false, status: 400, message: "Alokasi anggaran harus berupa angka positif atau nol." };
  }

  if (allocatedAmount > 999999999999.99) {
    return { success: false, status: 400, message: "Alokasi anggaran melebihi batas maksimal." };
  }

  try {
    const [newCategory] = await sql`
      INSERT INTO budget_categories (trip_id, master_budget_category_id, name, allocated_amount, notes)
      VALUES (${tripId}, ${masterCatId}, ${name}, ${allocatedAmount}, ${notes})
      RETURNING id, trip_id, master_budget_category_id, name, notes, allocated_amount::numeric::float8 AS allocated_amount
    `;

    return {
      success: true,
      status: 201,
      message: "Kategori anggaran berhasil ditambahkan.",
      data: {
        ...newCategory,
        category_name: newCategory.name,
        master_category_is_active: masterCatRecord.is_active,
        notes: newCategory.notes || null,
        spent_amount: 0,
        expense_count: 0,
      },
    };
  } catch (err: any) {
    console.error("[Create Budget Category Error]", err);
    return { success: false, status: 500, message: "Terjadi kesalahan server saat menyimpan kategori anggaran." };
  }
}

export async function getTripBudgetCategory(tripId: string, categoryId: string, userId: string): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(categoryId)) {
    return { success: false, status: 404, message: "Kategori anggaran tidak ditemukan." };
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

  const categories = await sql`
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
    WHERE bc.id = ${categoryId} AND bc.trip_id = ${tripId}
    LIMIT 1
  `;

  if (categories.length === 0) {
    return { success: false, status: 404, message: "Kategori anggaran tidak ditemukan." };
  }

  return {
    success: true,
    status: 200,
    message: "Detail kategori anggaran berhasil dimuat.",
    data: categories[0],
  };
}

export async function updateTripBudgetCategory(
  tripId: string,
  categoryId: string,
  userId: string,
  payload: Record<string, any>
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(categoryId)) {
    return { success: false, status: 404, message: "Kategori anggaran tidak ditemukan." };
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

  const existingCat = await sql`
    SELECT
      bc.id,
      bc.master_budget_category_id,
      bc.name,
      bc.notes,
      bc.allocated_amount,
      mbc.is_active AS master_category_is_active
    FROM budget_categories bc
    JOIN master_budget_categories mbc ON mbc.id = bc.master_budget_category_id
    WHERE bc.id = ${categoryId} AND bc.trip_id = ${tripId}
    LIMIT 1
  `;

  if (existingCat.length === 0) {
    return { success: false, status: 404, message: "Kategori anggaran tidak ditemukan." };
  }

  const current = existingCat[0];

  let masterCatId = current.master_budget_category_id;
  let masterCatName = current.name;
  let masterCatActive = current.master_category_is_active;

  if (payload.master_budget_category_id !== undefined && payload.master_budget_category_id !== null) {
    const parsed = parseInt(String(payload.master_budget_category_id), 10);
    if (isNaN(parsed) || parsed <= 0) {
      return { success: false, status: 400, message: "ID kategori budget master tidak valid." };
    }
    const [mc] = await sql`
      SELECT id, name, is_active FROM master_budget_categories WHERE id = ${parsed} LIMIT 1
    `;
    if (!mc) {
      return { success: false, status: 400, message: "Kategori budget master tidak ditemukan." };
    }
    if (parsed !== current.master_budget_category_id) {
      if (!mc.is_active) {
        return { success: false, status: 400, message: "Kategori budget master yang dipilih sedang nonaktif." };
      }
      // Duplicate check
      const dupCheck = await sql`
        SELECT id FROM budget_categories
        WHERE trip_id = ${tripId} AND master_budget_category_id = ${parsed} AND id != ${categoryId}
        LIMIT 1
      `;
      if (dupCheck.length > 0) {
        return {
          success: false,
          status: 400,
          message: `Kategori anggaran '${mc.name}' sudah ada pada perjalanan ini.`,
        };
      }
    }
    masterCatId = parsed;
    masterCatName = mc.name;
    masterCatActive = mc.is_active;
  } else if (payload.name !== undefined || payload.category_name !== undefined) {
    const rawName = String(payload.name ?? payload.category_name).trim();
    const [mc] = await sql`
      SELECT id, name, is_active FROM master_budget_categories
      WHERE LOWER(name) = LOWER(${rawName})
      LIMIT 1
    `;
    if (mc) {
      if (mc.id !== current.master_budget_category_id) {
        if (!mc.is_active) {
          return { success: false, status: 400, message: "Kategori budget master yang dipilih sedang nonaktif." };
        }
        const dupCheck = await sql`
          SELECT id FROM budget_categories
          WHERE trip_id = ${tripId} AND master_budget_category_id = ${mc.id} AND id != ${categoryId}
          LIMIT 1
        `;
        if (dupCheck.length > 0) {
          return {
            success: false,
            status: 400,
            message: `Kategori anggaran '${mc.name}' sudah ada pada perjalanan ini.`,
          };
        }
      }
      masterCatId = mc.id;
      masterCatName = mc.name;
      masterCatActive = mc.is_active;
    }
  }

  let notesVal = current.notes;
  if (payload.notes !== undefined) {
    notesVal = payload.notes ? String(payload.notes).trim() : null;
    if (notesVal && notesVal.length > 500) {
      return { success: false, status: 400, message: "Catatan kategori maksimal 500 karakter." };
    }
  }

  let allocatedVal = Number(current.allocated_amount);
  if (payload.allocated_amount !== undefined) {
    allocatedVal = Number(payload.allocated_amount);
    if (isNaN(allocatedVal) || allocatedVal < 0) {
      return { success: false, status: 400, message: "Alokasi anggaran harus berupa angka positif atau nol." };
    }
    if (allocatedVal > 999999999999.99) {
      return { success: false, status: 400, message: "Alokasi anggaran melebihi batas maksimal." };
    }
  }

  try {
    const [updated] = await sql`
      UPDATE budget_categories
      SET
        master_budget_category_id = ${masterCatId},
        name = ${masterCatName},
        allocated_amount = ${allocatedVal},
        notes = ${notesVal}
      WHERE id = ${categoryId} AND trip_id = ${tripId}
      RETURNING id, trip_id, master_budget_category_id, name, notes, allocated_amount::numeric::float8 AS allocated_amount
    `;

    return {
      success: true,
      status: 200,
      message: "Kategori anggaran berhasil diperbarui.",
      data: {
        ...updated,
        category_name: updated.name,
        master_category_is_active: masterCatActive,
        notes: updated.notes || null,
      },
    };
  } catch (err: any) {
    console.error("[Update Budget Category Error]", err);
    return { success: false, status: 500, message: "Terjadi kesalahan server saat memperbarui kategori anggaran." };
  }
}

export async function deleteTripBudgetCategory(tripId: string, categoryId: string, userId: string): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(categoryId)) {
    return { success: false, status: 404, message: "Kategori anggaran tidak ditemukan." };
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

  const existingCat = await sql`
    SELECT id
    FROM budget_categories
    WHERE id = ${categoryId} AND trip_id = ${tripId}
    LIMIT 1
  `;

  if (existingCat.length === 0) {
    return { success: false, status: 404, message: "Kategori anggaran tidak ditemukan." };
  }

  // Check if category still has associated expenses
  const [expenseCountObj] = await sql`
    SELECT COUNT(*)::int AS count
    FROM expenses
    WHERE budget_category_id = ${categoryId}
  `;

  if (expenseCountObj.count > 0) {
    return {
      success: false,
      status: 400,
      message: `Kategori tidak dapat dihapus karena masih memiliki ${expenseCountObj.count} transaksi pengeluaran. Hapus atau pindahkan transaksi tersebut terlebih dahulu.`,
    };
  }

  try {
    await sql`
      DELETE FROM budget_categories
      WHERE id = ${categoryId} AND trip_id = ${tripId}
    `;

    return {
      success: true,
      status: 200,
      message: "Kategori anggaran berhasil dihapus.",
    };
  } catch (err: any) {
    console.error("[Delete Budget Category Error]", err);
    return { success: false, status: 500, message: "Terjadi kesalahan server saat menghapus kategori anggaran." };
  }
}

export async function getTripBudgetSummary(tripId: string, userId: string): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId)) {
    return { success: false, status: 404, message: "Perjalanan tidak ditemukan." };
  }

  // Verify trip ownership
  const trips = await sql`
    SELECT id, user_id, budget_notes
    FROM trips
    WHERE id = ${tripId}
    LIMIT 1
  `;

  if (trips.length === 0 || trips[0].user_id !== userId) {
    return { success: false, status: 404, message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses." };
  }

  try {
    const [memberCountObj] = await sql`
      SELECT COUNT(*)::int AS count
      FROM trip_members
      WHERE trip_id = ${tripId} AND status = 'active'
    `;
    const memberCount = memberCountObj?.count || 1;

    // Get categories for this trip
    const categories = await sql`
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
      WHERE bc.trip_id = ${tripId}
      ORDER BY mbc.sort_order ASC, bc.id ASC
    `;

    const referenceBudgetPerMember = categories.reduce(
      (sum, c) => sum + Number(c.allocated_amount),
      0
    );

    const summaryPayload = {
      total_categories: categories.length,
      active_member_count: memberCount,
      member_count: memberCount,
      reference_budget_per_member: referenceBudgetPerMember,
      budget_notes: trips[0].budget_notes || null,
      budget_status: referenceBudgetPerMember > 0 ? "active" : "draft",
    };

    return {
      success: true,
      status: 200,
      message: "Ringkasan anggaran berhasil dimuat.",
      data: {
        ...summaryPayload,
        summary: summaryPayload,
        categories,
      },
    };
  } catch (err: any) {
    console.error("[Get Budget Summary Error]", err);
    return { success: false, status: 500, message: "Terjadi kesalahan server saat menghitung ringkasan anggaran." };
  }
}

