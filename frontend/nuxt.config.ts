export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  ssr: true,

  runtimeConfig: {
    public: {
      apiBase: '',
      nodeEnv: '',
      gtagId: '',
      sentryDsn: '',
    },
  },

  routeRules: {
    '/admin/**': { prerender: false },
    '/ecards/**': { prerender: false },
    '/**': { prerender: true },
  },

  site: {
    url: 'https://cardaroo.shop',
    name: 'Cardaroo',
  },

  nitro: {
    prerender: {
      crawlLinks: true, // discover links at build time
      // Add any route seeds you need if not link-discoverable:
      routes: ['/'],
    },
  },

  modules: [
    '@nuxt/ui',
    '@nuxtjs/sitemap',
    '@nuxt/content',
    'nuxt-gtag',
    '@sentry/nuxt/module',
    'nuxt-schema-org',
  ],

  content: { experimental: { nativeSqlite: true } },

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
    // No ID passed in here, it is injected from .env
    enabled: true,
    initMode: 'manual',
    // Default deny via Consent Mode v2
    // initCommands: [
    //   [
    //     'consent',
    //     'default',
    //     {
    //       analytics_storage: 'denied',
    //       ad_storage: 'denied',
    //       ad_personalization: 'denied',
    //       ad_user_data: 'denied',
    //       wait_for_update: 500,
    //     },
    //   ],
    // ],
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
