import { Like } from "typeorm";
import { clientRepository } from "../repositories/clientRepository.js";
import { ConflictError, NotFoundError } from "../errors/AppError.js";
import type {
  CreateClientInput,
  ListClientsQuery,
  UpdateClientInput,
} from "../validators/clientSchemas.js";

async function ensureUnique(data: { email?: string; document?: string | null }, ignoreId?: string) {
  if (data.email) {
    const found = await clientRepository.findOneBy({ email: data.email });
    if (found && found.id !== ignoreId) throw new ConflictError("Email already in use");
  }
  if (data.document) {
    const found = await clientRepository.findOneBy({ document: data.document });
    if (found && found.id !== ignoreId) throw new ConflictError("Document already in use");
  }
}

export const clientService = {
  async list({ page, limit, search }: ListClientsQuery) {
    const where = search
      ? [{ name: Like(`%${search}%`) }, { email: Like(`%${search}%`) }]
      : undefined;

    const [data, total] = await clientRepository.findAndCount({
      where,
      order: { name: "ASC" },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async findById(id: string) {
    const client = await clientRepository.findOneBy({ id });
    if (!client) throw new NotFoundError("Client not found");
    return client;
  },

  async create(input: CreateClientInput) {
    await ensureUnique(input);
    const client = clientRepository.create(input);
    return clientRepository.save(client);
  },

  async update(id: string, input: UpdateClientInput) {
    const client = await this.findById(id);
    await ensureUnique(input, id);
    clientRepository.merge(client, input);
    return clientRepository.save(client);
  },

  async remove(id: string) {
    const client = await this.findById(id);
    await clientRepository.remove(client);
  },
};
