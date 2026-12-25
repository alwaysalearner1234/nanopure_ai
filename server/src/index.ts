import "dotenv/config";
import { initDatabase } from "./db/client.js";
import { Repository } from "./db/repository.js";
import { createApp } from "./app.js";
import { seedDatabase } from "../../db/seed.js";

const PORT = Number(process.env.PORT ?? 3001);

async function main() {
  const db = await initDatabase();
  const repo = new Repository(db);
  await seedDatabase(repo);

  const app = createApp(repo);
  app.listen(PORT, () => {
    console.log(`NanoPure AI API listening on http://localhost:${PORT} (${db.dialect})`);
  });
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
