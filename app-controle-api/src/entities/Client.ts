import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

// Column types use JS constructors (String/Boolean) so TypeORM maps them
// to the right native type for each database (varchar, varchar2, nvarchar...).
@Entity("clients")
export class Client {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: String, length: 150 })
  name: string;

  @Column({ type: String, length: 150, unique: true })
  email: string;

  @Column({ type: String, length: 20, nullable: true })
  phone: string | null;

  @Column({ type: String, length: 20, nullable: true, unique: true })
  document: string | null;

  @Column({ type: Boolean, default: true })
  active: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
