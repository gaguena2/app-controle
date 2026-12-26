import { randomUUID } from "node:crypto";
import { Table, type ColumnType, type MigrationInterface, type QueryRunner } from "typeorm";
import { hashPassword } from "../utils/password.js";

export class CreateUsers1798286400000 implements MigrationInterface {
  name = "CreateUsers1798286400000";

  async up(queryRunner: QueryRunner) {
    const { driver } = queryRunner.connection;
    const isMysql = driver.options.type === "mysql" || driver.options.type === "mariadb";
    // Native type for each database (varchar, varchar2, nvarchar...)
    const native = (type: ColumnType) => driver.normalizeType({ type });
    const map = driver.mappedDataTypes;

    await queryRunner.createTable(
      new Table({
        name: "users",
        columns: [
          {
            name: "id",
            type: native("uuid"),
            length: isMysql ? "36" : undefined,
            isPrimary: true,
            isGenerated: true,
            generationStrategy: "uuid",
          },
          { name: "name", type: native(String), length: "150" },
          { name: "username", type: native(String), length: "50", isUnique: true },
          { name: "password_hash", type: native(String), length: "255" },
          {
            name: "must_change_password",
            type: native(Boolean),
            default: driver.normalizeDefault({ type: Boolean, default: true } as never),
          },
          { name: "token_version", type: native(Number), default: driver.normalizeDefault({ type: Number, default: 0 } as never) },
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

    // First access: admin/admin. must_change_password defaults to true, so the
    // API only lets this user in after the password is changed.
    const hash = await hashPassword("admin");
    await queryRunner.query(
      `INSERT INTO users (id, name, username, password_hash) VALUES ('${randomUUID()}', 'Administrador', 'admin', '${hash}')`,
    );
  }

  async down(queryRunner: QueryRunner) {
    await queryRunner.dropTable("users");
  }
}
