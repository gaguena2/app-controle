import { env } from "./config/env.js";
import { AppDataSource } from "./config/data-source.js";
import { app } from "./app.js";

async function bootstrap() {
  await AppDataSource.initialize();
  console.log(`📦 Database connected (${env.DB_TYPE})`);

  app.listen(env.PORT, () => {
    console.log(`🚀 API running at http://localhost:${env.PORT}/api`);
  });
}

bootstrap().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
