import { t, type Static } from "elysia";

export const blockUserSchema = t.Optional(
  t.Object({
    reason: t.Optional(t.String()),
  })
);

export type BlockUserInput = Static<typeof blockUserSchema>;

export const updateSettingsSchema = t.Object({
  settings: t.Record(t.String(), t.Any()),
});

export type UpdateSettingsInput = Static<typeof updateSettingsSchema>;
