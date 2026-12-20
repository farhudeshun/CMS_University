export interface Paginated<T> {
  items: T[];
  meta: { total: number; page: number; limit: number; pages: number };
}

export function paginate<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
): Paginated<T> {
  return {
    items,
    meta: {
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit) || 1),
    },
  };
}

export function parsePageLimit(
  page?: number,
  limit?: number,
  defaultLimit = 20,
): { page: number; limit: number } {
  return {
    page: Math.max(1, page ?? 1),
    limit: Math.min(100, Math.max(1, limit ?? defaultLimit)),
  };
}
