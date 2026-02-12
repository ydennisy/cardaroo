export default defineNuxtPlugin(() => {
  const runtimeConfig = useRuntimeConfig();
  const { initialize, disableAnalytics, gtag } = useGtag();
  const gaOptOut = useCookie<boolean>('ga_optout', {
    default: () => false,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });

  if (gaOptOut.value || runtimeConfig.public.nodeEnv === 'development') {
    // hard kill GA for this property even if someone initializes later
    // (nuxt-gtag handles GA disable internally, we also set the GA cookie flag for safety)
    disableAnalytics();
    // Set the classic GA-disable flag too:
    const id = useRuntimeConfig().public.gtagId;
    document.cookie = `ga-disable-${id}=true; path=/; max-age=31536000`;
    // Keep consent denied
    gtag('consent', 'update', { analytics_storage: 'denied' });
  } else {
    initialize(runtimeConfig.public.gtagId); // load gtag.js and start tracking
    // When we use consent: flip to granted only when we collected consent
    // gtag('consent','update',{ analytics_storage:'granted' })
  }
});
