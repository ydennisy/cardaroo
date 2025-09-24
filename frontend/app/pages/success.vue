<script setup lang="ts">
const route = useRoute();
const { gtag } = useGtag();

const cardId = computed(() => {
  const value = route.query.card_id;
  return typeof value === 'string' ? value : null;
});

const sessionId = computed(() => {
  const value = route.query.session_id;
  return typeof value === 'string' ? value : null;
});

onMounted(() => {
  gtag('event', 'purchase_complete', {
    card_id: cardId.value,
    session_id: sessionId.value,
  });
});
</script>

<template>
  <div
    class="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex flex-col"
  >
    <AppHeader />

    <div class="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex-grow">
      <div class="bg-white rounded-xl shadow-lg p-8 text-center">
        <!-- Success Icon -->
        <div
          class="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-6"
        >
          <Icon name="i-heroicons-check" class="h-8 w-8 text-green-600" />
        </div>

        <!-- Success Message -->
        <h1 class="text-3xl font-bold text-gray-900 mb-4">
          Order Successful! 🎉
        </h1>

        <p class="text-lg text-gray-600 mb-6">
          Thank you for your order! Your personalized greeting card is being
          processed.
        </p>

        <div class="bg-green-50 border border-green-200 rounded-lg p-6 mb-8">
          <h2 class="text-lg font-semibold text-green-800 mb-2">
            What happens next?
          </h2>
          <ul class="text-sm text-green-700 space-y-2 text-left">
            <li class="flex items-start">
              <Icon
                name="i-heroicons-check-circle"
                class="h-4 w-4 text-green-600 mt-0.5 mr-2 flex-shrink-0"
              />
              Your payment has been processed successfully
            </li>
            <li class="flex items-start">
              <Icon
                name="i-heroicons-check-circle"
                class="h-4 w-4 text-green-600 mt-0.5 mr-2 flex-shrink-0"
              />
              Your card will be professionally printed within 1-2 business days
            </li>
            <li class="flex items-start">
              <Icon
                name="i-heroicons-check-circle"
                class="h-4 w-4 text-green-600 mt-0.5 mr-2 flex-shrink-0"
              />
              You'll receive tracking information via email once shipped
            </li>
            <li class="flex items-start">
              <Icon
                name="i-heroicons-check-circle"
                class="h-4 w-4 text-green-600 mt-0.5 mr-2 flex-shrink-0"
              />
              Your card should arrive according to your selected shipping method
            </li>
          </ul>
        </div>

        <!-- Session ID (for debugging/support) -->
        <div v-if="sessionId" class="text-xs text-gray-500 mb-6">
          Order Reference: {{ sessionId }}
        </div>

        <!-- Actions -->
        <div class="space-y-4">
          <UButton @click="$router.push('/create')" size="lg" class="w-full">
            <Icon name="i-heroicons-sparkles" class="mr-2" />
            Create Another Card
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
            Need help? Contact us at
            <a
              href="mailto:support@gcards.com"
              class="text-blue-600 hover:underline"
            >
              support@gcards.com
            </a>
          </p>
        </div>
      </div>
    </div>

    <AppFooter />
  </div>
</template>
