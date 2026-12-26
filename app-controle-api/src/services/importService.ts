import { randomUUID } from "node:crypto";
import { AppDataSource } from "../config/data-source.js";
import { Client } from "../entities/Client.js";
import { Invoice } from "../entities/Invoice.js";
import { Sale } from "../entities/Sale.js";
import { clientRepository } from "../repositories/clientRepository.js";
import { readDanfse } from "../utils/danfse.js";
import { personTypeOf } from "../utils/document.js";
import { invoiceStorage } from "../utils/invoiceStorage.js";
import { createClientSchema } from "../validators/clientSchemas.js";
import { createSaleSchema } from "../validators/saleSchemas.js";
import { clientService } from "./clientService.js";
import { assertPdf } from "./invoiceService.js";
import { ensureUniqueKey } from "./saleService.js";

/**
 * Registers a sale straight from the NFS-e: finds the client by document, or
 * creates it, and stores the sale with the PDF. When something required could
 * not be read, nothing is saved and what was found is returned, so the user can
 * fill in the rest.
 */
export async function importInvoice(fileName: string, content: unknown) {
  assertPdf(content);
  const data = await readDanfse(content);
  await ensureUniqueKey(data.accessKey);

  const { customer, ...saleData } = data;
  const existing = customer?.document ? await clientService.findByDocument(customer.document) : null;
  const incomplete = {
    status: "incomplete" as const,
    data,
    client: existing && { id: existing.id, name: existing.name },
  };

  const sale = createSaleSchema.safeParse({ ...saleData, netAmount: saleData.netAmount ?? undefined });
  if (!sale.success || !sale.data.accessKey) return incomplete;

  let newClient: Client | null = null;
  let emailInUse = false;
  if (!existing) {
    const parsed = createClientSchema.safeParse({ ...customer, addresses: [customer?.address] });
    if (!parsed.success || !parsed.data.document) return incomplete;
    const { addresses, email, ...fields } = parsed.data;
    // Common with accountants, who use their own e-mail for several clients
    emailInUse = !!email && (await clientRepository.existsBy({ email }));
    newClient = clientRepository.create({
      ...fields,
      email: emailInUse ? null : email,
      personType: personTypeOf(parsed.data.document),
      addresses: addresses?.map(({ id: _id, ...address }) => address),
    });
  }

  const invoiceId = randomUUID();
  let clientId = existing?.id;
  try {
    // All or nothing: client, invoice, file and sale
    return await AppDataSource.transaction(async (manager) => {
      const client = existing ?? (await manager.save(Client, newClient!));
      clientId = client.id;
      await invoiceStorage.save(client.id, invoiceId, content);
      await manager.insert(Invoice, { id: invoiceId, client: { id: client.id }, fileName, size: content.length });
      const { invoiceId: _none, ...fields } = sale.data;
      const saved = await manager.save(
        Sale,
        manager.create(Sale, {
          ...fields,
          netAmount: fields.netAmount ?? fields.amount,
          client: { id: client.id },
          invoice: { id: invoiceId },
        }),
      );
      return {
        status: "created" as const,
        client: { id: client.id, name: client.name },
        clientCreated: !existing,
        emailInUse,
        sale: { id: saved.id, amount: saved.amount, invoiceNumber: saved.invoiceNumber },
      };
    });
  } catch (err) {
    if (clientId) await (existing ? invoiceStorage.remove(clientId, invoiceId) : invoiceStorage.removeAll(clientId));
    throw err;
  }
}
