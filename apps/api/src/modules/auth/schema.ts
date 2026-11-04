import { t, type Static } from "elysia";

export const registerSchema = t.Object({
  name: t.String(),
  email: t.String(),
  password: t.String(),
});

export type RegisterInput = Static<typeof registerSchema>;

export const loginSchema = t.Object({
  email: t.String(),
  password: t.String(),
});

export type LoginInput = Static<typeof loginSchema>;

