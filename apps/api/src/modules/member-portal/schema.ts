import { t, type Static } from "elysia";

export const memberAuthSchema = t.Object({
  code: t.String(),
});

export type MemberAuthInput = Static<typeof memberAuthSchema>;

export const memberCreateChecklistSchema = t.Object({
  item: t.String(),
  is_completed: t.Optional(t.Boolean()),
  trip_id: t.Optional(t.String()),
  tripId: t.Optional(t.String()),
});

export type MemberCreateChecklistInput = Static<typeof memberCreateChecklistSchema>;

export const memberUpdateChecklistSchema = t.Object({
  item: t.Optional(t.String()),
  is_completed: t.Optional(t.Boolean()),
  trip_id: t.Optional(t.String()),
  tripId: t.Optional(t.String()),
});

export type MemberUpdateChecklistInput = Static<typeof memberUpdateChecklistSchema>;

export const memberExpenseSchema = t.Object({
  description: t.Optional(t.String()),
  notes: t.Optional(t.String()),
  budget_category_id: t.Optional(t.Any()),
  amount: t.Any(),
  expense_date: t.Any(),
  trip_id: t.Optional(t.String()),
  tripId: t.Optional(t.String()),
});

export type MemberExpenseInput = Static<typeof memberExpenseSchema>;

export const memberUpdateExpenseSchema = t.Object({
  description: t.Optional(t.String()),
  notes: t.Optional(t.String()),
  budget_category_id: t.Optional(t.Any()),
  amount: t.Optional(t.Any()),
  expense_date: t.Optional(t.Any()),
  trip_id: t.Optional(t.String()),
  tripId: t.Optional(t.String()),
});

export type MemberUpdateExpenseInput = Static<typeof memberUpdateExpenseSchema>;

