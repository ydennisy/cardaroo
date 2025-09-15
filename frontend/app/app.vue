<script setup lang="ts">
useHead({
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
</script>

<template>
  <div>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>
