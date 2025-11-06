<script setup lang="ts">
useHead({
  titleTemplate: (titleChunk) =>
    titleChunk
      ? `${titleChunk} · Cardaroo`
      : 'Cardaroo | Personalized Greeting Cards in Seconds',
  link: [
    {
      rel: 'icon',
      type: 'image/x-icon',
      href: '/cardaroo-light.ico',
      media: '(prefers-color-scheme: light)',
    },
    {
      rel: 'icon',
      type: 'image/x-icon',
      href: '/cardaroo-dark.ico',
      media: '(prefers-color-scheme: dark)',
    },
  ],
});

useSeoMeta({
  title: 'Cardaroo | Personalized Greeting Cards in Seconds',
  description:
    'Design unique greeting cards instantly with Cardaroo. Upload a photo, describe your vision, and send a beautiful e-card or premium printed card.',
  keywords:
    'Cardaroo, personalized greeting cards, custom greeting card maker, AI card designer, digital greeting cards, printed greeting cards',
  ogTitle: 'Cardaroo | Personalized Greeting Cards in Seconds',
  ogDescription:
    'Create custom greetings cards online with Cardaroo. Personalize your design, send digitally, or order premium printed cards delivered worldwide.',
  ogType: 'website',
  ogSiteName: 'Cardaroo',
  ogImage: '/cardaroo.webp',
  twitterCard: 'summary_large_image',
  twitterTitle: 'Cardaroo | Personalized Greeting Cards in Seconds',
  twitterDescription:
    'Craft one-of-a-kind greeting cards in moments. Upload a photo, describe your style, and share instantly or order a printed keepsake.',
  twitterImage: '/cardaroo.webp',
  robots: 'index, follow',
});

// useSchemaOrg([
//   defineOrganization({
//     name: 'Cardaroo',
//     url: 'https://cardaroo.shop',
//     logo: 'https://cardaroo.shop/cardaroo.webp',
//     description:
//       'Create personalized greeting cards instantly with AI-powered design',
//     sameAs: [],
//   }),
//   defineWebSite({
//     name: 'Cardaroo',
//     url: 'https://cardaroo.shop',
//     description:
//       'Design unique greeting cards instantly with Cardaroo. Upload a photo, describe your vision, and send a beautiful e-card or premium printed card.',
//   }),
// ]);
</script>

<template>
  <div>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>
