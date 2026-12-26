import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

// This table is created by a migration (src/migrations), which also inserts the first user.
// Column changes here need a new migration.
@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: String, length: 150 })
  name: string;

  @Column({ type: String, length: 50, unique: true })
  username: string;

  // Never loaded by default: use userRepository.findWithPassword
  @Column({ name: "password_hash", type: String, length: 255, select: false })
  passwordHash: string;

  @Column({ name: "must_change_password", type: Boolean, default: true })
  mustChangePassword: boolean;

  // Goes inside the token. Increasing it invalidates every token already issued
  @Column({ name: "token_version", type: Number, default: 0 })
  tokenVersion: number;

  @Column({ type: Boolean, default: true })
  active: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
