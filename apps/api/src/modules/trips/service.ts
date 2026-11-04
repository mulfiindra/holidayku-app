import { randomBytes } from "crypto";
import { sql } from "../../config/database";
import { generateUniqueMemberCode } from "../../shared/auth";

export interface ServiceResult<T = any> {
  success: boolean;
  status: number;
  message: string;
  data?: T;
}

const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export async function listTripsByOwner(userId: string): Promise<ServiceResult<{ trips: any[]; count: number }>> {
  const trips = await sql`
    SELECT id, trip_code, trip_name, destination, trip_type,
           start_date, end_date, description, created_at, updated_at
    FROM trips
    WHERE user_id = ${userId}
    ORDER BY start_date DESC, created_at DESC
  `;

  return {
    success: true,
    status: 200,
    message: "Daftar perjalanan berhasil dimuat.",
    data: {
      trips,
      count: trips.length,
    },
  };
}

export async function getTripSummary(userId: string): Promise<ServiceResult> {
  const trips = await sql`
    SELECT id, trip_name, start_date, end_date, trip_type
    FROM trips
    WHERE user_id = ${userId}
  `;

  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];

  let upcomingCount = 0;
  let pastCount = 0;
  let ongoingCount = 0;

  for (const t of trips) {
    const s = typeof t.start_date === "string" ? t.start_date : new Date(t.start_date).toISOString().split("T")[0];
    const e = typeof t.end_date === "string" ? t.end_date : new Date(t.end_date).toISOString().split("T")[0];

    if (todayStr < s) {
      upcomingCount++;
    } else if (todayStr > e) {
      pastCount++;
    } else {
      ongoingCount++;
    }
  }

  return {
    success: true,
    status: 200,
    message: "Ringkasan statistik perjalanan berhasil dimuat.",
    data: {
      totalTrips: trips.length,
      upcomingTrips: upcomingCount,
      pastTrips: pastCount,
      ongoingTrips: ongoingCount,
    },
  };
}

export async function createTrip(userId: string, userName: string, payload: Record<string, any>): Promise<ServiceResult> {
  const tripName = (payload.tripName ?? payload.trip_name)?.trim();
  const destination = payload.destination?.trim();
  const tripType = payload.tripType ?? payload.trip_type;
  const startDateRaw = payload.startDate ?? payload.start_date;
  const endDateRaw = payload.endDate ?? payload.end_date;
  const description = payload.description ? String(payload.description).trim() : null;

  if (!tripName) {
    return { success: false, status: 400, message: "Nama perjalanan wajib diisi." };
  }
  if (tripName.length < 2 || tripName.length > 100) {
    return { success: false, status: 400, message: "Nama perjalanan harus memiliki panjang 2 hingga 100 karakter." };
  }

  if (!destination) {
    return { success: false, status: 400, message: "Destinasi utama wajib diisi." };
  }
  if (destination.length < 2 || destination.length > 100) {
    return { success: false, status: 400, message: "Destinasi utama harus memiliki panjang 2 hingga 100 karakter." };
  }

  if (!tripType || (tripType !== "solo" && tripType !== "group")) {
    return { success: false, status: 400, message: "Jenis perjalanan harus berupa 'solo' atau 'group'." };
  }

  if (!startDateRaw || !endDateRaw) {
    return { success: false, status: 400, message: "Tanggal mulai dan tanggal selesai wajib diisi." };
  }

  const sDate = new Date(startDateRaw);
  const eDate = new Date(endDateRaw);
  if (isNaN(sDate.getTime()) || isNaN(eDate.getTime())) {
    return { success: false, status: 400, message: "Format tanggal tidak valid." };
  }

  const sIso = String(startDateRaw).includes("T") ? sDate.toISOString().split("T")[0] : String(startDateRaw).split("T")[0];
  const eIso = String(endDateRaw).includes("T") ? eDate.toISOString().split("T")[0] : String(endDateRaw).split("T")[0];

  if (eIso < sIso) {
    return { success: false, status: 400, message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai." };
  }

  if (description && description.length > 1000) {
    return { success: false, status: 400, message: "Deskripsi maksimal 1000 karakter." };
  }

  // Parse and validate member names if provided
  const rawMembers = payload.members;
  const memberNames: string[] = [];
  if (Array.isArray(rawMembers)) {
    for (const item of rawMembers) {
      const name = typeof item === "string" ? item.trim() : (item?.name ? String(item.name).trim() : "");
      if (name) {
        if (name.length < 2 || name.length > 100) {
          return { success: false, status: 400, message: `Nama anggota "${name}" harus antara 2 hingga 100 karakter.` };
        }
        // Do not add creator again if their name was typed in members
        if (name.toLowerCase() !== (userName || "").trim().toLowerCase()) {
          memberNames.push(name);
        }
      }
    }
  }

  // Generate unique trip code with collision retry
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let tripCode = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    const bytes = randomBytes(6);
    let candidate = "TRP-";
    for (let i = 0; i < 6; i++) {
      candidate += chars[bytes[i] % chars.length];
    }
    const existing = await sql`SELECT id FROM trips WHERE trip_code = ${candidate} LIMIT 1`;
    if (existing.length === 0) {
      tripCode = candidate;
      break;
    }
  }
  if (!tripCode) {
    tripCode = `TRP-${Date.now().toString(36).toUpperCase()}`;
  }

  try {
    const [newTrip, createdMembers] = await sql.begin(async (tx) => {
      const [t] = await tx`
        INSERT INTO trips (
          trip_code, trip_name, destination, trip_type,
          start_date, end_date, description, user_id,
          created_at, updated_at
        )
        VALUES (
          ${tripCode}, ${tripName}, ${destination}, ${tripType},
          ${sIso}, ${eIso}, ${description}, ${userId},
          NOW(), NOW()
        )
        RETURNING id, trip_code, trip_name, destination, trip_type,
                  start_date, end_date, description, created_at, updated_at
      `;

      // Add creator as admin participant with member access code in trip_members
      const adminMemberCode = await generateUniqueMemberCode(tx);
      const [adminMember] = await tx`
        INSERT INTO trip_members (trip_id, user_id, name, member_code, role, status, joined_at, created_at, updated_at)
        VALUES (${t.id}, ${userId}, ${userName}, ${adminMemberCode}, 'admin', 'active', NOW(), NOW(), NOW())
        ON CONFLICT (trip_id, user_id) DO UPDATE SET 
          name = EXCLUDED.name, 
          member_code = COALESCE(trip_members.member_code, EXCLUDED.member_code),
          updated_at = NOW()
        RETURNING id, trip_id, user_id, name, member_code, role, status, created_at
      `;

      // Generate unique codes and insert each member atomically
      const membersList: any[] = [];
      for (const mName of memberNames) {
        const memberCode = await generateUniqueMemberCode(tx);
        const [m] = await tx`
          INSERT INTO trip_members (trip_id, name, member_code, role, status, joined_at, created_at, updated_at)
          VALUES (${t.id}, ${mName}, ${memberCode}, 'member', 'active', NOW(), NOW(), NOW())
          RETURNING id, trip_id, user_id, name, member_code, role, status, created_at
        `;
        membersList.push(m);
      }

      return [t, [adminMember, ...membersList]];
    });

    return {
      success: true,
      status: 201,
      message: "Perjalanan berhasil dibuat.",
      data: {
        ...newTrip,
        members: createdMembers,
      },
    };
  } catch (err: any) {
    console.error("[Create Trip Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat menyimpan perjalanan.",
    };
  }
}

export async function getTripDetails(tripId: string, userId: string): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId)) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan.",
    };
  }

  const trips = await sql`
    SELECT id, trip_code, trip_name, destination, trip_type,
           start_date, end_date, description, budget_notes, created_at, updated_at, user_id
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

  const members = await sql`
    SELECT id, trip_id, user_id, name, member_code, role, status, joined_at, created_at
    FROM trip_members
    WHERE trip_id = ${tripId}
    ORDER BY role ASC, created_at ASC
  `;

  const { user_id, ...safeTrip } = trips[0];
  return {
    success: true,
    status: 200,
    message: "Detail perjalanan berhasil dimuat.",
    data: {
      ...safeTrip,
      members,
    },
  };
}

export async function updateTrip(tripId: string, userId: string, payload: Record<string, any>): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId)) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan.",
    };
  }

  const existingTrips = await sql`
    SELECT id, trip_name, destination, trip_type, start_date, end_date, description, budget_notes, user_id
    FROM trips
    WHERE id = ${tripId}
    LIMIT 1
  `;

  if (existingTrips.length === 0 || existingTrips[0].user_id !== userId) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  const current = existingTrips[0];

  const tripName = payload.tripName !== undefined || payload.trip_name !== undefined
    ? (payload.tripName ?? payload.trip_name)?.trim()
    : current.trip_name;

  const destination = payload.destination !== undefined
    ? payload.destination?.trim()
    : current.destination;

  const tripType = payload.tripType !== undefined || payload.trip_type !== undefined
    ? (payload.tripType ?? payload.trip_type)
    : current.trip_type;

  const startDateRaw = payload.startDate !== undefined || payload.start_date !== undefined
    ? (payload.startDate ?? payload.start_date)
    : current.start_date;

  const endDateRaw = payload.endDate !== undefined || payload.end_date !== undefined
    ? (payload.endDate ?? payload.end_date)
    : current.end_date;

  const description = payload.description !== undefined
    ? (payload.description ? String(payload.description).trim() : null)
    : current.description;

  const budgetNotes = payload.budgetNotes !== undefined || payload.budget_notes !== undefined
    ? (payload.budgetNotes ?? payload.budget_notes ? String(payload.budgetNotes ?? payload.budget_notes).trim() : null)
    : current.budget_notes;

  if (!tripName) {
    return { success: false, status: 400, message: "Nama perjalanan wajib diisi." };
  }
  if (tripName.length < 2 || tripName.length > 100) {
    return { success: false, status: 400, message: "Nama perjalanan harus memiliki panjang 2 hingga 100 karakter." };
  }

  if (!destination) {
    return { success: false, status: 400, message: "Destinasi utama wajib diisi." };
  }
  if (destination.length < 2 || destination.length > 100) {
    return { success: false, status: 400, message: "Destinasi utama harus memiliki panjang 2 hingga 100 karakter." };
  }

  if (tripType !== "solo" && tripType !== "group") {
    return { success: false, status: 400, message: "Jenis perjalanan harus berupa 'solo' atau 'group'." };
  }

  const sDate = new Date(startDateRaw);
  const eDate = new Date(endDateRaw);
  if (isNaN(sDate.getTime()) || isNaN(eDate.getTime())) {
    return { success: false, status: 400, message: "Format tanggal tidak valid." };
  }

  const sIso = String(startDateRaw).includes("T") ? sDate.toISOString().split("T")[0] : String(startDateRaw).split("T")[0];
  const eIso = String(endDateRaw).includes("T") ? eDate.toISOString().split("T")[0] : String(endDateRaw).split("T")[0];

  if (eIso < sIso) {
    return { success: false, status: 400, message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai." };
  }

  if (description && description.length > 1000) {
    return { success: false, status: 400, message: "Deskripsi maksimal 1000 karakter." };
  }

  if (budgetNotes && budgetNotes.length > 500) {
    return { success: false, status: 400, message: "Catatan patungan anggaran maksimal 500 karakter." };
  }

  try {
    const [updatedTrip] = await sql`
      UPDATE trips
      SET
        trip_name = ${tripName},
        destination = ${destination},
        trip_type = ${tripType},
        start_date = ${sIso},
        end_date = ${eIso},
        description = ${description},
        budget_notes = ${budgetNotes},
        updated_at = NOW()
      WHERE id = ${tripId} AND user_id = ${userId}
      RETURNING id, trip_code, trip_name, destination, trip_type,
                start_date, end_date, description, budget_notes, created_at, updated_at
    `;

    return {
      success: true,
      status: 200,
      message: "Perjalanan berhasil diperbarui.",
      data: updatedTrip,
    };
  } catch (err: any) {
    console.error("[Update Trip Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat memperbarui perjalanan.",
    };
  }
}

export async function deleteTrip(tripId: string, userId: string): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId)) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan.",
    };
  }

  const existingTrips = await sql`
    SELECT id, user_id
    FROM trips
    WHERE id = ${tripId}
    LIMIT 1
  `;

  if (existingTrips.length === 0 || existingTrips[0].user_id !== userId) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  try {
    await sql.begin(async (tx) => {
      // Due to CASCADE foreign keys on itineraries, transportations, checklists,
      // budget_categories, expenses, and trip_members, this cleanly deletes all related items.
      await tx`
        DELETE FROM trips
        WHERE id = ${tripId} AND user_id = ${userId}
      `;
    });

    return {
      success: true,
      status: 200,
      message: "Perjalanan berhasil dihapus secara permanen.",
    };
  } catch (err: any) {
    console.error("[Delete Trip Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat menghapus perjalanan.",
    };
  }
}

