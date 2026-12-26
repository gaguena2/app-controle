import { randomUUID } from "node:crypto";
import { access, readFile } from "node:fs/promises";
import { AppError, NotFoundError } from "../errors/AppError.js";
import { invoiceRepository } from "../repositories/invoiceRepository.js";
import { readDanfse } from "../utils/danfse.js";
import { invoiceStorage } from "../utils/invoiceStorage.js";
import { clientService } from "./clientService.js";

async function getInvoice(clientId: string, id: string) {
  const invoice = await invoiceRepository.findOne({
    where: { id, client: { id: clientId } },
    relations: { client: true },
  });
  if (!invoice) throw new NotFoundError("Invoice not found");
  return invoice;
}

/** Checks the content, as the declared type and the extension can be anything. */
export function assertPdf(content: unknown): asserts content is Buffer {
  if (!Buffer.isBuffer(content) || content.subarray(0, 5).toString("latin1") !== "%PDF-") {
    throw new AppError("File is not a PDF", 400, "INVALID_PDF");
  }
}

export const invoiceService = {
  async list(clientId: string) {
    await clientService.findById(clientId);
    return invoiceRepository.find({ where: { client: { id: clientId } }, order: { createdAt: "DESC" } });
  },

  async create(clientId: string, fileName: string, content: unknown) {
    const client = await clientService.findById(clientId);
    assertPdf(content);

    const id = randomUUID();
    await invoiceStorage.save(client.id, id, content);
    try {
      await invoiceRepository.insert({ id, client: { id: client.id }, fileName, size: content.length });
    } catch (err) {
      await invoiceStorage.remove(client.id, id); // no file without a record
      throw err;
    }
    return invoiceRepository.findOneByOrFail({ id });
  },

  async filePath(clientId: string, id: string) {
    const invoice = await getInvoice(clientId, id);
    const file = invoiceStorage.pathOf(invoice.client.id, invoice.id);
    await access(file).catch(() => {
      throw new NotFoundError("Invoice file not found on disk");
    });
    return file;
  },

  /** Data printed on the NFS-e, to prefill a sale. */
  async readData(clientId: string, id: string) {
    return readDanfse(await readFile(await this.filePath(clientId, id)));
  },

  async remove(clientId: string, id: string) {
    const invoice = await getInvoice(clientId, id);
    const { id: invoiceId, client } = invoice;
    await invoiceRepository.delete(invoiceId);
    await invoiceStorage.remove(client.id, invoiceId);
  },
};
