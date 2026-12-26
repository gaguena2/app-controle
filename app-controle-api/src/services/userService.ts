import { Like } from "typeorm";
import type { User } from "../entities/User.js";
import { AppError, ConflictError, NotFoundError } from "../errors/AppError.js";
import { userRepository } from "../repositories/userRepository.js";
import { hashPassword } from "../utils/password.js";
import type { ListClientsQuery } from "../validators/clientSchemas.js";
import type { CreateUserInput, UpdateUserInput } from "../validators/userSchemas.js";

/** What the API exposes: no password hash nor token version. */
export function toPublicUser(user: User) {
  const { id, name, username, mustChangePassword, active, createdAt, updatedAt } = user;
  return { id, name, username, mustChangePassword, active, createdAt, updatedAt };
}

async function ensureUnique(username: string | undefined, ignoreId?: string) {
  if (!username) return;
  const found = await userRepository.findOneBy({ username });
  if (found && found.id !== ignoreId) throw new ConflictError("Username already in use");
}

async function getUser(id: string) {
  const user = await userRepository.findOneBy({ id });
  if (!user) throw new NotFoundError("User not found");
  return user;
}

export const userService = {
  async list({ page, limit, search }: ListClientsQuery) {
    const [data, total] = await userRepository.findAndCount({
      where: search ? [{ name: Like(`%${search}%`) }, { username: Like(`%${search}%`) }] : undefined,
      order: { name: "ASC" },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { data: data.map(toPublicUser), meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async findById(id: string) {
    return toPublicUser(await getUser(id));
  },

  async create({ password, ...data }: CreateUserInput) {
    await ensureUnique(data.username);
    const { id } = await userRepository.save(
      userRepository.create({ ...data, passwordHash: await hashPassword(password), mustChangePassword: true }),
    );
    return this.findById(id);
  },

  async update(id: string, { password, ...data }: UpdateUserInput, currentUserId: string) {
    const user = await getUser(id);
    // These two also guarantee that someone can always log in
    if (id === currentUserId && data.active === false) throw new AppError("You cannot deactivate your own user");
    if (id === currentUserId && password) throw new AppError("Use the change password route for your own user");
    await ensureUnique(data.username, id);

    userRepository.merge(user, data);
    if (password) {
      user.passwordHash = await hashPassword(password);
      user.mustChangePassword = true;
      user.tokenVersion += 1;
    }
    await userRepository.save(user);
    return this.findById(id);
  },

  async remove(id: string, currentUserId: string) {
    if (id === currentUserId) throw new AppError("You cannot delete your own user");
    await userRepository.remove(await getUser(id));
  },
};
