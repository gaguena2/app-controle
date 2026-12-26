import type { User } from "../entities/User.js";
import { AppError, UnauthorizedError } from "../errors/AppError.js";
import { userRepository } from "../repositories/userRepository.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { readToken, signToken } from "../utils/token.js";
import type { ChangePasswordInput, LoginInput } from "../validators/userSchemas.js";
import { toPublicUser } from "./userService.js";

// Checked when the username does not exist, so both cases take the same time
const dummyHash = hashPassword("dummy");

function session(user: User) {
  return { token: signToken(user), user: toPublicUser(user) };
}

export const authService = {
  async login({ username, password }: LoginInput) {
    const user = await userRepository.findWithPassword({ username });
    const matches = await verifyPassword(password, user?.passwordHash ?? (await dummyHash));
    if (!user || !matches || !user.active) throw new UnauthorizedError("Invalid username or password");
    return session(user);
  },

  /** The user is read on every request, so deactivating or deleting it takes effect at once. */
  async authenticate(token: string) {
    const payload = readToken(token);
    const user = payload && (await userRepository.findOneBy({ id: payload.userId }));
    if (!user || !user.active || user.tokenVersion !== payload.version) {
      throw new UnauthorizedError("Invalid or expired token");
    }
    return user;
  },

  async changePassword(id: string, { currentPassword, newPassword }: ChangePasswordInput) {
    const user = await userRepository.findWithPassword({ id });
    if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
      throw new AppError("Current password is incorrect", 400, "WRONG_PASSWORD");
    }
    if (currentPassword === newPassword) {
      throw new AppError("New password must be different from the current one", 400, "SAME_PASSWORD");
    }
    user.passwordHash = await hashPassword(newPassword);
    user.mustChangePassword = false;
    user.tokenVersion += 1; // logs out other devices; this one gets a new token
    await userRepository.save(user);
    return session(user);
  },
};
