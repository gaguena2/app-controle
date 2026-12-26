import { AppDataSource } from "../config/data-source.js";
import { User } from "../entities/User.js";

export const userRepository = AppDataSource.getRepository(User).extend({
  /** passwordHash is left out of every other query. */
  findWithPassword(where: { id: string } | { username: string }) {
    return this.createQueryBuilder("user").addSelect("user.passwordHash").where(where).getOne();
  },
});
