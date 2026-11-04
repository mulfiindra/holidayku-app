import { sql } from "../../config/database";

export interface ServiceResult<T = any> {
  success: boolean;
  status: number;
  message: string;
  data?: T;
  count?: number;
}

const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export async function listTripItineraries(tripId: string, userId: string): Promise<ServiceResult> {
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

  const itineraries = await sql`
    SELECT id, trip_id, date, time, activity, location, description
    FROM itineraries
    WHERE trip_id = ${tripId}
    ORDER BY date ASC, time ASC NULLS LAST, id ASC
  `;

  return {
    success: true,
    status: 200,
    message: "Daftar agenda perjalanan berhasil dimuat.",
    count: itineraries.length,
    data: itineraries,
  };
}

export async function createTripItinerary(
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

  // Verify trip ownership and get valid date range
  const trips = await sql`
    SELECT id, user_id, start_date, end_date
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

  const trip = trips[0];
  const activity = payload.activity ? String(payload.activity).trim() : "";
  const dateRaw = payload.date;
  const timeRaw =
    payload.time !== undefined && payload.time !== null && String(payload.time).trim() !== ""
      ? String(payload.time).trim()
      : null;
  const location =
    payload.location !== undefined && payload.location !== null && String(payload.location).trim() !== ""
      ? String(payload.location).trim()
      : null;
  const description =
    payload.description !== undefined && payload.description !== null && String(payload.description).trim() !== ""
      ? String(payload.description).trim()
      : null;

  if (!activity) {
    return {
      success: false,
      status: 400,
      message: "Nama aktivitas wajib diisi.",
    };
  }

  if (activity.length > 255) {
    return {
      success: false,
      status: 400,
      message: "Nama aktivitas maksimal 255 karakter.",
    };
  }

  if (!dateRaw) {
    return {
      success: false,
      status: 400,
      message: "Tanggal agenda wajib diisi.",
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

  const dateIso = String(dateRaw).includes("T")
    ? dateObj.toISOString().split("T")[0]
    : String(dateRaw).split("T")[0];

  const tripStartIso =
    typeof trip.start_date === "string"
      ? trip.start_date
      : new Date(trip.start_date).toISOString().split("T")[0];
  const tripEndIso =
    typeof trip.end_date === "string"
      ? trip.end_date
      : new Date(trip.end_date).toISOString().split("T")[0];

  if (dateIso < tripStartIso || dateIso > tripEndIso) {
    return {
      success: false,
      status: 400,
      message: `Tanggal agenda (${dateIso}) harus berada dalam rentang tanggal perjalanan (${tripStartIso} s.d. ${tripEndIso}).`,
    };
  }

  if (timeRaw) {
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)(:([0-5]\d))?$/;
    if (!timeRegex.test(timeRaw)) {
      return {
        success: false,
        status: 400,
        message: "Format waktu tidak valid (contoh: 09:00 atau 14:30).",
      };
    }
  }

  if (location && location.length > 255) {
    return {
      success: false,
      status: 400,
      message: "Lokasi maksimal 255 karakter.",
    };
  }

  if (description && description.length > 1000) {
    return {
      success: false,
      status: 400,
      message: "Deskripsi maksimal 1000 karakter.",
    };
  }

  try {
    const [newItin] = await sql`
      INSERT INTO itineraries (
        trip_id, date, time, activity, location, description
      )
      VALUES (
        ${tripId}, ${dateIso}, ${timeRaw}, ${activity}, ${location}, ${description}
      )
      RETURNING id, trip_id, date, time, activity, location, description
    `;

    return {
      success: true,
      status: 201,
      message: "Agenda berhasil ditambahkan.",
      data: newItin,
    };
  } catch (err: any) {
    console.error("[Create Itinerary Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat menyimpan agenda.",
    };
  }
}

export async function getTripItinerary(
  tripId: string,
  itineraryId: string,
  userId: string
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(itineraryId)) {
    return {
      success: false,
      status: 404,
      message: "Agenda tidak ditemukan.",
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

  const itineraries = await sql`
    SELECT id, trip_id, date, time, activity, location, description
    FROM itineraries
    WHERE id = ${itineraryId} AND trip_id = ${tripId}
    LIMIT 1
  `;

  if (itineraries.length === 0) {
    return {
      success: false,
      status: 404,
      message: "Agenda tidak ditemukan.",
    };
  }

  return {
    success: true,
    status: 200,
    message: "Detail agenda berhasil dimuat.",
    data: itineraries[0],
  };
}

export async function updateTripItinerary(
  tripId: string,
  itineraryId: string,
  userId: string,
  payload: Record<string, any>
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(itineraryId)) {
    return {
      success: false,
      status: 404,
      message: "Agenda tidak ditemukan.",
    };
  }

  // Verify trip ownership
  const trips = await sql`
    SELECT id, user_id, start_date, end_date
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

  const trip = trips[0];

  // Verify itinerary exists in trip
  const existingItin = await sql`
    SELECT id, trip_id, date, time, activity, location, description
    FROM itineraries
    WHERE id = ${itineraryId} AND trip_id = ${tripId}
    LIMIT 1
  `;

  if (existingItin.length === 0) {
    return {
      success: false,
      status: 404,
      message: "Agenda tidak ditemukan.",
    };
  }

  const current = existingItin[0];

  const activityVal =
    payload.activity !== undefined
      ? String(payload.activity).trim()
      : current.activity;

  if (!activityVal) {
    return {
      success: false,
      status: 400,
      message: "Nama aktivitas wajib diisi.",
    };
  }

  if (activityVal.length > 255) {
    return {
      success: false,
      status: 400,
      message: "Nama aktivitas maksimal 255 karakter.",
    };
  }

  let dateIso =
    current.date instanceof Date
      ? current.date.toISOString().split("T")[0]
      : String(current.date).split("T")[0];

  if (payload.date !== undefined) {
    const dateRaw = payload.date;
    const dateObj = new Date(dateRaw);
    if (!dateRaw || isNaN(dateObj.getTime())) {
      return {
        success: false,
        status: 400,
        message: "Format tanggal tidak valid.",
      };
    }
    dateIso = String(dateRaw).includes("T")
      ? dateObj.toISOString().split("T")[0]
      : String(dateRaw).split("T")[0];
  }

  // Validate date range against trip dates
  const tripStartIso =
    typeof trip.start_date === "string"
      ? trip.start_date
      : new Date(trip.start_date).toISOString().split("T")[0];
  const tripEndIso =
    typeof trip.end_date === "string"
      ? trip.end_date
      : new Date(trip.end_date).toISOString().split("T")[0];

  if (dateIso < tripStartIso || dateIso > tripEndIso) {
    return {
      success: false,
      status: 400,
      message: `Tanggal agenda (${dateIso}) harus berada dalam rentang tanggal perjalanan (${tripStartIso} s.d. ${tripEndIso}).`,
    };
  }

  let timeVal = current.time;
  if (payload.time !== undefined) {
    if (payload.time === null || String(payload.time).trim() === "") {
      timeVal = null;
    } else {
      const trimmedTime = String(payload.time).trim();
      const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)(:([0-5]\d))?$/;
      if (!timeRegex.test(trimmedTime)) {
        return {
          success: false,
          status: 400,
          message: "Format waktu tidak valid (contoh: 09:00 atau 14:30).",
        };
      }
      timeVal = trimmedTime;
    }
  }

  let locationVal = current.location;
  if (payload.location !== undefined) {
    locationVal =
      payload.location !== null && String(payload.location).trim() !== ""
        ? String(payload.location).trim()
        : null;
    if (locationVal && locationVal.length > 255) {
      return {
        success: false,
        status: 400,
        message: "Lokasi maksimal 255 karakter.",
      };
    }
  }

  let descriptionVal = current.description;
  if (payload.description !== undefined) {
    descriptionVal =
      payload.description !== null && String(payload.description).trim() !== ""
        ? String(payload.description).trim()
        : null;
    if (descriptionVal && descriptionVal.length > 1000) {
      return {
        success: false,
        status: 400,
        message: "Deskripsi maksimal 1000 karakter.",
      };
    }
  }

  try {
    const [updatedItin] = await sql`
      UPDATE itineraries
      SET
        date = ${dateIso},
        time = ${timeVal},
        activity = ${activityVal},
        location = ${locationVal},
        description = ${descriptionVal}
      WHERE id = ${itineraryId} AND trip_id = ${tripId}
      RETURNING id, trip_id, date, time, activity, location, description
    `;

    return {
      success: true,
      status: 200,
      message: "Agenda berhasil diperbarui.",
      data: updatedItin,
    };
  } catch (err: any) {
    console.error("[Update Itinerary Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat memperbarui agenda.",
    };
  }
}

export async function deleteTripItinerary(
  tripId: string,
  itineraryId: string,
  userId: string
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(itineraryId)) {
    return {
      success: false,
      status: 404,
      message: "Agenda tidak ditemukan.",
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

  const existingItin = await sql`
    SELECT id
    FROM itineraries
    WHERE id = ${itineraryId} AND trip_id = ${tripId}
    LIMIT 1
  `;

  if (existingItin.length === 0) {
    return {
      success: false,
      status: 404,
      message: "Agenda tidak ditemukan.",
    };
  }

  try {
    await sql`
      DELETE FROM itineraries
      WHERE id = ${itineraryId} AND trip_id = ${tripId}
    `;

    return {
      success: true,
      status: 200,
      message: "Agenda berhasil dihapus.",
    };
  } catch (err: any) {
    console.error("[Delete Itinerary Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat menghapus agenda.",
    };
  }
}

