import { sql } from "../../config/database";
import { logActivity } from "../../shared/activity-log";

export interface ServiceResult<T = any> {
  success: boolean;
  status: number;
  message?: string;
  data?: T;
  action?: string;
  [key: string]: any;
}

// ── Active Master Data for Users ──

export async function getActiveMasterTransportationTypes(): Promise<ServiceResult> {
  try {
    const types = await sql`
      SELECT id, name, icon, sort_order, is_active
      FROM master_transportation_types
      WHERE is_active = true
      ORDER BY sort_order ASC, name ASC
    `;

    return {
      success: true,
      status: 200,
      data: types,
    };
  } catch (err: any) {
    console.error("[Get Active Master Transportation Types Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal memuat daftar jenis transportasi master.",
    };
  }
}

export async function getActiveMasterBudgetCategories(): Promise<ServiceResult> {
  try {
    const categories = await sql`
      SELECT id, name, description, sort_order, is_active
      FROM master_budget_categories
      WHERE is_active = true
      ORDER BY sort_order ASC, name ASC
    `;

    return {
      success: true,
      status: 200,
      data: categories,
    };
  } catch (err: any) {
    console.error("[Get Active Master Budget Categories Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal memuat daftar kategori budget master.",
    };
  }
}

// ── Admin: Master Budget Categories ──

export async function getAdminMasterBudgetCategories(): Promise<ServiceResult> {
  try {
    const categories = await sql`
      SELECT
        mbc.id,
        mbc.name,
        mbc.description,
        mbc.is_active,
        mbc.sort_order,
        mbc.created_at,
        mbc.updated_at,
        (SELECT COUNT(*)::int FROM budget_categories bc WHERE bc.master_budget_category_id = mbc.id) AS usage_count
      FROM master_budget_categories mbc
      ORDER BY mbc.sort_order ASC, mbc.created_at ASC
    `;

    return {
      success: true,
      status: 200,
      data: categories,
    };
  } catch (err: any) {
    console.error("[Admin Master Budget Categories Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal memuat data master kategori budget.",
    };
  }
}

export async function createAdminMasterBudgetCategory(
  adminUserId: string,
  adminEmail: string,
  payload: Record<string, any>
): Promise<ServiceResult> {
  const name = payload.name ? String(payload.name).trim() : "";
  const description = payload.description ? String(payload.description).trim() : null;
  const sortOrder = parseInt(String(payload.sort_order || "0"), 10) || 0;

  if (!name || name.length < 2 || name.length > 100) {
    return {
      success: false,
      status: 400,
      message: "Nama kategori budget harus antara 2 hingga 100 karakter.",
    };
  }

  try {
    const [existing] = await sql`
      SELECT id FROM master_budget_categories WHERE LOWER(name) = ${name.toLowerCase()} LIMIT 1
    `;
    if (existing) {
      return {
        success: false,
        status: 409,
        message: "Kategori budget dengan nama tersebut sudah ada.",
      };
    }

    const [newCategory] = await sql`
      INSERT INTO master_budget_categories (name, description, sort_order, is_active, created_at, updated_at)
      VALUES (${name}, ${description}, ${sortOrder}, true, NOW(), NOW())
      RETURNING id, name, description, sort_order, is_active, created_at
    `;

    await logActivity({
      actorId: adminUserId,
      actorEmail: adminEmail,
      action: "create_master_budget_category",
      entityType: "master_budget_category",
      entityId: String(newCategory.id),
      details: { name: newCategory.name, description: newCategory.description },
    });

    return {
      success: true,
      status: 201,
      message: "Kategori budget master berhasil ditambahkan.",
      data: newCategory,
    };
  } catch (err: any) {
    console.error("[Create Master Budget Category Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal menambahkan kategori budget master.",
    };
  }
}

export async function updateAdminMasterBudgetCategory(
  adminUserId: string,
  adminEmail: string,
  id: string | number,
  payload: Record<string, any>
): Promise<ServiceResult> {
  const idInt = parseInt(String(id), 10);
  if (isNaN(idInt) || idInt <= 0) {
    return {
      success: false,
      status: 400,
      message: "ID kategori budget master tidak valid.",
    };
  }

  const name = payload.name !== undefined ? String(payload.name).trim() : undefined;
  const description = payload.description !== undefined ? (payload.description ? String(payload.description).trim() : null) : undefined;
  const isActive = payload.is_active !== undefined ? Boolean(payload.is_active) : undefined;
  const sortOrder = payload.sort_order !== undefined ? parseInt(String(payload.sort_order), 10) : undefined;

  try {
    const [existing] = await sql`
      SELECT id, name, description, is_active, sort_order
      FROM master_budget_categories
      WHERE id = ${idInt}
      LIMIT 1
    `;
    if (!existing) {
      return {
        success: false,
        status: 404,
        message: "Kategori budget master tidak ditemukan.",
      };
    }

    if (name !== undefined) {
      if (!name || name.length < 2 || name.length > 100) {
        return {
          success: false,
          status: 400,
          message: "Nama kategori budget harus antara 2 hingga 100 karakter.",
        };
      }

      // Check duplicate name on another category
      const [duplicate] = await sql`
        SELECT id FROM master_budget_categories
        WHERE LOWER(name) = ${name.toLowerCase()} AND id != ${idInt}
        LIMIT 1
      `;
      if (duplicate) {
        return {
          success: false,
          status: 409,
          message: "Kategori budget dengan nama tersebut sudah digunakan.",
        };
      }
    }

    const updatedName = name !== undefined ? name : existing.name;
    const updatedDesc = description !== undefined ? description : existing.description;
    const updatedActive = isActive !== undefined ? isActive : existing.is_active;
    const updatedSort = sortOrder !== undefined ? sortOrder : existing.sort_order;

    const [updated] = await sql`
      UPDATE master_budget_categories
      SET name = ${updatedName},
          description = ${updatedDesc},
          is_active = ${updatedActive},
          sort_order = ${updatedSort},
          updated_at = NOW()
      WHERE id = ${idInt}
      RETURNING id, name, description, is_active, sort_order, updated_at
    `;

    // Synchronize legacy text column in trip records so both remain consistent
    if (name !== undefined) {
      await sql`
        UPDATE budget_categories
        SET name = ${updatedName}
        WHERE master_budget_category_id = ${idInt}
      `;
    }

    await logActivity({
      actorId: adminUserId,
      actorEmail: adminEmail,
      action: "update_master_budget_category",
      entityType: "master_budget_category",
      entityId: String(idInt),
      details: { old: existing, new: updated },
    });

    return {
      success: true,
      status: 200,
      message: "Kategori budget master berhasil diperbarui.",
      data: updated,
    };
  } catch (err: any) {
    console.error("[Update Master Budget Category Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal memperbarui kategori budget master.",
    };
  }
}

export async function deleteAdminMasterBudgetCategory(
  adminUserId: string,
  adminEmail: string,
  id: string | number
): Promise<ServiceResult> {
  const idInt = parseInt(String(id), 10);
  if (isNaN(idInt) || idInt <= 0) {
    return {
      success: false,
      status: 400,
      message: "ID kategori budget master tidak valid.",
    };
  }

  try {
    const [category] = await sql`
      SELECT id, name FROM master_budget_categories WHERE id = ${idInt} LIMIT 1
    `;
    if (!category) {
      return {
        success: false,
        status: 404,
        message: "Kategori budget master tidak ditemukan.",
      };
    }

    // Check if any existing trips use this master category
    const [usage] = await sql`
      SELECT COUNT(*)::int AS count FROM budget_categories WHERE master_budget_category_id = ${idInt}
    `;
    const usageCount = usage?.count || 0;

    if (usageCount > 0) {
      // Safe deactivation: do NOT delete, mark inactive
      await sql`
        UPDATE master_budget_categories
        SET is_active = false, updated_at = NOW()
        WHERE id = ${idInt}
      `;

      await logActivity({
        actorId: adminUserId,
        actorEmail: adminEmail,
        action: "deactivate_master_budget_category",
        entityType: "master_budget_category",
        entityId: String(idInt),
        details: { name: category.name, reason: `Used by ${usageCount} trip budget categories` },
      });

      return {
        success: true,
        status: 200,
        action: "deactivated",
        message: `Kategori sedang digunakan oleh ${usageCount} perjalanan. Status dinonaktifkan agar tidak muncul pada template perjalanan baru tanpa menghapus data perjalanan yang sudah ada.`,
      };
    }

    // Safe to delete if not used in any trips
    await sql`DELETE FROM master_budget_categories WHERE id = ${idInt}`;

    await logActivity({
      actorId: adminUserId,
      actorEmail: adminEmail,
      action: "delete_master_budget_category",
      entityType: "master_budget_category",
      entityId: String(idInt),
      details: { name: category.name },
    });

    return {
      success: true,
      status: 200,
      action: "deleted",
      message: "Kategori budget master berhasil dihapus.",
    };
  } catch (err: any) {
    console.error("[Delete Master Budget Category Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal memproses penghapusan kategori budget master.",
    };
  }
}

// ── Admin: Master Transportation Types ──

export async function getAdminMasterTransportationTypes(): Promise<ServiceResult> {
  try {
    const types = await sql`
      SELECT
        mtt.id,
        mtt.name,
        mtt.icon,
        mtt.is_active,
        mtt.sort_order,
        mtt.created_at,
        mtt.updated_at,
        (SELECT COUNT(*)::int FROM transportations t WHERE t.master_transportation_type_id = mtt.id) AS usage_count
      FROM master_transportation_types mtt
      ORDER BY mtt.sort_order ASC, mtt.created_at ASC
    `;

    return {
      success: true,
      status: 200,
      data: types,
    };
  } catch (err: any) {
    console.error("[Admin Master Transportation Types Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal memuat data master jenis transportasi.",
    };
  }
}

export async function createAdminMasterTransportationType(
  adminUserId: string,
  adminEmail: string,
  payload: Record<string, any>
): Promise<ServiceResult> {
  const name = payload.name ? String(payload.name).trim() : "";
  const icon = payload.icon ? String(payload.icon).trim() : "Plane";
  const sortOrder = parseInt(String(payload.sort_order || "0"), 10) || 0;

  if (!name || name.length < 2 || name.length > 50) {
    return {
      success: false,
      status: 400,
      message: "Nama jenis transportasi harus antara 2 hingga 50 karakter.",
    };
  }

  try {
    const [existing] = await sql`
      SELECT id FROM master_transportation_types WHERE LOWER(name) = ${name.toLowerCase()} LIMIT 1
    `;
    if (existing) {
      return {
        success: false,
        status: 409,
        message: "Jenis transportasi dengan nama tersebut sudah ada.",
      };
    }

    const [newType] = await sql`
      INSERT INTO master_transportation_types (name, icon, sort_order, is_active, created_at, updated_at)
      VALUES (${name}, ${icon}, ${sortOrder}, true, NOW(), NOW())
      RETURNING id, name, icon, sort_order, is_active, created_at
    `;

    await logActivity({
      actorId: adminUserId,
      actorEmail: adminEmail,
      action: "create_master_transportation_type",
      entityType: "master_transportation_type",
      entityId: String(newType.id),
      details: { name: newType.name, icon: newType.icon },
    });

    return {
      success: true,
      status: 201,
      message: "Jenis transportasi master berhasil ditambahkan.",
      data: newType,
    };
  } catch (err: any) {
    console.error("[Create Master Transportation Type Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal menambahkan jenis transportasi master.",
    };
  }
}

export async function updateAdminMasterTransportationType(
  adminUserId: string,
  adminEmail: string,
  id: string | number,
  payload: Record<string, any>
): Promise<ServiceResult> {
  const idInt = parseInt(String(id), 10);
  if (isNaN(idInt) || idInt <= 0) {
    return {
      success: false,
      status: 400,
      message: "ID jenis transportasi master tidak valid.",
    };
  }

  const name = payload.name !== undefined ? String(payload.name).trim() : undefined;
  const icon = payload.icon !== undefined ? String(payload.icon).trim() : undefined;
  const isActive = payload.is_active !== undefined ? Boolean(payload.is_active) : undefined;
  const sortOrder = payload.sort_order !== undefined ? parseInt(String(payload.sort_order), 10) : undefined;

  try {
    const [existing] = await sql`
      SELECT id, name, icon, is_active, sort_order
      FROM master_transportation_types
      WHERE id = ${idInt}
      LIMIT 1
    `;
    if (!existing) {
      return {
        success: false,
        status: 404,
        message: "Jenis transportasi master tidak ditemukan.",
      };
    }

    if (name !== undefined) {
      if (!name || name.length < 2 || name.length > 50) {
        return {
          success: false,
          status: 400,
          message: "Nama jenis transportasi harus antara 2 hingga 50 karakter.",
        };
      }

      const [duplicate] = await sql`
        SELECT id FROM master_transportation_types
        WHERE LOWER(name) = ${name.toLowerCase()} AND id != ${idInt}
        LIMIT 1
      `;
      if (duplicate) {
        return {
          success: false,
          status: 409,
          message: "Jenis transportasi dengan nama tersebut sudah digunakan.",
        };
      }
    }

    const updatedName = name !== undefined ? name : existing.name;
    const updatedIcon = icon !== undefined ? icon : existing.icon;
    const updatedActive = isActive !== undefined ? isActive : existing.is_active;
    const updatedSort = sortOrder !== undefined ? sortOrder : existing.sort_order;

    const [updated] = await sql`
      UPDATE master_transportation_types
      SET name = ${updatedName},
          icon = ${updatedIcon},
          is_active = ${updatedActive},
          sort_order = ${updatedSort},
          updated_at = NOW()
      WHERE id = ${idInt}
      RETURNING id, name, icon, is_active, sort_order, updated_at
    `;

    // Synchronize legacy text column in trip records so both remain consistent
    if (name !== undefined) {
      await sql`
        UPDATE transportations
        SET type = ${updatedName}
        WHERE master_transportation_type_id = ${idInt}
      `;
    }

    await logActivity({
      actorId: adminUserId,
      actorEmail: adminEmail,
      action: "update_master_transportation_type",
      entityType: "master_transportation_type",
      entityId: String(idInt),
      details: { old: existing, new: updated },
    });

    return {
      success: true,
      status: 200,
      message: "Jenis transportasi master berhasil diperbarui.",
      data: updated,
    };
  } catch (err: any) {
    console.error("[Update Master Transportation Type Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal memperbarui jenis transportasi master.",
    };
  }
}

export async function deleteAdminMasterTransportationType(
  adminUserId: string,
  adminEmail: string,
  id: string | number
): Promise<ServiceResult> {
  const idInt = parseInt(String(id), 10);
  if (isNaN(idInt) || idInt <= 0) {
    return {
      success: false,
      status: 400,
      message: "ID jenis transportasi master tidak valid.",
    };
  }

  try {
    const [transportType] = await sql`
      SELECT id, name FROM master_transportation_types WHERE id = ${idInt} LIMIT 1
    `;
    if (!transportType) {
      return {
        success: false,
        status: 404,
        message: "Jenis transportasi master tidak ditemukan.",
      };
    }

    const [usage] = await sql`
      SELECT COUNT(*)::int AS count FROM transportations WHERE master_transportation_type_id = ${idInt}
    `;
    const usageCount = usage?.count || 0;

    if (usageCount > 0) {
      await sql`
        UPDATE master_transportation_types
        SET is_active = false, updated_at = NOW()
        WHERE id = ${idInt}
      `;

      await logActivity({
        actorId: adminUserId,
        actorEmail: adminEmail,
        action: "deactivate_master_transportation_type",
        entityType: "master_transportation_type",
        entityId: String(idInt),
        details: { name: transportType.name, reason: `Used by ${usageCount} trip transportations` },
      });

      return {
        success: true,
        status: 200,
        action: "deactivated",
        message: `Jenis transportasi sedang digunakan oleh ${usageCount} catatan perjalanan. Status dinonaktifkan tanpa menghapus riwayat perjalanan yang ada.`,
      };
    }

    await sql`DELETE FROM master_transportation_types WHERE id = ${idInt}`;

    await logActivity({
      actorId: adminUserId,
      actorEmail: adminEmail,
      action: "delete_master_transportation_type",
      entityType: "master_transportation_type",
      entityId: String(idInt),
      details: { name: transportType.name },
    });

    return {
      success: true,
      status: 200,
      action: "deleted",
      message: "Jenis transportasi master berhasil dihapus.",
    };
  } catch (err: any) {
    console.error("[Delete Master Transportation Type Error]", err);
    return {
      success: false,
      status: 500,
      message: "Gagal memproses penghapusan jenis transportasi master.",
    };
  }
}

