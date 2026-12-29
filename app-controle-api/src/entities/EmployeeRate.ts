import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, type Relation } from "typeorm";
import { Employee } from "./Employee.js";

/** Hourly rate from a given date on. It is valid until the day before the next one starts. */
@Entity("employee_rates")
@Unique(["employee", "startDate"])
export class EmployeeRate {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Employee, (employee) => employee.rates, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "employee_id" })
  employee: Relation<Employee>;

  @Column({ name: "start_date", type: "date" })
  startDate: string; // YYYY-MM-DD

  @Column({
    name: "hourly_rate",
    type: "decimal",
    precision: 10,
    scale: 2,
    // Drivers return decimals as strings
    transformer: { to: (value: number) => value, from: (value: string) => Number(value) },
  })
  hourlyRate: number;
}
