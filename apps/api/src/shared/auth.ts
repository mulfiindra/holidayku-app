import { randomBytes } from "crypto";
import { sql } from "../config/database";
import { SESSION_TTL_MS, MEMBER_SESSION_TTL_MS } from "../config/env";

// ── In-Memory Session Store ──────────────────────────────────────────────────
// Session store with token-based lookup, cryptographic IDs, and 7-day expiration.
export interface SessionData {
  userId: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  role: "user" | "app_admin";
  createdAt: number;
  expiresAt: number;
}

export const sessions = new Map<string, SessionData>();

// In-Memory cache of blocked user IDs for O(1) synchronous validation on every authenticated request
export const blockedUserIds = new Set<string>();

// Asynchronously load blocked users into memory cache on API startup
(async () => {
  try {
    const blockedRows = await sql`SELECT id FROM users WHERE is_blocked = true`;
    for (const row of blockedRows) {
      blockedUserIds.add(row.id);
    }
    if (blockedUserIds.size > 0) {
      console.log(`[Auth] Loaded ${blockedUserIds.size} blocked user(s) into memory cache.`);
    }
  } catch (err) {
    console.error("[Auth] Error loading blocked users cache:", err);
  }
})();

export function createSession(user: {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  role?: string;
}): { token: string; session: SessionData } {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  const session: SessionData = {
    userId: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl || null,
    role: user.role === "app_admin" ? "app_admin" : "user",
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  };
  sessions.set(token, session);
  return { token, session };
}

// ── Role Authorization Guard for Application Admin ─────────────────────────
export function requireAppAdmin(
  headers: Record<string, string | undefined>,
  set: any
): SessionData | null {
  const token = extractToken(headers);
  const session = getSession(token);
  if (!session) {
    set.status = 401;
    return null;
  }
  if (session.role !== "app_admin") {
    set.status = 403;
    return null;
  }
  return session;
}

export function getSession(token: string | undefined): SessionData | null {
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;

  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return null;
  }

  // Enforce block status validation on every authenticated request
  if (blockedUserIds.has(session.userId)) {
    sessions.delete(token);
    return null;
  }

  return session;
}

export function destroySession(token: string | undefined): boolean {
  if (!token) return false;
  return sessions.delete(token);
}

// Invalidate all active sessions for this user (e.g. upon user block)
export function revokeAllSessions(userId: string): void {
  for (const [token, session] of sessions.entries()) {
    if (session.userId === userId) {
      sessions.delete(token);
    }
  }
}

// Invalidate other active sessions for this user (e.g. upon password change)
export function revokeOtherSessions(userId: string, currentToken: string): void {
  for (const [token, session] of sessions.entries()) {
    if (session.userId === userId && token !== currentToken) {
      sessions.delete(token);
    }
  }
}

// Helper to extract session token from Authorization header or Cookie
export function extractToken(headers: Record<string, string | undefined>): string | undefined {
  const authHeader = headers["authorization"];
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.substring(7).trim();
  }

  const cookieHeader = headers["cookie"];
  if (cookieHeader) {
    const match = cookieHeader.match(/holidayku_session=([^;]+)/);
    if (match) return decodeURIComponent(match[1]);
  }

  return undefined;
}

// ── In-Memory Member Session Store ───────────────────────────────────────────
export interface MemberSessionData {
  memberId: string;
  tripId: string;
  name: string;
  memberCode: string;
  role: string;
  createdAt: number;
  expiresAt: number;
}

export const memberSessions = new Map<string, MemberSessionData>();

export function createMemberSession(member: {
  id: string;
  tripId: string;
  name: string;
  memberCode: string;
  role: string;
}): { token: string; session: MemberSessionData } {
  const token = `mem_${randomBytes(32).toString("hex")}`;
  const now = Date.now();
  const session: MemberSessionData = {
    memberId: member.id,
    tripId: member.tripId,
    name: member.name,
    memberCode: member.memberCode,
    role: member.role,
    createdAt: now,
    expiresAt: now + MEMBER_SESSION_TTL_MS,
  };
  memberSessions.set(token, session);
  return { token, session };
}

export function getMemberSession(token: string | undefined): MemberSessionData | null {
  if (!token) return null;
  const session = memberSessions.get(token);
  if (!session) return null;

  if (Date.now() > session.expiresAt) {
    memberSessions.delete(token);
    return null;
  }
  return session;
}

export function destroyMemberSession(token: string | undefined): boolean {
  if (!token) return false;
  return memberSessions.delete(token);
}

export function extractMemberToken(headers: Record<string, string | undefined>): string | undefined {
  const authHeader = headers["authorization"];
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const candidate = authHeader.substring(7).trim();
    if (candidate.startsWith("mem_")) return candidate;
  }

  const customHeader = headers["x-member-token"];
  if (customHeader && customHeader.trim().startsWith("mem_")) {
    return customHeader.trim();
  }

  const cookieHeader = headers["cookie"];
  if (cookieHeader) {
    const match = cookieHeader.match(/holidayku_member_session=([^;]+)/);
    if (match) return decodeURIComponent(match[1]);
  }

  return undefined;
}

// Helper to resolve either a Member session or an Admin user mapped to a participant on a trip
export async function resolveParticipantSession(
  headers: Record<string, string | undefined>,
  explicitTripId?: string
): Promise<MemberSessionData | null> {
  const tripIdCandidate = explicitTripId || headers["x-trip-id"] || headers["x-holidayku-trip-id"];

  // 1. If explicitTripId or trip header is present, check if caller is an Admin for this trip
  const adminToken = extractToken(headers);
  const adminSession = getSession(adminToken);
  if (adminSession && tripIdCandidate) {
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (uuidRegex.test(tripIdCandidate)) {
      try {
        const adminMembers = await sql`
          SELECT tm.id, tm.trip_id, tm.name, tm.member_code, tm.role, tm.status
          FROM trip_members tm
          JOIN trips t ON t.id = tm.trip_id
          WHERE tm.trip_id = ${tripIdCandidate} 
            AND tm.user_id = ${adminSession.userId} 
            AND t.user_id = ${adminSession.userId}
            AND tm.role = 'admin'
            AND tm.status = 'active'
          LIMIT 1
        `;

        if (adminMembers.length > 0) {
          const m = adminMembers[0];
          return {
            memberId: m.id,
            tripId: m.trip_id,
            name: m.name || adminSession.name,
            memberCode: m.member_code,
            role: m.role || "admin",
            createdAt: Date.now(),
            expiresAt: adminSession.expiresAt,
          };
        }
      } catch (err) {
        console.error("[resolveParticipantSession Admin Error]", err);
      }
    }
  }

  // 2. Try regular member session (strictly bound to member's own trip)
  const memberToken = extractMemberToken(headers);
  const memberSession = getMemberSession(memberToken);
  if (memberSession) {
    return memberSession;
  }

  return null;
}

// Cryptographically secure, unique member code generator
export async function generateUniqueMemberCode(dbOrTx: any): Promise<string> {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 10; attempt++) {
    const bytes = randomBytes(6);
    let code = "MEM-";
    for (let i = 0; i < 6; i++) {
      code += chars[bytes[i] % chars.length];
    }
    const [existing] = await dbOrTx`
      SELECT id FROM trip_members WHERE member_code = ${code} LIMIT 1
    `;
    if (!existing) return code;
  }
  return `MEM-${randomBytes(4).toString("hex").toUpperCase()}`;
}

