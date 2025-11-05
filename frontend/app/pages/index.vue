<script setup>
useHead({
  meta: {
    name: 'facebook-domain-verification',
    content: 'qb9o3aez9q82u843vgfc8fp074tccf',
  },
});

useSchemaOrg([
  defineService({
    name: 'Personalized Greeting Card Creation',
    description:
      'Create custom greeting cards with AI-powered design. Upload a photo, describe your vision, and send beautiful e-cards or order premium printed cards delivered worldwide.',
    provider: {
      '@type': 'Organization',
      name: 'Cardaroo',
      url: 'https://cardaroo.shop',
    },
    serviceType: 'Greeting Card Design Service',
    areaServed: {
      '@type': 'Place',
      name: 'Worldwide',
    },
    offers: {
      '@type': 'Offer',
      name: 'Custom Greeting Cards',
      description:
        'Digital e-cards and premium printed greeting cards with custom designs',
    },
  }),
]);

const carouselItemClass = 'basis-full sm:basis-1/2 lg:basis-1/3 px-1 sm:px-2';

const sampleCardImages = [
  {
    originalSrc: '/sample-cards/james-original.jpg',
    generatedSrc: '/sample-cards/james-generated.webp',
    originalAlt: 'Original photo of James that inspired the card design',
    generatedAlt: 'AI-generated greeting card featuring James',
    title: 'Happy Birthday',
    description: 'James loves nothing more than tennis',
    class: carouselItemClass,
  },
  {
    originalSrc: '/sample-cards/tom-original.jpg',
    generatedSrc: '/sample-cards/tom-generated.webp',
    originalAlt: 'Original photo of Tom that inspired the card design',
    generatedAlt: 'AI-generated greeting card featuring Tom',
    title: 'Congratulations',
    description: 'A man who loves his ice cream',
    class: carouselItemClass,
  },
  {
    originalSrc: '/sample-cards/alex-original.jpg',
    generatedSrc: '/sample-cards/alex-generated.webp',
    originalAlt: 'Original photo of Alex that inspired the card design',
    generatedAlt: 'AI-generated greeting card featuring Alex',
    title: 'Getting Hitched!',
    description: 'Loves the white power ranger',
    class: carouselItemClass,
  },
  {
    originalSrc: '/sample-cards/dennis-original.jpg',
    generatedSrc: '/sample-cards/dennis-generated.webp',
    originalAlt: 'Original photo of Dennis that inspired the card design',
    generatedAlt: 'AI-generated greeting card featuring Dennis',
    title: 'Merry Christmas',
    description: 'Who does not love santa?',
    class: carouselItemClass,
  },
  {
    originalSrc: '/sample-cards/paul-original.jpg',
    generatedSrc: '/sample-cards/paul-generated.webp',
    originalAlt: 'Original photo of Paul that inspired the card design',
    generatedAlt: 'AI-generated greeting card featuring Paul',
    title: 'Happy Birthday',
    description: 'West Ham are waiting for your call',
    class: carouselItemClass,
  },
];

const carouselAutoplay = {
  delay: 4000,
  stopOnInteraction: false,
};

const carouselUi = {
  container: 'gap-2 sm:gap-4',
  dots: 'mt-8 flex justify-center gap-2',
  dot: 'h-2.5 w-2.5 rounded-full bg-gray-300 transition-all duration-300 data-[state=active]:w-6 data-[state=active]:bg-blue-500',
};
</script>

<template>
  <div
    class="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex flex-col overflow-x-hidden"
  >
    <AppHeader />

    <div class="w-full mx-auto px-2 sm:px-6 lg:px-8 py-8 flex-grow">
      <!-- Hero Section -->
      <div class="text-center mb-12 px-4">
        <h2
          class="text-2xl md:text-4xl font-bold text-gray-900 mb-4 leading-tight"
        >
          Create Personalized Greetings Cards in Seconds
        </h2>
        <p
          class="text-lg md:text-xl text-gray-600 mb-8 max-w-3xl mx-auto leading-relaxed"
        >
          Upload a photo, describe your vision, and create the perfect greetings
          card. Send as free e-card or order premium printed cards to be
          delivered to your special someone!
        </p>
      </div>

      <!-- CTA Button -->
      <div class="mb-12 text-center px-4">
        <NuxtLink to="/create" class="inline-block w-full max-w-sm mx-auto">
          <UButton
            size="xl"
            class="bg-gradient-to-r from-blue-600 to-purple-600 w-full"
          >
            Start Creating Your Card
            <Icon name="i-heroicons-arrow-right" class="ml-2" />
          </UButton>
        </NuxtLink>
      </div>

      <!-- Sample Cards Carousel -->
      <div class="p-1 sm:p-6 lg:p-10 overflow-hidden">
        <UCarousel
          :items="sampleCardImages"
          :autoplay="carouselAutoplay"
          :ui="carouselUi"
          loop
          dots
          class="w-full"
        >
          <template #default="{ item }">
            <div class="flex h-full flex-col items-center gap-6">
              <!-- Before & After Layout -->
              <div class="relative max-w-xs sm:max-w-md mx-auto">
                <!-- Main Generated Card -->
                <div
                  class="relative z-10 overflow-hidden rounded-2xl shadow-xl ring-1 ring-gray-200/70"
                  style="aspect-ratio: 5/7"
                >
                  <img
                    :src="item.generatedSrc"
                    :alt="item.generatedAlt"
                    class="h-full w-full object-contain bg-white"
                    loading="lazy"
                    decoding="async"
                  />
                  <!-- "Generated" Badge -->
                  <div
                    class="absolute top-3 right-3 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 px-3 py-1 text-xs font-semibold text-white shadow-lg"
                  >
                    Generated
                  </div>
                </div>

                <!-- Original Photo - Tilted and Overlapping -->
                <div
                  class="absolute -bottom-4 left-0 sm:-left-4 z-20 transform -rotate-12 transition-transform duration-300 hover:rotate-0 hover:scale-110"
                >
                  <div
                    class="overflow-hidden rounded-xl shadow-2xl ring-2 ring-white w-20 h-24"
                  >
                    <img
                      :src="item.originalSrc"
                      :alt="item.originalAlt"
                      class="h-full w-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <!-- "Original" Label -->
                  <div
                    class="absolute -bottom-2 -right-2 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 px-2 py-0.5 text-xs font-semibold text-white shadow-lg"
                  >
                    Original
                  </div>
                </div>
              </div>

              <!-- Card Info -->
              <div class="text-center space-y-2">
                <h3 class="text-xl font-bold text-gray-900">
                  {{ item.title }}
                </h3>
                <p class="text-sm text-gray-600 max-w-xs">
                  {{ item.description }}
                </p>
              </div>
            </div>
          </template>
        </UCarousel>
      </div>
    </div>

    <AppFooter />
  </div>
</template>
