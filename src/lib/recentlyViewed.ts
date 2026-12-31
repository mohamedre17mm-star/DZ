const RECENT_KEY = 'dz_booking_recent_v1';
const MAX_RECENT = 6;

export function readRecentlyViewed(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function pushRecentlyViewed(current: string[], id: string): string[] {
  const next = [id, ...current.filter((item) => item !== id)].slice(0, MAX_RECENT);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
