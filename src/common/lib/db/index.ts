// Shared data-access primitives.
//
// This module is the stand-in for the Prisma/Drizzle client that would normally
// live here (`src/common/lib/db`). It exposes a tiny in-memory collection so the
// domain repositories can be exercised without a real database connection.

export interface MemoryCollection<T extends { id: string }> {
  all(): T[];
  get(id: string): T | undefined;
  insert(item: T): T;
  update(id: string, patch: Partial<T>): T | undefined;
  remove(id: string): boolean;
}

export function createMemoryCollection<T extends { id: string }>(seed: T[] = []): MemoryCollection<T> {
  const rows = new Map<string, T>(seed.map((item) => [item.id, item]));

  return {
    all: () => [...rows.values()],
    get: (id) => rows.get(id),
    insert: (item) => {
      rows.set(item.id, item);
      return item;
    },
    update: (id, patch) => {
      const existing = rows.get(id);
      if (!existing) return undefined;

      const next = { ...existing, ...patch, id };
      rows.set(id, next);
      return next;
    },
    remove: (id) => rows.delete(id),
  };
}
