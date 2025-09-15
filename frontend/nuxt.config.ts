export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  ssr: true,
  routeRules: {
    '/**': { prerender: true },
  },
  nitro: {
    prerender: {
      crawlLinks: true, // discover links at build time
      // Add any route seeds you need if not link-discoverable:
      routes: ['/'],
    },
  },
  modules: ['@nuxt/ui'],
  css: ['~/assets/css/main.css'],
});
