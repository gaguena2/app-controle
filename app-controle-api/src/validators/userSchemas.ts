import { z } from "zod";

const newPassword = z.string().min(8).max(200);

export const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1).max(50),
  password: z.string().min(1).max(200),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword,
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(150),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._-]{3,50}$/, "Use 3 to 50 letters, numbers, dots, hyphens or underscores"),
  password: newPassword, // temporary: the user must change it on first access
  active: z.boolean().optional(),
});

export const updateUserSchema = createUserSchema.partial();

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
