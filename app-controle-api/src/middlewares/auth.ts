import type { NextFunction, Request, Response } from "express";
import type { User } from "../entities/User.js";
import { AppError, UnauthorizedError } from "../errors/AppError.js";
import { authService } from "../services/authService.js";

declare global {
  namespace Express {
    interface Request {
      user: User; // set by `authenticate`, on every protected route
    }
  }
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  if (scheme.toLowerCase() !== "bearer" || !token) throw new UnauthorizedError("Token not provided");
  req.user = await authService.authenticate(token);
  next();
}

export function requirePasswordChanged(req: Request, _res: Response, next: NextFunction) {
  if (req.user.mustChangePassword) {
    throw new AppError("Password change required", 403, "PASSWORD_CHANGE_REQUIRED");
  }
  next();
}
