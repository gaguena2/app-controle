import type { Request, Response } from "express";
import { authService } from "../services/authService.js";
import { toPublicUser } from "../services/userService.js";
import { changePasswordSchema, loginSchema } from "../validators/userSchemas.js";

export const authController = {
  async login(req: Request, res: Response) {
    res.json(await authService.login(loginSchema.parse(req.body)));
  },

  me(req: Request, res: Response) {
    res.json(toPublicUser(req.user));
  },

  async changePassword(req: Request, res: Response) {
    res.json(await authService.changePassword(req.user.id, changePasswordSchema.parse(req.body)));
  },
};
