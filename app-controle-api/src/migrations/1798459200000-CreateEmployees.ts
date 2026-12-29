import {
  Table,
  TableIndex,
  type ColumnType,
  type MigrationInterface,
  type QueryRunner,
  type TableColumnOptions,
} from "typeorm";

export class CreateEmployees1798459200000 implements MigrationInterface {
  name = "CreateEmployees1798459200000";

  async up(queryRunner: QueryRunner) {
    const { driver } = queryRunner.connection;
    const isMysql = driver.options.type === "mysql" || driver.options.type === "mariadb";
    // Native type for each database (varchar, varchar2, nvarchar...)
    const native = (type: ColumnType) => driver.normalizeType({ type });
    const map = driver.mappedDataTypes;

    const uuid = { type: native("uuid"), length: isMysql ? "36" : undefined };
    const id: TableColumnOptions = {
      ...uuid,
      name: "id",
      isPrimary: true,
      isGenerated: true,
      generationStrategy: "uuid",
    };
    const employeeId: TableColumnOptions = { ...uuid, name: "employee_id" };
    const employeeKey = {
      columnNames: ["employee_id"],
      referencedTableName: "employees",
      referencedColumnNames: ["id"],
    };

    await queryRunner.createTable(
      new Table({
        name: "employees",
        columns: [
          id,
          { name: "name", type: native(String), length: "150" },
          {
            name: "active",
            type: native(Boolean),
            default: driver.normalizeDefault({ type: Boolean, default: true } as never),
          },
          {
            name: "created_at",
            type: native(map.createDate),
            precision: map.createDatePrecision,
            default: map.createDateDefault,
          },
          {
            name: "updated_at",
            type: native(map.updateDate),
            precision: map.updateDatePrecision,
            default: map.updateDateDefault,
            onUpdate: isMysql ? "CURRENT_TIMESTAMP(6)" : undefined,
          },
        ],
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: "employee_rates",
        columns: [
          id,
          employeeId,
          { name: "start_date", type: native("date") },
          { name: "hourly_rate", type: native("decimal"), precision: 10, scale: 2 },
        ],
        uniques: [{ columnNames: ["employee_id", "start_date"] }],
        foreignKeys: [{ ...employeeKey, onDelete: "CASCADE" }],
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: "work_days",
        columns: [
          id,
          employeeId,
          { name: "work_date", type: native("date") },
          { name: "minutes", type: native(Number) },
        ],
        uniques: [{ columnNames: ["employee_id", "work_date"] }],
        foreignKeys: [employeeKey],
      }),
    );
    // Not in "indices" above: on MySQL, TypeORM skips the uniques of a table that also lists indices
    await queryRunner.createIndex("work_days", new TableIndex({ columnNames: ["work_date"] }));
  }

  async down(queryRunner: QueryRunner) {
    await queryRunner.dropTable("work_days");
    await queryRunner.dropTable("employee_rates");
    await queryRunner.dropTable("employees");
  }
}
