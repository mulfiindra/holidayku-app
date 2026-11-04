import { t, type Static } from "elysia";

export const createMasterBudgetCategorySchema = t.Object({
  name: t.String(),
  description: t.Optional(t.Union([t.String(), t.Null()])),
  sort_order: t.Optional(t.Any()),
});

export type CreateMasterBudgetCategoryInput = Static<typeof createMasterBudgetCategorySchema>;

export const updateMasterBudgetCategorySchema = t.Object({
  name: t.Optional(t.String()),
  description: t.Optional(t.Union([t.String(), t.Null()])),
  is_active: t.Optional(t.Boolean()),
  sort_order: t.Optional(t.Any()),
});

export type UpdateMasterBudgetCategoryInput = Static<typeof updateMasterBudgetCategorySchema>;

export const createMasterTransportationTypeSchema = t.Object({
  name: t.String(),
  icon: t.Optional(t.String()),
  sort_order: t.Optional(t.Any()),
});

export type CreateMasterTransportationTypeInput = Static<typeof createMasterTransportationTypeSchema>;

export const updateMasterTransportationTypeSchema = t.Object({
  name: t.Optional(t.String()),
  icon: t.Optional(t.String()),
  is_active: t.Optional(t.Boolean()),
  sort_order: t.Optional(t.Any()),
});

export type UpdateMasterTransportationTypeInput = Static<typeof updateMasterTransportationTypeSchema>;

