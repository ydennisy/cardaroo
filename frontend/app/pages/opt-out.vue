<script setup lang="ts">
const gaOptOut = useCookie<boolean>('ga_optout', {
  sameSite: 'lax',
  path: '/',
  maxAge: 60 * 60 * 24 * 365,
});

const { disableAnalytics, enableAnalytics, gtag } = useGtag();

function optOut() {
  gaOptOut.value = true;
  disableAnalytics();
  gtag('consent', 'update', { analytics_storage: 'denied' });
}

function optIn() {
  gaOptOut.value = false;
  enableAnalytics();

  // Remove the ga-disable cookie that was set during opt-out
  const runtimeConfig = useRuntimeConfig();
  const id = runtimeConfig.public.gtagId;
  document.cookie = `ga-disable-${id}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;`;

  gtag('consent', 'update', { analytics_storage: 'granted' });
}
</script>

<template>
  <div
    class="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex flex-col"
  >
    <AppHeader />

    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-grow">
      <div class="bg-white rounded-xl shadow-lg p-8">
        <div class="max-w-2xl mx-auto">
          <!-- Header -->
          <div class="text-center mb-8">
            <h1 class="text-3xl font-bold text-gray-900 mb-4">
              Analytics Preferences
            </h1>
            <p class="text-lg text-gray-600">
              Manage your data tracking preferences
            </p>
          </div>

          <!-- Current Status -->
          <div
            class="mb-8 p-4 rounded-lg"
            :class="
              gaOptOut
                ? 'bg-red-50 border border-red-200'
                : 'bg-green-50 border border-green-200'
            "
          >
            <div class="flex items-center gap-3">
              <Icon
                :name="
                  gaOptOut ? 'i-heroicons-x-circle' : 'i-heroicons-check-circle'
                "
                :class="gaOptOut ? 'text-red-500' : 'text-green-500'"
                class="h-5 w-5"
              />
              <div>
                <p
                  class="font-medium"
                  :class="gaOptOut ? 'text-red-800' : 'text-green-800'"
                >
                  Current status: {{ gaOptOut ? 'Opted out' : 'Opted in' }}
                </p>
                <p
                  class="text-sm"
                  :class="gaOptOut ? 'text-red-600' : 'text-green-600'"
                >
                  Analytics tracking is
                  {{ gaOptOut ? 'disabled' : 'enabled' }} on this device
                </p>
              </div>
            </div>
          </div>

          <!-- Information Section -->
          <div class="prose max-w-none mb-8">
            <h2 class="text-xl font-semibold text-gray-900 mb-4">
              About our analytics
            </h2>
            <p class="text-gray-600 mb-4">
              We use Google Analytics to understand how our service is used and
              to improve your experience. This helps us run our business
              effectively by providing insights into:
            </p>
            <ul class="text-gray-600 mb-4 list-disc pl-6 space-y-1">
              <li>Which features are most popular</li>
              <li>How users navigate through our app</li>
              <li>Performance metrics to optimize load times</li>
              <li>General usage patterns to guide development</li>
            </ul>
            <p class="text-gray-600 mb-6">
              <strong>Important:</strong> Your opt-out preference is stored
              locally on this device only. If you use multiple devices or clear
              your browser data, you'll need to set your preference again.
            </p>
          </div>

          <!-- Action Buttons -->
          <div class="flex flex-col sm:flex-row gap-4 justify-center">
            <UButton
              v-if="!gaOptOut"
              @click="optOut"
              color="error"
              variant="outline"
              size="lg"
              class="flex-1 sm:flex-none"
            >
              <Icon name="i-heroicons-x-circle" class="mr-2" />
              Disable analytics on this device
            </UButton>

            <UButton
              v-if="gaOptOut"
              @click="optIn"
              color="success"
              size="lg"
              class="flex-1 sm:flex-none"
            >
              <Icon name="i-heroicons-check-circle" class="mr-2" />
              Enable analytics on this device
            </UButton>
          </div>

          <!-- Back Link -->
          <div class="text-center mt-8">
            <NuxtLink
              to="/"
              class="text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              ← Back to home
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <AppFooter />
  </div>
</template>
