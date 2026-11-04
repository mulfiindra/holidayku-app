import { sql } from "../../config/database";

export interface ServiceResult<T = any> {
  success: boolean;
  status: number;
  message: string;
  data?: T;
  count?: number;
}

const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export async function listTripChecklists(tripId: string, userId: string): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId)) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan.",
    };
  }

  // Verify trip ownership
  const trips = await sql`
    SELECT id, user_id
    FROM trips
    WHERE id = ${tripId}
    LIMIT 1
  `;

  if (trips.length === 0 || trips[0].user_id !== userId) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  try {
    const items = await sql`
      SELECT id, trip_id, item, member_id
      FROM checklists
      WHERE trip_id = ${tripId} AND member_id IS NULL
      ORDER BY item ASC, id ASC
    `;

    return {
      success: true,
      status: 200,
      message: "Daftar checklist berhasil dimuat.",
      count: items.length,
      data: items,
    };
  } catch (err: any) {
    console.error("[Get Checklists Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat memuat daftar checklist.",
    };
  }
}

export async function createTripChecklist(
  tripId: string,
  userId: string,
  payload: Record<string, any>
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId)) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan.",
    };
  }

  // Verify trip ownership
  const trips = await sql`
    SELECT id, user_id
    FROM trips
    WHERE id = ${tripId}
    LIMIT 1
  `;

  if (trips.length === 0 || trips[0].user_id !== userId) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  const itemName = payload.item !== undefined ? String(payload.item).trim() : "";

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
    const [newChecklist] = await sql`
      INSERT INTO checklists (trip_id, item, is_completed, member_id)
      VALUES (${tripId}, ${itemName}, false, NULL)
      RETURNING id, trip_id, item, member_id
    `;

    return {
      success: true,
      status: 201,
      message: "Item checklist berhasil ditambahkan.",
      data: newChecklist,
    };
  } catch (err: any) {
    console.error("[Create Checklist Item Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat menambahkan item checklist.",
    };
  }
}

export async function getTripChecklist(
  tripId: string,
  checklistId: string,
  userId: string
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(checklistId)) {
    return {
      success: false,
      status: 404,
      message: "Item checklist tidak ditemukan.",
    };
  }

  // Verify trip ownership
  const trips = await sql`
    SELECT id, user_id
    FROM trips
    WHERE id = ${tripId}
    LIMIT 1
  `;

  if (trips.length === 0 || trips[0].user_id !== userId) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  const items = await sql`
    SELECT id, trip_id, item, member_id
    FROM checklists
    WHERE id = ${checklistId} AND trip_id = ${tripId} AND member_id IS NULL
    LIMIT 1
  `;

  if (items.length === 0) {
    return {
      success: false,
      status: 404,
      message: "Item checklist tidak ditemukan.",
    };
  }

  return {
    success: true,
    status: 200,
    message: "Detail item checklist berhasil dimuat.",
    data: items[0],
  };
}

export async function updateTripChecklist(
  tripId: string,
  checklistId: string,
  userId: string,
  payload: Record<string, any>
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(checklistId)) {
    return {
      success: false,
      status: 404,
      message: "Item checklist tidak ditemukan.",
    };
  }

  // Verify trip ownership
  const trips = await sql`
    SELECT id, user_id
    FROM trips
    WHERE id = ${tripId}
    LIMIT 1
  `;

  if (trips.length === 0 || trips[0].user_id !== userId) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  const existingItems = await sql`
    SELECT id, item, member_id
    FROM checklists
    WHERE id = ${checklistId} AND trip_id = ${tripId} AND member_id IS NULL
    LIMIT 1
  `;

  if (existingItems.length === 0) {
    return {
      success: false,
      status: 404,
      message: "Item checklist tidak ditemukan.",
    };
  }

  const current = existingItems[0];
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

  try {
    const [updated] = await sql`
      UPDATE checklists
      SET item = ${newItem}
      WHERE id = ${checklistId} AND trip_id = ${tripId} AND member_id IS NULL
      RETURNING id, trip_id, item, member_id
    `;

    return {
      success: true,
      status: 200,
      message: "Item checklist berhasil diperbarui.",
      data: updated,
    };
  } catch (err: any) {
    console.error("[Update Checklist Item Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat memperbarui item checklist.",
    };
  }
}

export async function deleteTripChecklist(
  tripId: string,
  checklistId: string,
  userId: string
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(checklistId)) {
    return {
      success: false,
      status: 404,
      message: "Item checklist tidak ditemukan.",
    };
  }

  // Verify trip ownership
  const trips = await sql`
    SELECT id, user_id
    FROM trips
    WHERE id = ${tripId}
    LIMIT 1
  `;

  if (trips.length === 0 || trips[0].user_id !== userId) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  const existingItems = await sql`
    SELECT id
    FROM checklists
    WHERE id = ${checklistId} AND trip_id = ${tripId} AND member_id IS NULL
    LIMIT 1
  `;

  if (existingItems.length === 0) {
    return {
      success: false,
      status: 404,
      message: "Item checklist tidak ditemukan.",
    };
  }

  try {
    await sql`
      DELETE FROM checklists
      WHERE id = ${checklistId} AND trip_id = ${tripId} AND member_id IS NULL
    `;

    return {
      success: true,
      status: 200,
      message: "Item checklist berhasil dihapus.",
    };
  } catch (err: any) {
    console.error("[Delete Checklist Item Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat menghapus item checklist.",
    };
  }
}

