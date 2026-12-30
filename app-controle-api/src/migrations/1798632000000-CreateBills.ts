import { Table, TableIndex, type ColumnType, type MigrationInterface, type QueryRunner } from "typeorm";

export class CreateBills1798632000000 implements MigrationInterface {
  name = "CreateBills1798632000000";

  async up(queryRunner: QueryRunner) {
    const { driver } = queryRunner.connection;
    const isMysql = driver.options.type === "mysql" || driver.options.type === "mariadb";
    // Native type for each database (varchar, varchar2, nvarchar...)
    const native = (type: ColumnType) => driver.normalizeType({ type });
    const map = driver.mappedDataTypes;
    const money = { type: native("decimal"), precision: 15, scale: 2 };

    await queryRunner.createTable(
      new Table({
        name: "bills",
        columns: [
          {
            name: "id",
            type: native("uuid"),
            length: isMysql ? "36" : undefined,
            isPrimary: true,
            isGenerated: true,
            generationStrategy: "uuid",
          },
          { name: "supplier_name", type: native(String), length: "150" },
          { name: "supplier_document", type: native(String), length: "20", isNullable: true },
          { name: "description", type: native(String), length: "300", isNullable: true },
          { name: "document_number", type: native(String), length: "50", isNullable: true },
          { name: "digitable_line", type: native(String), length: "48", isNullable: true, isUnique: true },
          { name: "due_date", type: native("date") },
          { ...money, name: "amount" },
          { name: "paid_date", type: native("date"), isNullable: true },
          { ...money, name: "paid_amount", isNullable: true },
          { name: "file_name", type: native(String), length: "200", isNullable: true },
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
    await queryRunner.createIndex("bills", new TableIndex({ columnNames: ["due_date"] }));
  }

  async down(queryRunner: QueryRunner) {
    await queryRunner.dropTable("bills");
  }
}
