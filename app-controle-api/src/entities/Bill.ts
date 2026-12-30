import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

// Drivers return decimals as strings
const money = {
  type: "decimal",
  precision: 15,
  scale: 2,
  transformer: {
    to: (value?: number | null) => value,
    from: (value: string | null) => (value === null ? null : Number(value)),
  },
} as const;

/** Account payable, usually registered from a boleto. Table created by a migration (src/migrations). */
@Entity("bills")
export class Bill {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "supplier_name", type: String, length: 150 })
  supplierName: string;

  // CPF or CNPJ, without punctuation
  @Column({ name: "supplier_document", type: String, length: 20, nullable: true })
  supplierDocument: string | null;

  @Column({ type: String, length: 300, nullable: true })
  description: string | null;

  // "Número do documento" on the boleto, usually the supplier's invoice
  @Column({ name: "document_number", type: String, length: 50, nullable: true })
  documentNumber: string | null;

  // Digits only. Unique: the same boleto cannot be registered twice
  @Column({ name: "digitable_line", type: String, length: 48, nullable: true, unique: true })
  digitableLine: string | null;

  @Index()
  @Column({ name: "due_date", type: "date" })
  dueDate: string; // YYYY-MM-DD

  @Column(money)
  amount: number;

  // Null while it is open
  @Column({ name: "paid_date", type: "date", nullable: true })
  paidDate: string | null;

  // May differ from amount, because of interest or a discount
  @Column({ ...money, name: "paid_amount", nullable: true })
  paidAmount: number | null;

  // Null when there is no PDF. The file itself is on disk: see utils/billStorage
  @Column({ name: "file_name", type: String, length: 200, nullable: true })
  fileName: string | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
