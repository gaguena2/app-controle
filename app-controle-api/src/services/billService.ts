import { randomUUID } from "node:crypto";
import { access } from "node:fs/promises";
import { Between, In, IsNull, LessThan, Like, Not, type FindOptionsOrder, type FindOptionsWhere } from "typeorm";
import { Bill } from "../entities/Bill.js";
import { ConflictError, NotFoundError } from "../errors/AppError.js";
import { billRepository } from "../repositories/billRepository.js";
import { billStorage } from "../utils/billStorage.js";
import { readBoletos } from "../utils/boleto.js";
import { cleanDocument } from "../utils/document.js";
import { addDays, lastDateOf, today } from "../utils/dates.js";
import {
  createBillSchema,
  type CreateBillInput,
  type ListBillsQuery,
  type UpdateBillInput,
} from "../validators/billSchemas.js";
import { assertPdf } from "./invoiceService.js";

const lineInUse = () => new ConflictError("Boleto already registered", "DIGITABLE_LINE_IN_USE");

async function ensureUniqueLine(digitableLine: string | null | undefined, ignoreId?: string) {
  if (!digitableLine) return;
  const found = await billRepository.findOneBy({ digitableLine });
  if (found && found.id !== ignoreId) throw lineInUse();
}

function whereStatus(status: ListBillsQuery["status"]): FindOptionsWhere<Bill> {
  if (status === "open") return { paidDate: IsNull() };
  if (status === "overdue") return { paidDate: IsNull(), dueDate: LessThan(today()) };
  if (status === "paid") return { paidDate: Not(IsNull()) };
  return {};
}

async function totalOf(where: FindOptionsWhere<Bill>, column: "amount" | "paidAmount" = "amount") {
  const row = await billRepository
    .createQueryBuilder("bill")
    .select("COUNT(*)", "count")
    .addSelect(`SUM(bill.${column})`, "amount")
    .where(where)
    .getRawOne<{ count: string | number; amount: string | null }>();
  return { count: Number(row?.count ?? 0), amount: Number(row?.amount ?? 0) };
}

export const billService = {
  async list({ page, limit, search, status }: ListBillsQuery) {
    const base = whereStatus(status);
    const document = cleanDocument(search ?? "");
    const order: FindOptionsOrder<Bill> =
      status === "paid" ? { paidDate: "DESC", id: "ASC" } : { dueDate: status === "all" ? "DESC" : "ASC", id: "ASC" };
    const [data, total] = await billRepository.findAndCount({
      where: search
        ? [
            { ...base, supplierName: Like(`%${search}%`) },
            { ...base, description: Like(`%${search}%`) },
            { ...base, documentNumber: Like(`%${search}%`) },
            ...(document ? [{ ...base, supplierDocument: Like(`%${document}%`) }] : []),
          ]
        : base,
      order,
      skip: (page - 1) * limit,
      take: limit,
    });
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async summary() {
    const now = today();
    const month = now.slice(0, 7);
    const [open, overdue, dueSoon, paidThisMonth] = await Promise.all([
      totalOf(whereStatus("open")),
      totalOf(whereStatus("overdue")),
      totalOf({ paidDate: IsNull(), dueDate: Between(now, addDays(now, 7)) }),
      totalOf({ paidDate: Between(`${month}-01`, lastDateOf(month)) }, "paidAmount"),
    ]);
    return { open, overdue, dueSoon, paidThisMonth };
  },

  async findById(id: string) {
    const bill = await billRepository.findOneBy({ id });
    if (!bill) throw new NotFoundError("Bill not found");
    return bill;
  },

  async create(data: CreateBillInput) {
    await ensureUniqueLine(data.digitableLine);
    const { id } = await billRepository.save(
      billRepository.create({ ...data, paidAmount: data.paidDate ? (data.paidAmount ?? data.amount) : null }),
    );
    return this.findById(id);
  },

  async update(id: string, data: UpdateBillInput) {
    const bill = await this.findById(id);
    await ensureUniqueLine(data.digitableLine, id);
    billRepository.merge(bill, data);
    bill.paidAmount = bill.paidDate ? (bill.paidAmount ?? bill.amount) : null;
    await billRepository.save(bill);
    return this.findById(id);
  },

  async remove(id: string) {
    await billRepository.delete((await this.findById(id)).id);
    await billStorage.remove(id);
  },

  async saveFile(id: string, fileName: string, content: unknown) {
    const bill = await this.findById(id);
    assertPdf(content);
    await billStorage.save(bill.id, content);
    await billRepository.update(bill.id, { fileName });
    return this.findById(id);
  },

  async filePath(id: string) {
    const bill = await this.findById(id);
    const file = billStorage.pathOf(bill.id);
    await access(file).catch(() => {
      throw new NotFoundError("Bill file not found on disk");
    });
    return file;
  },

  /**
   * Registers the boletos of a PDF: one, or several in a booklet. When something
   * required could not be read, nothing is saved and what was found is returned,
   * so the user can fill in the rest.
   */
  async import(fileName: string, content: unknown) {
    assertPdf(content);
    const boletos = await readBoletos(content);
    const lines = boletos.flatMap((b) => b.digitableLine ?? []);
    const registered = lines.length ? await billRepository.findBy({ digitableLine: In(lines) }) : [];
    const pending = boletos.filter((b) => !registered.some((bill) => bill.digitableLine === b.digitableLine));
    if (!pending.length) throw lineInUse();

    // The name last used for this document wins, so that a correction made by the user is kept
    const documents = [...new Set(pending.flatMap((b) => b.supplierDocument ?? []))];
    for (const supplierDocument of documents) {
      const known = await billRepository.findOne({ where: { supplierDocument }, order: { createdAt: "DESC" } });
      if (known) for (const b of pending) if (b.supplierDocument === supplierDocument) b.supplierName = known.supplierName;
    }

    const parsed = pending.map((b) => createBillSchema.safeParse(b));
    const ready = parsed.flatMap((p) => (p.success && p.data.digitableLine ? [p.data] : []));
    const skipped = boletos.length - pending.length; // already registered
    if (ready.length < pending.length) return { status: "incomplete" as const, data: pending, skipped };

    const bills = ready.map((data) => billRepository.create({ ...data, id: randomUUID(), fileName }));
    try {
      for (const bill of bills) await billStorage.save(bill.id, content);
      await billRepository.insert(bills); // a single statement: all or nothing
    } catch (err) {
      for (const bill of bills) await billStorage.remove(bill.id); // no file without a record
      throw err;
    }
    return { status: "created" as const, bills: await billRepository.findBy({ id: In(bills.map((b) => b.id)) }), skipped };
  },
};
