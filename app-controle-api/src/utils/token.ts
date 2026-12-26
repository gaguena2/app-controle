import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { User } from "../entities/User.js";

export function signToken(user: User) {
  return jwt.sign({ version: user.tokenVersion }, env.JWT_SECRET, {
    algorithm: "HS256",
    subject: user.id,
    expiresIn: env.JWT_EXPIRES_HOURS * 60 * 60,
  });
}

/** Returns null when the token is malformed, forged or expired. */
export function readToken(token: string) {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof payload === "string" || !payload.sub) return null;
    return { userId: payload.sub, version: payload.version as number };
  } catch {
    return null;
  }
}
