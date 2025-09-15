<script setup>
const exampleCards = [
  {
    id: 1,
    title: 'Happy Birthday Sarah!',
    subtitle: 'Hope your day is amazing',
    footer: 'Love, Mom & Dad',
    gradient: 'from-pink-500 to-rose-400',
    description: 'Colorful birthday theme with balloons',
  },
  {
    id: 2,
    title: 'Congratulations!',
    subtitle: 'On your graduation',
    footer: 'So proud of you!',
    gradient: 'from-blue-500 to-indigo-600',
    description: 'Elegant celebration design',
  },
  {
    id: 3,
    title: 'Thank You',
    subtitle: 'For everything you do',
    footer: 'With gratitude',
    gradient: 'from-green-500 to-emerald-600',
    description: 'Heartfelt appreciation card',
  },
];
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
    <AppHeader />

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Hero Section with Examples -->
      <div class="text-center mb-12">
        <h2 class="text-4xl font-bold text-gray-900 mb-4">
          Create Personalized Greetings Card in Seconds
        </h2>
        <p class="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
          Upload a photo, describe your vision, and watch AI create the perfect
          greeting card. Send as free e-card or order premium printed cards to
          be delivered to your special someone!
        </p>

        <!-- Example Cards Gallery -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div
            v-for="example in exampleCards"
            :key="example.id"
            class="group cursor-pointer"
          >
            <div
              class="bg-white rounded-lg shadow-lg overflow-hidden transform transition-transform group-hover:scale-105"
            >
              <div class="h-48 bg-gradient-to-br" :class="example.gradient">
                <div
                  class="p-6 h-full flex flex-col justify-between text-white"
                >
                  <div>
                    <h3 class="text-lg font-bold">{{ example.title }}</h3>
                    <p class="text-sm opacity-90">{{ example.subtitle }}</p>
                  </div>
                  <p class="text-xs opacity-75">{{ example.footer }}</p>
                </div>
              </div>
              <div class="p-3 text-sm text-gray-600">
                {{ example.description }}
              </div>
            </div>
          </div>
        </div>

        <NuxtLink to="/create">
          <UButton
            size="xl"
            class="bg-gradient-to-r from-blue-600 to-purple-600"
          >
            Start Creating Your Card
            <Icon name="i-heroicons-arrow-right" class="ml-2" />
          </UButton>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
