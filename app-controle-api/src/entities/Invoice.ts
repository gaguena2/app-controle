import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, type Relation } from "typeorm";
import { Client } from "./Client.js";

/** PDF attached to a client. The file itself is on disk: see utils/invoiceStorage. */
@Entity("invoices")
export class Invoice {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Index()
  @ManyToOne(() => Client, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "client_id" })
  client: Relation<Client>;

  // As sent by the user. Only for display, never used as a path
  @Column({ name: "file_name", type: String, length: 200 })
  fileName: string;

  @Column({ type: Number })
  size: number; // bytes

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;
}
