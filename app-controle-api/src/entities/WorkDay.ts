import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, type Relation } from "typeorm";
import { Employee } from "./Employee.js";

/** Time worked by an employee on one day. 0 is an absence, and no record means not filled in yet. */
@Entity("work_days")
@Unique(["employee", "workDate"])
export class WorkDay {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  // No cascade: an employee with hours cannot be deleted, as past months depend on them
  @ManyToOne(() => Employee, { nullable: false })
  @JoinColumn({ name: "employee_id" })
  employee: Relation<Employee>;

  @Index()
  @Column({ name: "work_date", type: "date" })
  workDate: string; // YYYY-MM-DD

  // Minutes instead of decimal hours, so that sums are exact
  @Column({ type: Number })
  minutes: number;
}
