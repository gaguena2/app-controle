import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  type Relation,
} from "typeorm";
import { Client } from "./Client.js";

@Entity("addresses")
export class Address {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Index()
  @ManyToOne(() => Client, (client) => client.addresses, {
    nullable: false,
    onDelete: "CASCADE",
    orphanedRowAction: "delete",
  })
  @JoinColumn({ name: "client_id" })
  client: Relation<Client>;

  @Column({ type: String, length: 150 })
  street: string;

  // Text, as it may be "SN" (no number)
  @Column({ type: String, length: 20 })
  number: string;

  @Column({ type: String, length: 100, nullable: true })
  complement: string | null;

  @Column({ type: String, length: 100 })
  district: string;

  @Column({ type: String, length: 100 })
  city: string;

  @Column({ type: String, length: 2 })
  state: string;

  @Column({ name: "zip_code", type: String, length: 8 })
  zipCode: string;

  @Column({ name: "city_ibge_code", type: String, length: 7, nullable: true })
  cityIbgeCode: string | null;

  @Column({ name: "is_primary", type: Boolean, default: false })
  isPrimary: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
