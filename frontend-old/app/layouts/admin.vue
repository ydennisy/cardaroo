<script setup lang="ts">
const route = useRoute();

const links = [
  { label: 'Cards', to: '/admin/cards' },
  { label: 'Prompt lab', to: '/admin/prompts' },
  { label: 'Test tools', to: '/admin/test' },
  { label: 'Design system', to: '/admin/design-system' },
  { label: 'Facebook', to: '/admin/facebook' },
] as const;

const isActive = (to: string) => {
  if (route.path === to) return true;
  return route.path.startsWith(`${to}/`);
};
</script>

<template>
  <div class="min-h-screen bg-gray-50 flex flex-col">
    <AppHeader />
    <UContainer class="py-10 space-y-8 flex-grow">
      <nav class="flex flex-wrap gap-2">
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="px-3 py-2 rounded-lg text-sm font-medium border transition-colors"
          :class="
            isActive(link.to)
              ? 'bg-purple-100 text-purple-700 border-purple-200'
              : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-100'
          "
        >
          {{ link.label }}
        </NuxtLink>
      </nav>
      <slot />
    </UContainer>

    <AppFooter />
  </div>
</template>
