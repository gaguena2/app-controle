import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  type Relation,
} from "typeorm";
import type { PersonType } from "../utils/document.js";
import { Address } from "./Address.js";

// Column types use JS constructors (String/Boolean) so TypeORM maps them
// to the right native type for each database (varchar, varchar2, nvarchar...).
@Entity("clients")
export class Client {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: String, length: 150 })
  name: string;

  @Column({ type: String, length: 150, nullable: true, unique: true })
  email: string | null;

  @Column({ type: String, length: 20, nullable: true })
  phone: string | null;

  @Column({ type: String, length: 20, nullable: true, unique: true })
  document: string | null;

  // Null only for clients created before this field existed and without document
  @Column({ name: "person_type", type: String, length: 2, nullable: true })
  personType: PersonType | null;

  @Column({ name: "municipal_registration", type: String, length: 30, nullable: true })
  municipalRegistration: string | null;

  @OneToMany(() => Address, (address) => address.client, { cascade: ["insert", "update"] })
  addresses: Relation<Address[]>;

  @Column({ type: Boolean, default: true })
  active: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
