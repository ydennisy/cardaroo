<script setup>
const carouselItemClass = 'basis-full sm:basis-1/2 lg:basis-1/3 px-2';

const sampleCardImages = [
  {
    src: '/sample-cards/birthday-balloons.svg',
    alt: 'Festive birthday greeting card with colorful balloons.',
    title: 'Birthday Balloons',
    description:
      'Bright gradients and balloons capture the excitement of birthday celebrations.',
    class: carouselItemClass,
  },
  {
    src: '/sample-cards/anniversary-bouquet.svg',
    alt: 'Romantic anniversary card with modern floral illustration.',
    title: 'Anniversary Bouquet',
    description:
      'Soft florals and warm tones for celebrating everlasting love.',
    class: carouselItemClass,
  },
  {
    src: '/sample-cards/thank-you-notes.svg',
    alt: 'Thank you card with layered notes and green palette.',
    title: 'Thoughtful Thanks',
    description:
      'A handwritten inspired layout that says thank you with heart.',
    class: carouselItemClass,
  },
  {
    src: '/sample-cards/holiday-cheer.svg',
    alt: 'Holiday card featuring snowy mountains and moonlit sky.',
    title: 'Holiday Cheer',
    description:
      'Wintry blues and sparkling snow for festive seasonal greetings.',
    class: carouselItemClass,
  },
  {
    src: '/sample-cards/graduation-stars.svg',
    alt: 'Graduation card with golden stars over deep blue background.',
    title: 'Graduation Stars',
    description: 'Bold contrast and celebratory stars welcome new adventures.',
    class: carouselItemClass,
  },
  {
    src: '/sample-cards/new-baby-stars.svg',
    alt: 'New baby card with soft pastel clouds and stars.',
    title: 'Welcome Little One',
    description: 'Gentle hues and dreamy shapes celebrate growing families.',
    class: carouselItemClass,
  },
];

const carouselAutoplay = {
  delay: 4000,
  stopOnInteraction: false,
};

const carouselUi = {
  container: 'gap-4',
  dots: 'mt-8 flex justify-center gap-2',
  dot: 'h-2.5 w-2.5 rounded-full bg-gray-300 transition-all duration-300 data-[state=active]:w-6 data-[state=active]:bg-blue-500',
};
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
    <AppHeader />

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Hero Section -->
      <div class="text-center mb-12">
        <h2 class="text-4xl font-bold text-gray-900 mb-4">
          Create Personalized Greetings Cards in Seconds
        </h2>
        <p class="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
          Upload a photo, describe your vision, and create the perfect greetings
          card. Send as free e-card or order premium printed cards to be
          delivered to your special someone!
        </p>
      </div>

      <!-- Sample Cards Carousel -->
      <div class="rounded-2xl bg-white/70 p-6 shadow-xl backdrop-blur sm:p-10">
        <UCarousel
          :items="sampleCardImages"
          :autoplay="carouselAutoplay"
          :ui="carouselUi"
          loop
          dots
          class="w-full"
        >
          <template #default="{ item }">
            <div class="flex h-full flex-col items-center gap-4">
              <div
                class="w-full overflow-hidden rounded-2xl shadow-lg ring-1 ring-gray-200/70"
              >
                <img
                  :src="item.src"
                  :alt="item.alt"
                  class="h-64 w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div class="text-center">
                <h3 class="text-lg font-semibold text-gray-900">
                  {{ item.title }}
                </h3>
                <p class="text-sm text-gray-600">
                  {{ item.description }}
                </p>
              </div>
            </div>
          </template>
        </UCarousel>
      </div>

      <div class="mt-12 text-center">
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
