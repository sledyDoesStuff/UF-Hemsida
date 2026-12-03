import type { PGlite } from "@electric-sql/pglite";

export declare const MIGRATIONS: string[];
export declare function createTestDb(
  migrationsDir: string,
  options?: { log?: (message: string) => void },
): Promise<PGlite>;
export declare function asRole<T>(
  db: PGlite,
  role: "anon" | "authenticated",
  sub: string | null,
  fn: () => Promise<T>,
): Promise<T>;
