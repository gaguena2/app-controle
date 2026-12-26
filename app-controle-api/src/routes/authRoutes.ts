import { Router } from "express";
import { authController } from "../controllers/authController.js";
import { authenticate } from "../middlewares/auth.js";

export const authRoutes = Router();

authRoutes.post("/login", authController.login);
// Available even while the password change is pending
authRoutes.get("/me", authenticate, authController.me);
authRoutes.put("/password", authenticate, authController.changePassword);
