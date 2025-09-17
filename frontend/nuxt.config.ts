export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  ssr: true,

  runtimeConfig: {
    public: {
      // Set via env: NUXT_PUBLIC_API_BASE
      apiBase: '',
    },
  },

  routeRules: {
    '/admin/**': { prerender: false },
    '/ecards/**': { prerender: false },
    '/**': { prerender: true },
  },

  nitro: {
    prerender: {
      crawlLinks: true, // discover links at build time
      // Add any route seeds you need if not link-discoverable:
      routes: ['/'],
    },
  },

  modules: ['@nuxt/ui', 'nuxt-gtag', '@sentry/nuxt/module'],

  // Force a single, light theme across the site.
  // Nuxt UI installs @nuxtjs/color-mode under the hood; configure it here
  // to avoid following system/browser preference during hydration.
  colorMode: {
    preference: 'light',
    fallback: 'light',
    classSuffix: '',
    disableTransition: true,
  },

  css: ['~/assets/css/main.css'],

  gtag: {
    id: 'G-LQ1D20VSJ6',
  },

  sentry: {
    sourceMapsUploadOptions: {
      org: 'cardaroo',
      project: 'cardaroo-frontend',
    },
  },

  sourcemap: {
    client: 'hidden',
  },
});
