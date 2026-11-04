import { t, type Static } from "elysia";

export const createBudgetCategorySchema = t.Object({
  master_budget_category_id: t.Optional(t.Nullable(t.Any())),
  name: t.Optional(t.String()),
  category_name: t.Optional(t.String()),
  allocated_amount: t.Any(),
  notes: t.Optional(t.Nullable(t.String())),
});

export type CreateBudgetCategoryInput = Static<typeof createBudgetCategorySchema>;

export const updateBudgetCategorySchema = t.Object({
  master_budget_category_id: t.Optional(t.Nullable(t.Any())),
  name: t.Optional(t.String()),
  category_name: t.Optional(t.String()),
  allocated_amount: t.Optional(t.Any()),
  notes: t.Optional(t.Nullable(t.String())),
});

export type UpdateBudgetCategoryInput = Static<typeof updateBudgetCategorySchema>;

