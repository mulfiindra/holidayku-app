import { sql } from "../../config/database";

export interface ServiceResult<T = any> {
  success: boolean;
  status: number;
  message: string;
  data?: T;
  count?: number;
}

const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export async function listTripTransportations(tripId: string, userId: string): Promise<ServiceResult> {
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
      WHERE t.trip_id = ${tripId}
      ORDER BY t.departure_time ASC NULLS LAST, t.id ASC
    `;

    return {
      success: true,
      status: 200,
      message: "Daftar transportasi berhasil dimuat.",
      count: transportations.length,
      data: transportations,
    };
  } catch (err: any) {
    console.error("[Get Transportations Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat memuat daftar transportasi.",
    };
  }
}

export async function createTripTransportation(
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

  let masterTypeId: number | null = null;
  if (payload.master_transportation_type_id !== undefined && payload.master_transportation_type_id !== null) {
    const parsed = parseInt(String(payload.master_transportation_type_id), 10);
    if (!isNaN(parsed) && parsed > 0) {
      masterTypeId = parsed;
    }
  }

  let masterTypeRecord: any = null;
  if (masterTypeId !== null) {
    const [mt] = await sql`
      SELECT id, name, icon, is_active FROM master_transportation_types WHERE id = ${masterTypeId} LIMIT 1
    `;
    if (!mt) {
      return {
        success: false,
        status: 400,
        message: "Jenis transportasi master tidak ditemukan.",
      };
    }
    if (!mt.is_active) {
      return {
        success: false,
        status: 400,
        message: "Jenis transportasi master yang dipilih sedang nonaktif.",
      };
    }
    masterTypeRecord = mt;
  } else if (payload.type) {
    const typeStr = String(payload.type).trim();
    const [mt] = await sql`
      SELECT id, name, icon, is_active FROM master_transportation_types
      WHERE (
        LOWER(name) = LOWER(${typeStr})
        OR (LOWER(${typeStr}) = 'flight' AND LOWER(name) LIKE '%pesawat%')
        OR (LOWER(${typeStr}) = 'train' AND LOWER(name) LIKE '%kereta%')
        OR (LOWER(${typeStr}) = 'car' AND LOWER(name) LIKE '%mobil%')
        OR (LOWER(${typeStr}) = 'bus' AND LOWER(name) LIKE '%bus%')
        OR (LOWER(${typeStr}) = 'ferry' AND LOWER(name) LIKE '%kapal%')
        OR (LOWER(${typeStr}) = 'motorbike' AND LOWER(name) LIKE '%motor%')
        OR (LOWER(${typeStr}) = 'other' AND LOWER(name) LIKE '%lainnya%')
      ) AND is_active = true
      ORDER BY sort_order ASC
      LIMIT 1
    `;
    if (mt) {
      masterTypeRecord = mt;
      masterTypeId = mt.id;
    }
  }

  if (!masterTypeRecord || masterTypeId === null) {
    return {
      success: false,
      status: 400,
      message: "Jenis transportasi master wajib dipilih dan harus dalam status aktif.",
    };
  }

  const type = masterTypeRecord.name;
  const provider =
    payload.provider !== undefined && payload.provider !== null && String(payload.provider).trim() !== ""
      ? String(payload.provider).trim()
      : null;
  const departure =
    payload.departure !== undefined && payload.departure !== null && String(payload.departure).trim() !== ""
      ? String(payload.departure).trim()
      : null;
  const destination =
    payload.destination !== undefined && payload.destination !== null && String(payload.destination).trim() !== ""
      ? String(payload.destination).trim()
      : null;
  const description =
    payload.description !== undefined && payload.description !== null && String(payload.description).trim() !== ""
      ? String(payload.description).trim()
      : null;

  if (provider && provider.length > 255) {
    return {
      success: false,
      status: 400,
      message: "Nama armada/penyedia maksimal 255 karakter.",
    };
  }

  if (departure && departure.length > 255) {
    return {
      success: false,
      status: 400,
      message: "Lokasi keberangkatan maksimal 255 karakter.",
    };
  }

  if (destination && destination.length > 255) {
    return {
      success: false,
      status: 400,
      message: "Lokasi tujuan maksimal 255 karakter.",
    };
  }

  if (description && description.length > 1000) {
    return {
      success: false,
      status: 400,
      message: "Catatan rincian maksimal 1000 karakter.",
    };
  }

  let depTimeVal: Date | null = null;
  if (payload.departure_time !== undefined && payload.departure_time !== null && String(payload.departure_time).trim() !== "") {
    const depDate = new Date(payload.departure_time);
    if (isNaN(depDate.getTime())) {
      return {
        success: false,
        status: 400,
        message: "Format waktu keberangkatan tidak valid.",
      };
    }
    depTimeVal = depDate;
  }

  let arrTimeVal: Date | null = null;
  if (payload.arrival_time !== undefined && payload.arrival_time !== null && String(payload.arrival_time).trim() !== "") {
    const arrDate = new Date(payload.arrival_time);
    if (isNaN(arrDate.getTime())) {
      return {
        success: false,
        status: 400,
        message: "Format waktu kedatangan tidak valid.",
      };
    }
    arrTimeVal = arrDate;
  }

  if (depTimeVal && arrTimeVal && arrTimeVal < depTimeVal) {
    return {
      success: false,
      status: 400,
      message: "Waktu kedatangan tidak boleh lebih awal dari waktu keberangkatan.",
    };
  }

  try {
    const [newTransport] = await sql`
      INSERT INTO transportations (
        trip_id, master_transportation_type_id, type, provider, departure, destination, departure_time, arrival_time, description
      )
      VALUES (
        ${tripId}, ${masterTypeId}, ${type}, ${provider}, ${departure}, ${destination}, ${depTimeVal}, ${arrTimeVal}, ${description}
      )
      RETURNING id, trip_id, master_transportation_type_id, type, provider, departure, destination, departure_time, arrival_time, description
    `;

    return {
      success: true,
      status: 201,
      message: "Transportasi berhasil ditambahkan.",
      data: {
        ...newTransport,
        master_type_name: masterTypeRecord.name,
        master_type_icon: masterTypeRecord.icon,
        master_type_is_active: masterTypeRecord.is_active,
      },
    };
  } catch (err: any) {
    console.error("[Create Transportation Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat menyimpan transportasi.",
    };
  }
}

export async function getTripTransportation(
  tripId: string,
  transportationId: string,
  userId: string
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(transportationId)) {
    return {
      success: false,
      status: 404,
      message: "Transportasi tidak ditemukan.",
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
    WHERE t.id = ${transportationId} AND t.trip_id = ${tripId}
    LIMIT 1
  `;

  if (transportations.length === 0) {
    return {
      success: false,
      status: 404,
      message: "Transportasi tidak ditemukan.",
    };
  }

  return {
    success: true,
    status: 200,
    message: "Detail transportasi berhasil dimuat.",
    data: transportations[0],
  };
}

export async function updateTripTransportation(
  tripId: string,
  transportationId: string,
  userId: string,
  payload: Record<string, any>
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(transportationId)) {
    return {
      success: false,
      status: 404,
      message: "Transportasi tidak ditemukan.",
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

  const existingTrans = await sql`
    SELECT
      t.id, t.trip_id, t.master_transportation_type_id, t.type, t.provider,
      t.departure, t.destination, t.departure_time, t.arrival_time, t.description,
      mtt.name AS master_type_name, mtt.icon AS master_type_icon, mtt.is_active AS master_type_is_active
    FROM transportations t
    JOIN master_transportation_types mtt ON mtt.id = t.master_transportation_type_id
    WHERE t.id = ${transportationId} AND t.trip_id = ${tripId}
    LIMIT 1
  `;

  if (existingTrans.length === 0) {
    return {
      success: false,
      status: 404,
      message: "Transportasi tidak ditemukan.",
    };
  }

  const current = existingTrans[0];

  let masterTypeId = current.master_transportation_type_id;
  let masterTypeName = current.master_type_name;
  let masterTypeRecord: any = {
    name: current.master_type_name,
    icon: current.master_type_icon,
    is_active: current.master_type_is_active,
  };

  if (payload.master_transportation_type_id !== undefined && payload.master_transportation_type_id !== null) {
    const parsed = parseInt(String(payload.master_transportation_type_id), 10);
    if (isNaN(parsed) || parsed <= 0) {
      return {
        success: false,
        status: 400,
        message: "ID jenis transportasi master tidak valid.",
      };
    }
    const [mt] = await sql`
      SELECT id, name, icon, is_active FROM master_transportation_types WHERE id = ${parsed} LIMIT 1
    `;
    if (!mt) {
      return {
        success: false,
        status: 400,
        message: "Jenis transportasi master tidak ditemukan.",
      };
    }
    // If changed to another master type, it must be active
    if (parsed !== current.master_transportation_type_id && !mt.is_active) {
      return {
        success: false,
        status: 400,
        message: "Jenis transportasi master yang dipilih sedang nonaktif.",
      };
    }
    masterTypeId = parsed;
    masterTypeName = mt.name;
    masterTypeRecord = mt;
  } else if (payload.type !== undefined) {
    const typeStr = String(payload.type).trim();
    const [mt] = await sql`
      SELECT id, name, icon, is_active FROM master_transportation_types
      WHERE (
        LOWER(name) = LOWER(${typeStr})
        OR (LOWER(${typeStr}) = 'flight' AND LOWER(name) LIKE '%pesawat%')
        OR (LOWER(${typeStr}) = 'train' AND LOWER(name) LIKE '%kereta%')
        OR (LOWER(${typeStr}) = 'car' AND LOWER(name) LIKE '%mobil%')
        OR (LOWER(${typeStr}) = 'bus' AND LOWER(name) LIKE '%bus%')
        OR (LOWER(${typeStr}) = 'ferry' AND LOWER(name) LIKE '%kapal%')
        OR (LOWER(${typeStr}) = 'motorbike' AND LOWER(name) LIKE '%motor%')
        OR (LOWER(${typeStr}) = 'other' AND LOWER(name) LIKE '%lainnya%')
      )
      ORDER BY sort_order ASC
      LIMIT 1
    `;
    if (mt) {
      if (mt.id !== current.master_transportation_type_id && !mt.is_active) {
        return {
          success: false,
          status: 400,
          message: "Jenis transportasi master yang dipilih sedang nonaktif.",
        };
      }
      masterTypeId = mt.id;
      masterTypeName = mt.name;
      masterTypeRecord = mt;
    }
  }

  let typeVal = masterTypeName;

  let providerVal = current.provider;
  if (payload.provider !== undefined) {
    providerVal =
      payload.provider !== null && String(payload.provider).trim() !== ""
        ? String(payload.provider).trim()
        : null;
    if (providerVal && providerVal.length > 255) {
      return {
        success: false,
        status: 400,
        message: "Nama armada/penyedia maksimal 255 karakter.",
      };
    }
  }

  let departureVal = current.departure;
  if (payload.departure !== undefined) {
    departureVal =
      payload.departure !== null && String(payload.departure).trim() !== ""
        ? String(payload.departure).trim()
        : null;
    if (departureVal && departureVal.length > 255) {
      return {
        success: false,
        status: 400,
        message: "Lokasi keberangkatan maksimal 255 karakter.",
      };
    }
  }

  let destinationVal = current.destination;
  if (payload.destination !== undefined) {
    destinationVal =
      payload.destination !== null && String(payload.destination).trim() !== ""
        ? String(payload.destination).trim()
        : null;
    if (destinationVal && destinationVal.length > 255) {
      return {
        success: false,
        status: 400,
        message: "Lokasi tujuan maksimal 255 karakter.",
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
        message: "Catatan rincian maksimal 1000 karakter.",
      };
    }
  }

  let depTimeVal = current.departure_time;
  if (payload.departure_time !== undefined) {
    if (payload.departure_time === null || String(payload.departure_time).trim() === "") {
      depTimeVal = null;
    } else {
      const depDate = new Date(payload.departure_time);
      if (isNaN(depDate.getTime())) {
        return {
          success: false,
          status: 400,
          message: "Format waktu keberangkatan tidak valid.",
        };
      }
      depTimeVal = depDate;
    }
  }

  let arrTimeVal = current.arrival_time;
  if (payload.arrival_time !== undefined) {
    if (payload.arrival_time === null || String(payload.arrival_time).trim() === "") {
      arrTimeVal = null;
    } else {
      const arrDate = new Date(payload.arrival_time);
      if (isNaN(arrDate.getTime())) {
        return {
          success: false,
          status: 400,
          message: "Format waktu kedatangan tidak valid.",
        };
      }
      arrTimeVal = arrDate;
    }
  }

  if (depTimeVal && arrTimeVal && new Date(arrTimeVal) < new Date(depTimeVal)) {
    return {
      success: false,
      status: 400,
      message: "Waktu kedatangan tidak boleh lebih awal dari waktu keberangkatan.",
    };
  }

  try {
    const [updatedTransport] = await sql`
      UPDATE transportations
      SET
        master_transportation_type_id = ${masterTypeId},
        type = ${typeVal},
        provider = ${providerVal},
        departure = ${departureVal},
        destination = ${destinationVal},
        departure_time = ${depTimeVal},
        arrival_time = ${arrTimeVal},
        description = ${descriptionVal}
      WHERE id = ${transportationId} AND trip_id = ${tripId}
      RETURNING id, trip_id, master_transportation_type_id, type, provider, departure, destination, departure_time, arrival_time, description
    `;

    return {
      success: true,
      status: 200,
      message: "Transportasi berhasil diperbarui.",
      data: {
        ...updatedTransport,
        master_type_name: masterTypeRecord.name,
        master_type_icon: masterTypeRecord.icon,
        master_type_is_active: masterTypeRecord.is_active,
      },
    };
  } catch (err: any) {
    console.error("[Update Transportation Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat memperbarui transportasi.",
    };
  }
}

export async function deleteTripTransportation(
  tripId: string,
  transportationId: string,
  userId: string
): Promise<ServiceResult> {
  if (!uuidRegex.test(tripId) || !uuidRegex.test(transportationId)) {
    return {
      success: false,
      status: 404,
      message: "Transportasi tidak ditemukan.",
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

  const existingTrans = await sql`
    SELECT id
    FROM transportations
    WHERE id = ${transportationId} AND trip_id = ${tripId}
    LIMIT 1
  `;

  if (existingTrans.length === 0) {
    return {
      success: false,
      status: 404,
      message: "Transportasi tidak ditemukan.",
    };
  }

  try {
    await sql`
      DELETE FROM transportations
      WHERE id = ${transportationId} AND trip_id = ${tripId}
    `;

    return {
      success: true,
      status: 200,
      message: "Transportasi berhasil dihapus.",
    };
  } catch (err: any) {
    console.error("[Delete Transportation Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat menghapus transportasi.",
    };
  }
}

