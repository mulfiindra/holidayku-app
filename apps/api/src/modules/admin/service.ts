import { sql } from "../../config/database";
import { blockedUserIds, revokeAllSessions } from "../../shared/auth";
import { logActivity, maybeCleanupExpiredActivityLogs } from "../../shared/activity-log";

export interface ServiceResult<T = any> {
  success: boolean;
  status: number;
  message?: string;
  data?: T;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  [key: string]: any;
}

const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export async function getAdminOverview(): Promise<ServiceResult> {
  try {
    await maybeCleanupExpiredActivityLogs();

    // 1. Total registered accounts
    const [userCount] = await sql`SELECT COUNT(*)::int AS count FROM users`;

    // 2. Total trips
    const [tripCount] = await sql`SELECT COUNT(*)::int AS count FROM trips`;

    // 3. Total trip members
    const [memberCount] = await sql`SELECT COUNT(*)::int AS count FROM trip_members`;

    // 4. Trip status counts based on actual dates
    const [upcomingTrips] = await sql`SELECT COUNT(*)::int AS count FROM trips WHERE start_date > CURRENT_DATE`;
    const [ongoingTrips] = await sql`SELECT COUNT(*)::int AS count FROM trips WHERE CURRENT_DATE >= start_date AND CURRENT_DATE <= end_date`;
    const [completedTrips] = await sql`SELECT COUNT(*)::int AS count FROM trips WHERE end_date < CURRENT_DATE`;

    // 5. Recent registered accounts (last 5)
    const recentUsers = await sql`
      SELECT id, name, email, role, created_at
      FROM users
      ORDER BY created_at DESC
      LIMIT 5
    `;

    // 6. Recent trips (last 5)
    const recentTrips = await sql`
      SELECT
        t.id,
        t.trip_code,
        t.trip_name,
        t.destination,
        t.trip_type,
        t.start_date,
        t.end_date,
        t.created_at,
        u.name AS owner_name,
        u.email AS owner_email,
        (SELECT COUNT(*)::int FROM trip_members tm WHERE tm.trip_id = t.id) AS member_count
      FROM trips t
      LEFT JOIN users u ON u.id = t.user_id
      ORDER BY t.created_at DESC
      LIMIT 5
    `;

    // 7. Recent activity logs (last 5)
    const recentLogs = await sql`
      SELECT id, actor_email, action, entity_type, entity_id, outcome, created_at
      FROM activity_logs
      ORDER BY created_at DESC
      LIMIT 5
    `;

    return {
      success: true,
      status: 200,
      data: {
        metrics: {
          totalUsers: userCount?.count || 0,
          totalTrips: tripCount?.count || 0,
          totalMembers: memberCount?.count || 0,
          upcomingTrips: upcomingTrips?.count || 0,
          ongoingTrips: ongoingTrips?.count || 0,
          completedTrips: completedTrips?.count || 0,
        },
        recentUsers,
        recentTrips,
        recentLogs,
      },
    };
  } catch (err: any) {
    console.error("[Admin Overview Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal memuat ringkasan data admin.",
    };
  }
}

export async function getAdminUsers(query: {
  page?: string | number;
  limit?: string | number;
  search?: string;
  role?: string;
  status?: string;
}): Promise<ServiceResult> {
  try {
    const page = Math.max(1, parseInt(String(query.page || "1"), 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(String(query.limit || "10"), 10) || 10));
    const offset = (page - 1) * limit;
    const search = (query.search || "").trim();
    const roleFilter = (query.role || "").trim();
    const statusFilter = (query.status || "").trim();

    let searchCondition = sql``;
    if (search) {
      searchCondition = sql`AND (u.name ILIKE ${'%' + search + '%'} OR u.email ILIKE ${'%' + search + '%'})`;
    }

    let roleCondition = sql``;
    if (roleFilter && (roleFilter === "user" || roleFilter === "app_admin")) {
      roleCondition = sql`AND u.role = ${roleFilter}`;
    }

    let statusCondition = sql``;
    if (statusFilter === "blocked") {
      statusCondition = sql`AND u.is_blocked = true`;
    } else if (statusFilter === "active") {
      statusCondition = sql`AND u.is_blocked = false`;
    }

    const [totalRow] = await sql`
      SELECT COUNT(*)::int AS count
      FROM users u
      WHERE 1=1 ${searchCondition} ${roleCondition} ${statusCondition}
    `;
    const total = totalRow?.count || 0;

    const users = await sql`
      SELECT
        u.id,
        u.name,
        u.email,
        u.role,
        u.avatar_url,
        u.is_blocked,
        u.blocked_at,
        u.blocked_by,
        (SELECT name FROM users b WHERE b.id = u.blocked_by) AS blocked_by_name,
        u.created_at,
        (SELECT COUNT(*)::int FROM trips t WHERE t.user_id = u.id) AS trips_count
      FROM users u
      WHERE 1=1 ${searchCondition} ${roleCondition} ${statusCondition}
      ORDER BY u.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    return {
      success: true,
      status: 200,
      data: users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  } catch (err: any) {
    console.error("[Admin Users Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal memuat data pengguna.",
    };
  }
}

export async function blockUser(
  targetId: string,
  adminUserId: string,
  adminEmail: string,
  reasonInput?: string
): Promise<ServiceResult> {
  try {
    if (!targetId) {
      return { success: false, status: 400, message: "ID pengguna target wajib disertakan." };
    }

    // Security rule: Super Admin tidak dapat memblokir dirinya sendiri
    if (targetId === adminUserId) {
      return { success: false, status: 400, message: "Super Admin tidak dapat memblokir akun miliknya sendiri." };
    }

    // Query target user
    const [targetUser] = await sql`
      SELECT id, name, email, role, is_blocked
      FROM users
      WHERE id = ${targetId}
      LIMIT 1
    `;

    if (!targetUser) {
      return { success: false, status: 404, message: "Pengguna tidak ditemukan." };
    }

    // Security rule: Super Admin tidak dapat memblokir Super Admin lainnya
    if (targetUser.role === "app_admin") {
      return { success: false, status: 403, message: "Super Admin tidak dapat memblokir akun Super Admin lainnya." };
    }

    // Check if already blocked
    if (targetUser.is_blocked) {
      return { success: false, status: 400, message: "Akun pengguna ini sudah dalam status diblokir." };
    }

    // Update database: set is_blocked = true, record timestamp and actor
    await sql`
      UPDATE users
      SET is_blocked = true,
          blocked_at = NOW(),
          blocked_by = ${adminUserId},
          updated_at = NOW()
      WHERE id = ${targetId}
    `;

    // Invalidate all active sessions for this user & update in-memory cache
    blockedUserIds.add(targetId);
    revokeAllSessions(targetId);

    // Log activity
    const reason = reasonInput || "Diblokir oleh Administrator";
    await logActivity({
      actorId: adminUserId,
      actorEmail: adminEmail,
      action: "USER_BLOCKED",
      entityType: "user",
      entityId: targetId,
      details: {
        target_name: targetUser.name,
        target_email: targetUser.email,
        reason,
      },
      outcome: "success",
    });

    return {
      success: true,
      status: 200,
      message: `Pengguna "${targetUser.name}" (${targetUser.email}) berhasil diblokir.`,
      data: {
        id: targetId,
        is_blocked: true,
        blocked_at: new Date().toISOString(),
        blocked_by: adminUserId,
      },
    };
  } catch (err: any) {
    console.error("[Admin Block User Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan pada server saat memblokir pengguna.",
    };
  }
}

export async function unblockUser(
  targetId: string,
  adminUserId: string,
  adminEmail: string
): Promise<ServiceResult> {
  try {
    if (!targetId) {
      return { success: false, status: 400, message: "ID pengguna target wajib disertakan." };
    }

    // Query target user
    const [targetUser] = await sql`
      SELECT id, name, email, role, is_blocked
      FROM users
      WHERE id = ${targetId}
      LIMIT 1
    `;

    if (!targetUser) {
      return { success: false, status: 404, message: "Pengguna tidak ditemukan." };
    }

    // Check if not blocked
    if (!targetUser.is_blocked) {
      return { success: false, status: 400, message: "Akun pengguna ini tidak dalam status diblokir." };
    }

    // Update database: remove block status
    await sql`
      UPDATE users
      SET is_blocked = false,
          blocked_at = NULL,
          blocked_by = NULL,
          updated_at = NOW()
      WHERE id = ${targetId}
    `;

    // Remove from in-memory cache
    blockedUserIds.delete(targetId);

    // Log activity
    await logActivity({
      actorId: adminUserId,
      actorEmail: adminEmail,
      action: "USER_UNBLOCKED",
      entityType: "user",
      entityId: targetId,
      details: {
        target_name: targetUser.name,
        target_email: targetUser.email,
        unblocked_at: new Date().toISOString(),
      },
      outcome: "success",
    });

    return {
      success: true,
      status: 200,
      message: `Blokir pengguna "${targetUser.name}" (${targetUser.email}) berhasil dibuka.`,
      data: {
        id: targetId,
        is_blocked: false,
      },
    };
  } catch (err: any) {
    console.error("[Admin Unblock User Error]", err);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan pada server saat membuka blokir pengguna.",
    };
  }
}

export async function getAdminSettings(): Promise<ServiceResult> {
  try {
    const settings = await sql`
      SELECT key, value, description, updated_at
      FROM app_settings
      ORDER BY key ASC
    `;

    return {
      success: true,
      status: 200,
      data: settings,
    };
  } catch (err: any) {
    console.error("[Admin Settings Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal memuat pengaturan aplikasi.",
    };
  }
}

export async function updateAdminSettings(
  adminUserId: string,
  adminEmail: string,
  settings: Record<string, any>
): Promise<ServiceResult> {
  if (!settings || typeof settings !== "object") {
    return {
      success: false,
      status: 400,
      message: "Payload settings tidak valid.",
    };
  }

  // Only allow editing safe, predefined application settings
  const ALLOWED_KEYS = ["app_name", "max_members_per_trip", "max_personal_checklists"];

  try {
    for (const [key, val] of Object.entries(settings)) {
      if (ALLOWED_KEYS.includes(key)) {
        await sql`
          UPDATE app_settings
          SET value = ${String(val)}, updated_at = NOW()
          WHERE key = ${key}
        `;
      }
    }

    await logActivity({
      actorId: adminUserId,
      actorEmail: adminEmail,
      action: "update_app_settings",
      entityType: "app_settings",
      details: { updatedKeys: Object.keys(settings).filter((k) => ALLOWED_KEYS.includes(k)) },
    });

    const updatedSettings = await sql`
      SELECT key, value, description, updated_at
      FROM app_settings
      ORDER BY key ASC
    `;

    return {
      success: true,
      status: 200,
      message: "Pengaturan aplikasi berhasil disimpan.",
      data: updatedSettings,
    };
  } catch (err: any) {
    console.error("[Update Settings Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal menyimpan pengaturan aplikasi.",
    };
  }
}

export async function getAdminTrips(query: {
  page?: string | number;
  limit?: string | number;
  search?: string;
  trip_type?: string;
  status?: string;
}): Promise<ServiceResult> {
  try {
    const page = Math.max(1, parseInt(String(query.page || "1"), 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(String(query.limit || "10"), 10) || 10));
    const offset = (page - 1) * limit;
    const search = (query.search || "").trim();
    const tripType = (query.trip_type || "").trim();
    const statusFilter = (query.status || "").trim();

    let searchCondition = sql``;
    if (search) {
      searchCondition = sql`AND (t.trip_name ILIKE ${'%' + search + '%'} OR t.destination ILIKE ${'%' + search + '%'} OR t.trip_code ILIKE ${'%' + search + '%'} OR u.name ILIKE ${'%' + search + '%'})`;
    }

    let typeCondition = sql``;
    if (tripType && (tripType === "solo" || tripType === "group")) {
      typeCondition = sql`AND t.trip_type = ${tripType}`;
    }

    let statusCondition = sql``;
    if (statusFilter === "upcoming") {
      statusCondition = sql`AND t.start_date > CURRENT_DATE`;
    } else if (statusFilter === "ongoing") {
      statusCondition = sql`AND CURRENT_DATE >= t.start_date AND CURRENT_DATE <= t.end_date`;
    } else if (statusFilter === "completed" || statusFilter === "past") {
      statusCondition = sql`AND t.end_date < CURRENT_DATE`;
    }

    const [totalRow] = await sql`
      SELECT COUNT(*)::int AS count
      FROM trips t
      LEFT JOIN users u ON u.id = t.user_id
      WHERE 1=1 ${searchCondition} ${typeCondition} ${statusCondition}
    `;
    const total = totalRow?.count || 0;

    const trips = await sql`
      SELECT
        t.id,
        t.trip_code,
        t.trip_name,
        t.destination,
        t.trip_type,
        t.start_date,
        t.end_date,
        t.created_at,
        t.updated_at,
        u.id AS owner_id,
        u.name AS owner_name,
        u.email AS owner_email,
        (SELECT COUNT(*)::int FROM trip_members tm WHERE tm.trip_id = t.id) AS member_count,
        CASE
          WHEN t.end_date < CURRENT_DATE THEN 'completed'
          WHEN CURRENT_DATE >= t.start_date AND CURRENT_DATE <= t.end_date THEN 'ongoing'
          ELSE 'upcoming'
        END AS status
      FROM trips t
      LEFT JOIN users u ON u.id = t.user_id
      WHERE 1=1 ${searchCondition} ${typeCondition} ${statusCondition}
      ORDER BY t.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    return {
      success: true,
      status: 200,
      data: trips,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  } catch (err: any) {
    console.error("[Admin Trips Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal memuat daftar perjalanan.",
    };
  }
}

export async function getAdminTripDetail(id: string): Promise<ServiceResult> {
  if (!uuidRegex.test(id)) {
    return {
      success: false,
      status: 404,
      message: "Perjalanan tidak ditemukan.",
    };
  }

  try {
    const [trip] = await sql`
      SELECT
        t.id,
        t.trip_code,
        t.trip_name,
        t.destination,
        t.trip_type,
        t.start_date,
        t.end_date,
        t.description,
        t.created_at,
        t.updated_at,
        u.id AS owner_id,
        u.name AS owner_name,
        u.email AS owner_email,
        CASE
          WHEN t.end_date < CURRENT_DATE THEN 'completed'
          WHEN CURRENT_DATE >= t.start_date AND CURRENT_DATE <= t.end_date THEN 'ongoing'
          ELSE 'upcoming'
        END AS status
      FROM trips t
      LEFT JOIN users u ON u.id = t.user_id
      WHERE t.id = ${id}
      LIMIT 1
    `;

    if (!trip) {
      return {
        success: false,
        status: 404,
        message: "Perjalanan tidak ditemukan.",
      };
    }

    // Read-only related data
    const members = await sql`
      SELECT id, name, member_code, role, status, joined_at, created_at
      FROM trip_members
      WHERE trip_id = ${id}
      ORDER BY role DESC, joined_at ASC
    `;

    const itineraries = await sql`
      SELECT id, date, time, activity, location, description
      FROM itineraries
      WHERE trip_id = ${id}
      ORDER BY date ASC, time ASC NULLS LAST, id ASC
    `;

    const transportations = await sql`
      SELECT
        t.id,
        t.master_transportation_type_id,
        mtt.name AS type,
        mtt.name AS master_type_name,
        mtt.icon AS master_type_icon,
        t.provider,
        t.departure,
        t.destination,
        t.departure_time,
        t.arrival_time,
        t.description
      FROM transportations t
      JOIN master_transportation_types mtt ON mtt.id = t.master_transportation_type_id
      WHERE t.trip_id = ${id}
      ORDER BY t.departure_time ASC NULLS LAST, t.id ASC
    `;

    const budgetCategories = await sql`
      SELECT
        bc.id,
        bc.master_budget_category_id,
        mbc.name,
        bc.allocated_amount,
        bc.notes,
        (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE budget_category_id = bc.id) AS spent_amount
      FROM budget_categories bc
      JOIN master_budget_categories mbc ON mbc.id = bc.master_budget_category_id
      WHERE bc.trip_id = ${id}
      ORDER BY mbc.sort_order ASC, mbc.name ASC
    `;

    const [checklistCount] = await sql`
      SELECT COUNT(*)::int AS count FROM checklists WHERE trip_id = ${id}
    `;

    return {
      success: true,
      status: 200,
      data: {
        ...trip,
        members,
        itineraries,
        transportations,
        budgetCategories,
        totalChecklists: checklistCount?.count || 0,
      },
    };
  } catch (err: any) {
    console.error("[Admin Trip Detail Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal memuat detail perjalanan.",
    };
  }
}

export async function getAdminActivityLogs(query: {
  page?: string | number;
  limit?: string | number;
  action?: string;
  entity_type?: string;
}): Promise<ServiceResult> {
  try {
    await maybeCleanupExpiredActivityLogs();

    const page = Math.max(1, parseInt(String(query.page || "1"), 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(String(query.limit || "20"), 10) || 20));
    const offset = (page - 1) * limit;
    const action = (query.action || "").trim();
    const entityType = (query.entity_type || "").trim();

    let actionCondition = sql``;
    if (action) {
      actionCondition = sql`AND action ILIKE ${'%' + action + '%'}`;
    }

    let entityCondition = sql``;
    if (entityType) {
      entityCondition = sql`AND entity_type = ${entityType}`;
    }

    const [totalRow] = await sql`
      SELECT COUNT(*)::int AS count
      FROM activity_logs
      WHERE 1=1 ${actionCondition} ${entityCondition}
    `;
    const total = totalRow?.count || 0;

    const logs = await sql`
      SELECT id, actor_id, actor_email, action, entity_type, entity_id, details, outcome, created_at
      FROM activity_logs
      WHERE 1=1 ${actionCondition} ${entityCondition}
      ORDER BY created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    return {
      success: true,
      status: 200,
      data: logs,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  } catch (err: any) {
    console.error("[Admin Activity Logs Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal memuat log aktivitas.",
    };
  }
}

