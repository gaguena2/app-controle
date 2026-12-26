import { In, Like } from "typeorm";
import { addressRepository } from "../repositories/addressRepository.js";
import { clientRepository } from "../repositories/clientRepository.js";
import type { Client } from "../entities/Client.js";
import { AppError, ConflictError, NotFoundError } from "../errors/AppError.js";
import type {
  CreateClientInput,
  ListClientsQuery,
  UpdateClientInput,
} from "../validators/clientSchemas.js";
import { saleRepository } from "../repositories/saleRepository.js";
import { invoiceStorage } from "../utils/invoiceStorage.js";
import { cleanDocument, formatDocument, personTypeOf } from "../utils/document.js";

async function ensureUnique(data: { email?: string | null; document?: string | null }, ignoreId?: string) {
  if (data.email) {
    const found = await clientRepository.findOneBy({ email: data.email });
    if (found && found.id !== ignoreId) throw new ConflictError("Email already in use");
  }
  if (data.document) {
    const found = await clientService.findByDocument(data.document);
    if (found && found.id !== ignoreId) throw new ConflictError("Document already in use");
  }
}

function sortAddresses(client: Client) {
  client.addresses.sort(
    (a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.createdAt.getTime() - b.createdAt.getTime(),
  );
  return client;
}

export const clientService = {
  async list({ page, limit, search }: ListClientsQuery) {
    const where = search
      ? [
          { name: Like(`%${search}%`) },
          { email: Like(`%${search}%`) },
          // Only when there are digits, so a name does not match letters of a CNPJ
          ...(/\d/.test(search) ? [{ document: Like(`%${cleanDocument(search)}%`) }] : []),
        ]
      : undefined;

    const [data, total] = await clientRepository.findAndCount({
      where,
      relations: { addresses: true },
      order: { name: "ASC" },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data: data.map(sortAddresses), meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async findById(id: string) {
    const client = await clientRepository.findOne({ where: { id }, relations: { addresses: true } });
    if (!client) throw new NotFoundError("Client not found");
    return sortAddresses(client);
  },

  /** Expects a clean document, but also finds the ones saved with punctuation. */
  findByDocument(document: string) {
    return clientRepository.findOneBy({ document: In([document, formatDocument(document)]) });
  },

  async create(input: CreateClientInput) {
    await ensureUnique(input);
    const client = clientRepository.create({
      ...input,
      // Ids are ignored here, otherwise another client's address could be taken over
      addresses: input.addresses?.map(({ id: _id, ...fields }) => fields) ?? [],
    });
    if (input.document) client.personType = personTypeOf(input.document);
    // save() is transactional: client and addresses are stored together or not at all
    const { id } = await clientRepository.save(client);
    return this.findById(id);
  },

  async update(id: string, input: UpdateClientInput) {
    const client = await this.findById(id);
    await ensureUnique(input, id);
    const { addresses, ...data } = input;
    clientRepository.merge(client, data);

    if (client.document) {
      const type = personTypeOf(client.document);
      if (data.personType && data.personType !== type) {
        throw new AppError("Document does not match person type");
      }
      client.personType = type;
    }

    // When sent, the list replaces the current one: addresses left out are deleted
    if (addresses) {
      const current = new Map(client.addresses.map((a) => [a.id, a]));
      client.addresses = addresses.map(({ id: addressId, ...fields }) => {
        if (!addressId) return addressRepository.create(fields);
        const existing = current.get(addressId);
        if (!existing) throw new AppError("Address does not belong to this client");
        current.delete(addressId); // also rejects the same id sent twice
        return addressRepository.merge(existing, fields);
      });
    }

    await clientRepository.save(client);
    return this.findById(id);
  },

  async remove(id: string) {
    const client = await this.findById(id);
    if (await saleRepository.existsBy({ client: { id: client.id } })) {
      throw new ConflictError("Client has sales", "CLIENT_HAS_SALES");
    }
    const { id: clientId } = client; // remove() clears the id
    await clientRepository.remove(client);
    await invoiceStorage.removeAll(clientId);
  },
};
