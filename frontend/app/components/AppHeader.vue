<template>
  <header class="bg-white shadow-sm">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
      <div class="flex items-center justify-between">
        <NuxtLink
          to="/"
          class="flex items-center gap-2 text-2xl font-bold text-gray-900"
        >
          <img
            src="/cardaroo.webp"
            alt="Cardaroo logo"
            class="h-8 w-8 rounded"
            width="32"
            height="32"
          />
          <span class="logo-text">Cardaroo</span>
        </NuxtLink>
        <UButton variant="outline" size="sm" to="/blog"> Blog </UButton>
      </div>
    </div>
  </header>
</template>

<style scoped>
.logo-text {
  font-family: 'Rampart One', sans-serif;
  font-weight: 600;
  font-style: normal;
}
</style>
