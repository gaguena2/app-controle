import { ConflictError, NotFoundError } from "../errors/AppError.js";
import { invoiceRepository } from "../repositories/invoiceRepository.js";
import { saleRepository } from "../repositories/saleRepository.js";
import type { CreateSaleInput, UpdateSaleInput } from "../validators/saleSchemas.js";
import { clientService } from "./clientService.js";

async function getSale(clientId: string, id: string) {
  const sale = await saleRepository.findOne({ where: { id, client: { id: clientId } }, relations: { invoice: true } });
  if (!sale) throw new NotFoundError("Sale not found");
  return sale;
}

export async function ensureUniqueKey(accessKey: string | null | undefined, ignoreId?: string) {
  if (!accessKey) return;
  const found = await saleRepository.findOneBy({ accessKey });
  if (found && found.id !== ignoreId) throw new ConflictError("Invoice already registered", "ACCESS_KEY_IN_USE");
}

/** The PDF must belong to the client and not be attached to another sale. */
async function findFreeInvoice(clientId: string, invoiceId: string, saleId?: string) {
  const invoice = await invoiceRepository.findOneBy({ id: invoiceId, client: { id: clientId } });
  if (!invoice) throw new NotFoundError("Invoice not found");
  const used = await saleRepository.findOneBy({ invoice: { id: invoice.id } });
  if (used && used.id !== saleId) throw new ConflictError("Invoice file belongs to another sale", "INVOICE_IN_USE");
  return invoice;
}

export const saleService = {
  async list(clientId: string) {
    await clientService.findById(clientId);
    return saleRepository.find({
      where: { client: { id: clientId } },
      relations: { invoice: true },
      order: { saleDate: "DESC", createdAt: "DESC" },
    });
  },

  async create(clientId: string, { invoiceId, ...data }: CreateSaleInput) {
    const client = await clientService.findById(clientId);
    await ensureUniqueKey(data.accessKey);
    const { id } = await saleRepository.save(
      saleRepository.create({
        ...data,
        netAmount: data.netAmount ?? data.amount,
        client: { id: client.id },
        invoice: invoiceId ? await findFreeInvoice(clientId, invoiceId) : null,
      }),
    );
    return getSale(clientId, id);
  },

  async update(clientId: string, id: string, { invoiceId, ...data }: UpdateSaleInput) {
    const sale = await getSale(clientId, id);
    await ensureUniqueKey(data.accessKey, sale.id);
    saleRepository.merge(sale, data);
    if (invoiceId !== undefined) {
      sale.invoice = invoiceId ? await findFreeInvoice(clientId, invoiceId, sale.id) : null;
    }
    await saleRepository.save(sale);
    return getSale(clientId, id);
  },

  /** The PDF is kept with the client. */
  async remove(clientId: string, id: string) {
    await saleRepository.remove(await getSale(clientId, id));
  },
};
