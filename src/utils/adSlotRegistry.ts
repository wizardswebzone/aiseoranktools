export const MAX_AD_SLOTS_PER_PAGE = 3;

const routeSlotsMap = new Map<string, string[]>();

export function normalizeAdRouteKey(pathname?: string): string {
  if (pathname) {
    return pathname === '/' ? '/' : pathname.replace(/\/+$/, '') || '/';
  }
  if (typeof window !== 'undefined' && window.location?.pathname) {
    const p = window.location.pathname;
    return p === '/' ? '/' : p.replace(/\/+$/, '') || '/';
  }
  return '/';
}

/**
 * Registers a candidate ad slot for a route and returns whether it fits
 * within the strict maximum of 3 ad slots per page.
 */
export function allocateAdSlot(routeKey: string, slotId: string): boolean {
  const key = normalizeAdRouteKey(routeKey);
  const existing = routeSlotsMap.get(key) || [];
  const existingIdx = existing.indexOf(slotId);
  if (existingIdx !== -1) {
    return existingIdx < MAX_AD_SLOTS_PER_PAGE;
  }
  if (existing.length >= MAX_AD_SLOTS_PER_PAGE) {
    return false;
  }
  routeSlotsMap.set(key, [...existing, slotId]);
  return true;
}

export function releaseAdSlot(routeKey: string, slotId: string): void {
  const key = normalizeAdRouteKey(routeKey);
  const existing = routeSlotsMap.get(key);
  if (!existing) return;
  const next = existing.filter((id) => id !== slotId);
  if (next.length === 0) {
    routeSlotsMap.delete(key);
  } else {
    routeSlotsMap.set(key, next);
  }
}

export function getAllocatedAdSlotCount(routeKey?: string): number {
  const key = normalizeAdRouteKey(routeKey);
  return (routeSlotsMap.get(key) || []).length;
}

export function __resetAdSlotRegistryForTest(): void {
  routeSlotsMap.clear();
}
