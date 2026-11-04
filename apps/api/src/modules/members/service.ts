import { sql } from "../../config/database";
import { generateUniqueMemberCode } from "../../shared/auth";

export interface ServiceResult<T = any> {
  success: boolean;
  status: number;
  message: string;
  data?: T;
  count?: number;
}

const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export async function listTripMembers(tripId: string, userId: string): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId)) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan.",
    };
  }

  // Verify trip ownership
  const trips = await sql`
    SELECT id, user_id FROM trips WHERE id = ${tripId} LIMIT 1
  `;

  if (trips.length === 0 || trips[0].user_id !== userId) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  const members = await sql`
    SELECT id, trip_id, user_id, name, member_code, role, status, joined_at, created_at
    FROM trip_members
    WHERE trip_id = ${tripId}
    ORDER BY role ASC, created_at ASC
  `;

  return {
    success: true,
    status: 200,
    message: "Daftar anggota perjalanan berhasil dimuat.",
    count: members.length,
    data: members,
  };
}

export async function addTripMember(
  tripId: string,
  userId: string,
  userName: string,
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
    SELECT id, user_id FROM trips WHERE id = ${tripId} LIMIT 1
  `;

  if (trips.length === 0 || trips[0].user_id !== userId) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  const name = payload.name ? String(payload.name).trim() : "";

  if (!name) {
    return {
      success: false,
      status: 400,
      message: "Nama anggota wajib diisi.",
    };
  }

  if (name.length < 2 || name.length > 100) {
    return {
      success: false,
      status: 400,
      message: "Nama anggota harus memiliki panjang 2 hingga 100 karakter.",
    };
  }

  if (name.toLowerCase() === (userName || "").trim().toLowerCase()) {
    return {
      success: false,
      status: 400,
      message: "Pembuat perjalanan (admin) sudah terdaftar sebagai peserta trip ini.",
    };
  }

  try {
    const memberCode = await generateUniqueMemberCode(sql);
    const [newMember] = await sql`
      INSERT INTO trip_members (trip_id, name, member_code, role, status, joined_at, created_at, updated_at)
      VALUES (${tripId}, ${name}, ${memberCode}, 'member', 'active', NOW(), NOW(), NOW())
      RETURNING id, trip_id, name, member_code, role, status, created_at
    `;

    return {
      success: true,
      status: 201,
      message: "Anggota perjalanan berhasil ditambahkan.",
      data: newMember,
    };
  } catch (err: any) {
    console.error("[Add Member Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat menambahkan anggota perjalanan.",
    };
  }
}

export async function updateTripMember(
  tripId: string,
  memberId: string,
  userId: string,
  payload: Record<string, any>
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(memberId)) {
    return {
      success: false,
      status: 404,
      message: "Data anggota tidak ditemukan.",
    };
  }

  // Verify trip ownership
  const trips = await sql`
    SELECT id, user_id FROM trips WHERE id = ${tripId} LIMIT 1
  `;

  if (trips.length === 0 || trips[0].user_id !== userId) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  const existingMember = await sql`
    SELECT id, trip_id, user_id, name, member_code, role, status
    FROM trip_members
    WHERE id = ${memberId} AND trip_id = ${tripId}
    LIMIT 1
  `;

  if (existingMember.length === 0) {
    return {
      success: false,
      status: 404,
      message: "Anggota tidak ditemukan pada perjalanan ini.",
    };
  }

  const current = existingMember[0];

  let newName = current.name;
  if (payload.name !== undefined) {
    const trimmed = String(payload.name).trim();
    if (!trimmed || trimmed.length < 2 || trimmed.length > 100) {
      return {
        success: false,
        status: 400,
        message: "Nama anggota harus memiliki panjang 2 hingga 100 karakter.",
      };
    }
    newName = trimmed;
  }

  let newStatus = current.status;
  if (payload.status !== undefined) {
    const s = String(payload.status).trim().toLowerCase();
    if (s !== "active" && s !== "inactive") {
      return {
        success: false,
        status: 400,
        message: "Status anggota harus berupa 'active' atau 'inactive'.",
      };
    }
    newStatus = s;
  }

  try {
    const [updated] = await sql`
      UPDATE trip_members
      SET name = ${newName}, status = ${newStatus}, updated_at = NOW()
      WHERE id = ${memberId} AND trip_id = ${tripId}
      RETURNING id, trip_id, user_id, name, member_code, role, status, updated_at
    `;

    return {
      success: true,
      status: 200,
      message: "Data anggota berhasil diperbarui.",
      data: updated,
    };
  } catch (err: any) {
    console.error("[Update Member Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat memperbarui data anggota.",
    };
  }
}

export async function deleteTripMember(
  tripId: string,
  memberId: string,
  userId: string
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(memberId)) {
    return {
      success: false,
      status: 404,
      message: "Data anggota tidak ditemukan.",
    };
  }

  // Verify trip ownership
  const trips = await sql`
    SELECT id, user_id FROM trips WHERE id = ${tripId} LIMIT 1
  `;

  if (trips.length === 0 || trips[0].user_id !== userId) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  const existingMember = await sql`
    SELECT id, trip_id, user_id, role
    FROM trip_members
    WHERE id = ${memberId} AND trip_id = ${tripId}
    LIMIT 1
  `;

  if (existingMember.length === 0) {
    return {
      success: false,
      status: 404,
      message: "Anggota tidak ditemukan.",
    };
  }

  // Cannot delete the trip owner / admin
  if (existingMember[0].role === "admin" && existingMember[0].user_id === userId) {
    return {
      success: false,
      status: 400,
      message: "Pembuat perjalanan (admin) tidak dapat dihapus dari daftar anggota.",
    };
  }

  try {
    await sql`
      DELETE FROM trip_members
      WHERE id = ${memberId} AND trip_id = ${tripId}
    `;

    return {
      success: true,
      status: 200,
      message: "Anggota berhasil dihapus dari perjalanan.",
    };
  } catch (err: any) {
    console.error("[Delete Member Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat menghapus anggota.",
    };
  }
}

