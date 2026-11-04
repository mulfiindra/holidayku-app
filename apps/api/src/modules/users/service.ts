import bcrypt from "bcryptjs";
import path from "path";
import fs from "fs";
import { randomBytes } from "crypto";
import { sql } from "../../config/database";
import { UPLOAD_DIR } from "../../config/env";
import { revokeOtherSessions } from "../../shared/auth";
import type { ChangePasswordInput } from "./schema";

export interface ServiceResult<T = any> {
  success: boolean;
  status: number;
  message: string;
  data?: T;
}

export function getAvatarFilePath(filename: string): string | null {
  const safeFilename = path.basename(filename);
  const filePath = path.join(UPLOAD_DIR, safeFilename);

  if (!fs.existsSync(filePath)) {
    return null;
  }
  return filePath;
}

export async function getUserProfile(userId: string): Promise<ServiceResult> {
  const [user] = await sql`
    SELECT id, name, email, avatar_url, created_at, updated_at
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  `;

  if (!user) {
    return {
      success: false,
      status: 404,
      message: "Pengguna tidak ditemukan.",
    };
  }

  return {
    success: true,
    status: 200,
    message: "Profil pengguna berhasil dimuat.",
    data: {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatar_url || null,
      createdAt: user.created_at,
      updatedAt: user.updated_at,
    },
  };
}

export async function updateUserProfile(userId: string, name: string): Promise<ServiceResult> {
  const trimmedName = name ? name.trim() : "";

  if (!trimmedName) {
    return {
      success: false,
      status: 400,
      message: "Nama lengkap wajib diisi.",
    };
  }

  if (trimmedName.length < 2 || trimmedName.length > 100) {
    return {
      success: false,
      status: 400,
      message: "Nama lengkap harus memiliki panjang 2 hingga 100 karakter.",
    };
  }

  const [updatedUser] = await sql`
    UPDATE users
    SET name = ${trimmedName}, updated_at = NOW()
    WHERE id = ${userId}
    RETURNING id, name, email, avatar_url, created_at, updated_at
  `;

  return {
    success: true,
    status: 200,
    message: "Nama lengkap berhasil diperbarui.",
    data: {
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        avatarUrl: updatedUser.avatar_url || null,
        createdAt: updatedUser.created_at,
        updatedAt: updatedUser.updated_at,
      },
    },
  };
}

export async function uploadUserAvatar(userId: string, file: File | undefined): Promise<ServiceResult> {
  if (!file) {
    return {
      success: false,
      status: 400,
      message: "File gambar profil wajib disertakan.",
    };
  }

  // 2 MB size limit
  const MAX_SIZE = 2 * 1024 * 1024;
  if (file.size > MAX_SIZE) {
    return {
      success: false,
      status: 400,
      message: "Ukuran file terlalu besar. Maksimum ukuran file adalah 2 MB.",
    };
  }

  // Inspect binary magic bytes
  const arrayBuffer = await file.arrayBuffer();
  const uint8 = new Uint8Array(arrayBuffer);

  let ext: string | null = null;
  // JPEG: FF D8 FF
  if (uint8.length >= 3 && uint8[0] === 0xff && uint8[1] === 0xd8 && uint8[2] === 0xff) {
    ext = "jpg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  else if (
    uint8.length >= 8 &&
    uint8[0] === 0x89 &&
    uint8[1] === 0x50 &&
    uint8[2] === 0x4e &&
    uint8[3] === 0x47 &&
    uint8[4] === 0x0d &&
    uint8[5] === 0x0a &&
    uint8[6] === 0x1a &&
    uint8[7] === 0x0a
  ) {
    ext = "png";
  }
  // WebP: RIFF (bytes 0-3) + WEBP (bytes 8-11)
  else if (
    uint8.length >= 12 &&
    uint8[0] === 0x52 &&
    uint8[1] === 0x49 &&
    uint8[2] === 0x46 &&
    uint8[3] === 0x46 &&
    uint8[8] === 0x57 &&
    uint8[9] === 0x45 &&
    uint8[10] === 0x42 &&
    uint8[11] === 0x50
  ) {
    ext = "webp";
  }

  if (!ext) {
    return {
      success: false,
      status: 400,
      message: "Format file tidak didukung. Harap unggah file foto asli bertipe JPEG, PNG, atau WebP.",
    };
  }

  // Generate safe random filename
  const safeFilename = `avatar-${userId}-${Date.now()}-${randomBytes(4).toString("hex")}.${ext}`;
  const filePath = path.join(UPLOAD_DIR, safeFilename);

  // Write file to uploads directory
  await Bun.write(filePath, arrayBuffer);

  // Query old avatar url to remove previous file cleanly
  const [currentUser] = await sql`
    SELECT avatar_url
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  `;

  const avatarUrl = `/uploads/avatars/${safeFilename}`;

  // Update database record
  await sql`
    UPDATE users
    SET avatar_url = ${avatarUrl}, updated_at = NOW()
    WHERE id = ${userId}
  `;

  // Clean up previous uploaded avatar file safely
  if (currentUser?.avatar_url && currentUser.avatar_url.startsWith("/uploads/avatars/")) {
    try {
      const oldFile = path.basename(currentUser.avatar_url);
      const oldFilePath = path.join(UPLOAD_DIR, oldFile);
      if (fs.existsSync(oldFilePath) && oldFilePath !== filePath) {
        fs.unlinkSync(oldFilePath);
      }
    } catch (cleanupErr) {
      console.warn("[Avatar Cleanup Warning]", cleanupErr);
    }
  }

  return {
    success: true,
    status: 200,
    message: "Foto profil berhasil diperbarui.",
    data: { avatarUrl },
  };
}

export async function deleteUserAvatar(userId: string): Promise<ServiceResult> {
  const [currentUser] = await sql`
    SELECT avatar_url
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  `;

  // Reset avatar_url in database
  await sql`
    UPDATE users
    SET avatar_url = NULL, updated_at = NOW()
    WHERE id = ${userId}
  `;

  // Clean up file if present
  if (currentUser?.avatar_url && currentUser.avatar_url.startsWith("/uploads/avatars/")) {
    try {
      const oldFile = path.basename(currentUser.avatar_url);
      const oldFilePath = path.join(UPLOAD_DIR, oldFile);
      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
      }
    } catch (cleanupErr) {
      console.warn("[Avatar Delete Cleanup Warning]", cleanupErr);
    }
  }

  return {
    success: true,
    status: 200,
    message: "Foto profil berhasil dihapus.",
  };
}

export async function changeUserPassword(
  userId: string,
  currentToken: string | undefined,
  input: ChangePasswordInput
): Promise<ServiceResult> {
  const { currentPassword, newPassword, confirmPassword } = input;

  if (!currentPassword || !newPassword || !confirmPassword) {
    return {
      success: false,
      status: 400,
      message: "Semua kolom kata sandi wajib diisi.",
    };
  }

  if (newPassword !== confirmPassword) {
    return {
      success: false,
      status: 400,
      message: "Konfirmasi kata sandi baru tidak cocok.",
    };
  }

  if (newPassword.length < 8) {
    return {
      success: false,
      status: 400,
      message: "Kata sandi baru minimal 8 karakter.",
    };
  }

  if (newPassword.length > 128) {
    return {
      success: false,
      status: 400,
      message: "Kata sandi baru maksimal 128 karakter.",
    };
  }

  const [user] = await sql`
    SELECT password
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  `;

  if (!user) {
    return {
      success: false,
      status: 404,
      message: "Pengguna tidak ditemukan.",
    };
  }

  const isCurrentValid = bcrypt.compareSync(currentPassword, user.password);
  if (!isCurrentValid) {
    return {
      success: false,
      status: 400,
      message: "Kata sandi saat ini salah.",
    };
  }

  // Hash new password using same cost factor (10)
  const hashedPassword = bcrypt.hashSync(newPassword, 10);

  await sql`
    UPDATE users
    SET password = ${hashedPassword}, updated_at = NOW()
    WHERE id = ${userId}
  `;

  // Invalidate all other active sessions for this user, while keeping current session
  if (currentToken) {
    revokeOtherSessions(userId, currentToken);
  }

  return {
    success: true,
    status: 200,
    message: "Kata sandi berhasil diubah.",
  };
}

