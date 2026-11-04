import { sql } from "../config/database";

export interface LogActivityParams {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  details?: any;
  outcome?: "success" | "failure";
}

export async function logActivity(params: LogActivityParams) {
  try {
    await sql`
      INSERT INTO activity_logs (actor_id, actor_email, action, entity_type, entity_id, details, outcome, created_at)
      VALUES (
        ${params.actorId || null},
        ${params.actorEmail || null},
        ${params.action},
        ${params.entityType || null},
        ${params.entityId || null},
        ${params.details ? JSON.stringify(params.details) : null},
        ${params.outcome || 'success'},
        NOW()
      )
    `;
  } catch (err) {
    console.error("[ActivityLog Error]", err);
  }
}

