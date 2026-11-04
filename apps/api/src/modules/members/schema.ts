import { t, type Static } from "elysia";

export const addMemberSchema = t.Object({
  name: t.String(),
});

export type AddMemberInput = Static<typeof addMemberSchema>;

export const updateMemberSchema = t.Object({
  name: t.Optional(t.String()),
  status: t.Optional(t.String()),
});

export type UpdateMemberInput = Static<typeof updateMemberSchema>;

