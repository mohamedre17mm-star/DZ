const FAVORITES_KEY = 'dz_booking_favorites_v1';

export function readFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): void {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function toggleFavoriteId(current: string[], id: string): string[] {
  const next = current.includes(id)
    ? current.filter((item) => item !== id)
    : [id, ...current];
  saveFavorites(next);
  return next;
}
