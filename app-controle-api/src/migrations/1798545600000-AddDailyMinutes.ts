import { TableColumn, type MigrationInterface, type QueryRunner } from "typeorm";

export class AddDailyMinutes1798545600000 implements MigrationInterface {
  name = "AddDailyMinutes1798545600000";

  async up(queryRunner: QueryRunner) {
    const { driver } = queryRunner.connection;
    // Employees already registered get 8 hours
    await queryRunner.addColumn(
      "employees",
      new TableColumn({
        name: "daily_minutes",
        type: driver.normalizeType({ type: Number }),
        default: driver.normalizeDefault({ type: Number, default: 480 } as never),
      }),
    );
  }

  async down(queryRunner: QueryRunner) {
    await queryRunner.dropColumn("employees", "daily_minutes");
  }
}
