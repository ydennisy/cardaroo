function trackEvent(name: string, params?: Record<string, string>): void {
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', name, params);
  }
}

function disableAnalytics(): void {
  if (typeof document === 'undefined') return;
  const id = process.env.NEXT_PUBLIC_GTAG_ID;
  if (id) {
    document.cookie = `ga-disable-${id}=true; path=/; max-age=31536000`;
  }
  if (typeof window.gtag === 'function') {
    window.gtag('consent', 'update', { analytics_storage: 'denied' });
  }
}

function enableAnalytics(): void {
  if (typeof document === 'undefined') return;
  const id = process.env.NEXT_PUBLIC_GTAG_ID;
  if (id) {
    document.cookie = `ga-disable-${id}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC`;
  }
  if (typeof window.gtag === 'function') {
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
  }
}

export { trackEvent, disableAnalytics, enableAnalytics };
