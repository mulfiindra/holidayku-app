import { t, type Static } from "elysia";

export const createExpenseSchema = t.Object({
  description: t.Optional(t.String()),
  notes: t.Optional(t.String()),
  budget_category_id: t.Any(),
  amount: t.Any(),
  expense_date: t.Any(),
});

export type CreateExpenseInput = Static<typeof createExpenseSchema>;

export const updateExpenseSchema = t.Object({
  description: t.Optional(t.String()),
  notes: t.Optional(t.String()),
  budget_category_id: t.Optional(t.Any()),
  amount: t.Optional(t.Any()),
  expense_date: t.Optional(t.Any()),
});

export type UpdateExpenseInput = Static<typeof updateExpenseSchema>;

