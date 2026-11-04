import { t, type Static } from "elysia";

export const updateProfileSchema = t.Object({
  name: t.String(),
});

export type UpdateProfileInput = Static<typeof updateProfileSchema>;

export const uploadAvatarSchema = t.Object({
  file: t.File(),
});

export type UploadAvatarInput = Static<typeof uploadAvatarSchema>;

export const changePasswordSchema = t.Object({
  currentPassword: t.String(),
  newPassword: t.String(),
  confirmPassword: t.String(),
});

export type ChangePasswordInput = Static<typeof changePasswordSchema>;

