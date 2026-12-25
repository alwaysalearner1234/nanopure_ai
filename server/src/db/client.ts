import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import dotenv from "dotenv";
import { Pool } from "pg";

const MIGRATIONS_DIR = path.resolve(process.cwd(), "../db/migrations");

export interface DbClient {
  dialect: "sqlite" | "postgres";
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<{ lastInsertId?: number }>;
  close(): Promise<void>;
}

class SqliteClient implements DbClient {
  dialect = "sqlite" as const;
  private db: Database.Database;

  constructor(sqlitePath: string) {
    if (sqlitePath !== ":memory:") {
      fs.mkdirSync(path.dirname(sqlitePath), { recursive: true });
    }
    this.db = new Database(sqlitePath);
    this.db.pragma("foreign_keys = ON");
  }

  migrate(): void {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, "001_init_sqlite.sql"), "utf8");
    this.db.exec(sql);
  }

  async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    const stmt = this.db.prepare(sql);
    return stmt.all(...params) as T[];
  }

  async execute(sql: string, params: unknown[] = []): Promise<{ lastInsertId?: number }> {
    const stmt = this.db.prepare(sql);
    const info = stmt.run(...params);
    return { lastInsertId: Number(info.lastInsertRowid) };
  }

  async close(): Promise<void> {
    this.db.close();
  }
}

class PostgresClient implements DbClient {
  dialect = "postgres" as const;
  private pool: Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString });
  }

  async migrate(): Promise<void> {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, "001_init_postgres.sql"), "utf8");
    await this.pool.query(sql);
  }

  private toPgPlaceholders(sql: string): string {
    let idx = 0;
    return sql.replace(/\?/g, () => `$${++idx}`);
  }

  async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    const res = await this.pool.query(this.toPgPlaceholders(sql), params);
    return res.rows as T[];
  }

  async execute(sql: string, params: unknown[] = []): Promise<{ lastInsertId?: number }> {
    const pgSql = this.toPgPlaceholders(sql);
    const withReturning =
      /^\s*INSERT\s+/i.test(pgSql) && !/\bRETURNING\b/i.test(pgSql)
        ? `${pgSql} RETURNING id`
        : pgSql;
    const res = await this.pool.query(withReturning, params);
    const id = res.rows[0]?.id;
    return { lastInsertId: id !== undefined ? Number(id) : undefined };
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

export async function initDatabase(customSqlitePath?: string): Promise<DbClient> {
  // Workspace scripts run with the server directory as cwd; load the root .env file.
  dotenv.config({ path: path.resolve(process.cwd(), "../.env") });

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl && (databaseUrl.startsWith("postgres://") || databaseUrl.startsWith("postgresql://"))) {
    const pg = new PostgresClient(databaseUrl);
    await pg.migrate();
    return pg;
  }

  const sqlitePath = customSqlitePath ?? process.env.SQLITE_PATH ?? path.resolve(process.cwd(), "../data/nanopure.db");
  const sqlite = new SqliteClient(sqlitePath);
  sqlite.migrate();
  return sqlite;
}
