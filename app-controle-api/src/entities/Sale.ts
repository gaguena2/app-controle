import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  type Relation,
} from "typeorm";
import { Client } from "./Client.js";
import { Invoice } from "./Invoice.js";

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

/** A service sold to a client, usually registered from its NFS-e. */
@Entity("sales")
export class Sale {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  // No cascade: a client with sales cannot be deleted, as reports depend on them
  @Index()
  @ManyToOne(() => Client, { nullable: false })
  @JoinColumn({ name: "client_id" })
  client: Relation<Client>;

  // The PDF. A sale may exist without it
  @OneToOne(() => Invoice, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "invoice_id" })
  invoice: Relation<Invoice> | null;

  @Index()
  @Column({ name: "sale_date", type: "date" })
  saleDate: string; // YYYY-MM-DD

  @Column({ type: String, length: 1000 })
  description: string;

  // "Código de Tributação Nacional" on the NFS-e, e.g. 14.13.02
  @Column({ name: "service_code", type: String, length: 20, nullable: true })
  serviceCode: string | null;

  @Column({ name: "invoice_number", type: String, length: 20, nullable: true })
  invoiceNumber: string | null;

  // Unique: the same NFS-e cannot be registered twice
  @Column({ name: "access_key", type: String, length: 50, nullable: true, unique: true })
  accessKey: string | null;

  @Column(money)
  amount: number;

  @Column({ ...money, name: "iss_amount", nullable: true })
  issAmount: number | null;

  // --- Other fields of the NFS-e, all optional ---

  // Local date and time as printed, YYYY-MM-DDTHH:mm:ss
  @Column({ name: "issued_at", type: String, length: 19, nullable: true })
  issuedAt: string | null;

  @Column({ name: "dps_number", type: String, length: 20, nullable: true })
  dpsNumber: string | null;

  @Column({ name: "dps_series", type: String, length: 10, nullable: true })
  dpsSeries: string | null;

  // Official name of the service code, e.g. "Serralheria."
  @Column({ name: "service_name", type: String, length: 300, nullable: true })
  serviceName: string | null;

  @Column({ name: "nbs_code", type: String, length: 20, nullable: true })
  nbsCode: string | null;

  @Column({ name: "service_location", type: String, length: 150, nullable: true })
  serviceLocation: string | null;

  // City that receives the ISS
  @Column({ name: "iss_location", type: String, length: 150, nullable: true })
  issLocation: string | null;

  @Column({ ...money, name: "iss_base", nullable: true })
  issBase: number | null;

  // Percentage
  @Column({ ...money, name: "iss_rate", nullable: true })
  issRate: number | null;

  @Column({ name: "iss_withheld", type: Boolean, nullable: true })
  issWithheld: boolean | null;

  @Column({ ...money, name: "irrf_amount", nullable: true })
  irrfAmount: number | null;

  // Withheld INSS
  @Column({ ...money, name: "social_security_amount", nullable: true })
  socialSecurityAmount: number | null;

  // Withheld PIS/COFINS/CSLL
  @Column({ ...money, name: "social_contributions_amount", nullable: true })
  socialContributionsAmount: number | null;

  // PIS and COFINS owed by the provider
  @Column({ ...money, name: "pis_amount", nullable: true })
  pisAmount: number | null;

  @Column({ ...money, name: "cofins_amount", nullable: true })
  cofinsAmount: number | null;

  @Column({ ...money, name: "unconditional_discount", nullable: true })
  unconditionalDiscount: number | null;

  @Column({ ...money, name: "conditional_discount", nullable: true })
  conditionalDiscount: number | null;

  @Column({ ...money, name: "total_withheld", nullable: true })
  totalWithheld: number | null;

  @Column({ ...money, name: "ibs_cbs_amount", nullable: true })
  ibsCbsAmount: number | null;

  // ---

  // What the client actually pays, after withheld taxes
  @Column({ ...money, name: "net_amount" })
  netAmount: number;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
