import { t, type Static } from "elysia";

export const createChecklistSchema = t.Object({
  item: t.String(),
});

export type CreateChecklistInput = Static<typeof createChecklistSchema>;

export const updateChecklistSchema = t.Object({
  item: t.Optional(t.String()),
});

export type UpdateChecklistInput = Static<typeof updateChecklistSchema>;

