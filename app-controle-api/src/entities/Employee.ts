import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  type Relation,
} from "typeorm";
import { EmployeeRate } from "./EmployeeRate.js";

// The employee tables are created by migrations (src/migrations).
// Column changes here need a new migration.
@Entity("employees")
export class Employee {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: String, length: 150 })
  name: string;

  @Column({ type: Boolean, default: true })
  active: boolean;

  // Usual working time per day. Only prefills the timesheet: what is paid is in WorkDay
  @Column({ name: "daily_minutes", type: Number, default: 480 })
  dailyMinutes: number;

  @OneToMany(() => EmployeeRate, (rate) => rate.employee)
  rates: Relation<EmployeeRate[]>;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
