import cors from "cors";
import express from "express";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { Repository } from "./db/repository.js";
import { createApiRouter } from "./routes/api.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp(repo: Repository) {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || true,
    })
  );
  app.use(express.json({ limit: "1mb" }));

  app.use("/api", createApiRouter(repo));

  // Serve built client assets in production if present
  const clientDist = path.resolve(__dirname, "../../client/dist");
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(clientDist, "index.html"));
    });
  }

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error("Unhandled server error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  );

  return app;
}
