const prefetchedRoutes = new Set<string>();

const ROUTE_LOADERS: Record<string, () => Promise<unknown>> = {
  '/matrimonio': () => import('../pages/WeddingPage'),
  '/rsvp': () => import('../pages/RsvpPage'),
  '/tableau': () => import('../pages/TableauPage'),
  '/galleria': () => import('../pages/GalleryPage'),
  '/regalo': () => import('../pages/GiftPage'),
  '/contatti': () => import('../pages/ContactsPage'),
  '/giochi': () => import('../pages/GamesPage'),
  '/bnb': () => import('../pages/BnbPage'),
};

export function prefetchRoute(to: string): void {
  const loader = ROUTE_LOADERS[to];
  if (!loader || prefetchedRoutes.has(to)) return;
  prefetchedRoutes.add(to);
  void loader().catch(() => {
    // Allow retry if a transient network error occurred
    prefetchedRoutes.delete(to);
  });
}

export function getPrefetchHandlers(to: string) {
  return {
    onMouseEnter: () => prefetchRoute(to),
    onFocus: () => prefetchRoute(to),
    onTouchStart: () => prefetchRoute(to),
  };
}
