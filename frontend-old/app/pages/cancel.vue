<script setup lang="ts">
const route = useRoute();
const { gtag } = useGtag();

const cardId = computed(() => {
  const value = route.query.card_id;
  return typeof value === 'string' ? value : null;
});

onMounted(() => {
  gtag('event', 'purchase_cancelled', {
    card_id: cardId.value,
  });
});
</script>

<template>
  <div
    class="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex flex-col"
  >
    <AppHeader />

    <div class="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex-grow">
      <div class="bg-white rounded-xl shadow-lg p-8 text-center">
        <!-- Cancel Icon -->
        <div
          class="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 mb-6"
        >
          <Icon name="i-heroicons-x-mark" class="h-8 w-8 text-red-600" />
        </div>

        <!-- Cancel Message -->
        <h1 class="text-3xl font-bold text-gray-900 mb-4">Payment Cancelled</h1>

        <p class="text-lg text-gray-600 mb-8">
          Your payment was cancelled. No charges were made to your account.
        </p>

        <div class="bg-orange-50 border border-orange-200 rounded-lg p-6 mb-8">
          <h2 class="text-lg font-semibold text-orange-800 mb-2">What now?</h2>
          <ul class="text-sm text-orange-700 space-y-2 text-left">
            <li class="flex items-start">
              <Icon
                name="i-heroicons-information-circle"
                class="h-4 w-4 text-orange-600 mt-0.5 mr-2 flex-shrink-0"
              />
              Your card design is still saved and ready to order
            </li>
            <li class="flex items-start">
              <Icon
                name="i-heroicons-information-circle"
                class="h-4 w-4 text-orange-600 mt-0.5 mr-2 flex-shrink-0"
              />
              You can try the payment process again at any time
            </li>
            <li class="flex items-start">
              <Icon
                name="i-heroicons-information-circle"
                class="h-4 w-4 text-orange-600 mt-0.5 mr-2 flex-shrink-0"
              />
              Consider sending as a free e-card instead
            </li>
          </ul>
        </div>

        <!-- Actions -->
        <div class="space-y-4">
          <UButton @click="$router.go(-1)" size="lg" class="w-full">
            <Icon name="i-heroicons-arrow-left" class="mr-2" />
            Try Payment Again
          </UButton>

          <UButton
            @click="$router.push('/create')"
            variant="outline"
            size="lg"
            class="w-full"
          >
            <Icon name="i-heroicons-sparkles" class="mr-2" />
            Create New Card
          </UButton>

          <UButton
            @click="$router.push('/')"
            variant="outline"
            size="lg"
            class="w-full"
          >
            <Icon name="i-heroicons-home" class="mr-2" />
            Back to Home
          </UButton>
        </div>

        <!-- Support -->
        <div class="mt-8 pt-6 border-t border-gray-200">
          <p class="text-sm text-gray-500">
            Having trouble with payment? Contact us at
            <a
              href="mailto:hello@cardaroo.shop"
              class="text-blue-600 hover:underline"
            >
              hello@cardaroo.shop
            </a>
          </p>
        </div>
      </div>
    </div>

    <AppFooter />
  </div>
</template>
