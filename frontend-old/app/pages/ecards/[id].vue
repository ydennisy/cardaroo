<script setup lang="ts">
interface ApiEcard {
  id: string;
  cardId: string;
  from: string;
  to: string;
  message: string;
  image: string;
  imageUrl: string;
  sentAt: string;
}

const route = useRoute();
const router = useRouter();

const id = computed(() => route.params.id as string);
const storeUrl = 'https://cardaroo.shop';

const fetchKey = `ecard-${id.value}`;

const { data, pending, error } = await useFetch<{ ecard: ApiEcard }>(
  () => apiUrl(`/ecards/${id.value}`),
  {
    key: fetchKey,
  }
);

const ecard = computed(() => data.value?.ecard ?? null);

const imageSrc = computed(() => {
  if (!ecard.value) return '';
  if (ecard.value.imageUrl) return ecard.value.imageUrl;
  if (ecard.value.image) return `data:image/png;base64,${ecard.value.image}`;
  return '';
});

const sentAtLabel = computed(() => {
  if (!ecard.value?.sentAt) return '';
  const date = new Date(ecard.value.sentAt);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(date);
});

const sentSubtitle = computed(() => {
  return sentAtLabel.value
    ? `Sent on ${sentAtLabel.value}`
    : 'Sent with love from Cardaroo';
});

const handleCreateCard = () => {
  router.push('/create');
};

const errorStatus = computed(() => {
  const err = error.value;
  if (err && typeof err === 'object' && 'statusCode' in err) {
    const status = Reflect.get(err, 'statusCode');
    return typeof status === 'number' ? status : null;
  }
  return null;
});

const errorMessage = computed(() => {
  if (!error.value) return '';
  if (errorStatus.value === 404) {
    return 'We could not find this e-card. It may have expired or been removed.';
  }
  return 'Something went wrong while loading this e-card. Please try again later.';
});
</script>

<template>
  <div
    class="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex flex-col"
  >
    <!-- Header -->
    <AppHeader />

    <!-- Content -->
    <UContainer class="py-12 flex-grow">
      <div class="flex justify-center">
        <UCard class="max-w-3xl w-full shadow-xl">
          <!-- Loading State -->
          <div v-if="pending" class="py-16 text-center space-y-4">
            <Icon
              name="i-heroicons-sparkles"
              class="h-10 w-10 mx-auto text-purple-400 animate-bounce"
            />
            <p class="text-lg text-gray-600">
              Getting your Cardaroo e-card ready...
            </p>
          </div>

          <!-- Error State -->
          <div v-else-if="error" class="py-16">
            <UAlert
              color="error"
              variant="subtle"
              title="We hit a snag"
              :description="errorMessage"
              class="mb-6"
            />
            <div class="flex flex-col sm:flex-row gap-4 justify-center">
              <UButton color="primary" @click="handleCreateCard">
                <Icon name="i-heroicons-sparkles" class="mr-2" />
                Design your own card
              </UButton>
              <UButton variant="outline" :href="storeUrl" target="_blank">
                Visit cardaroo.shop
              </UButton>
            </div>
          </div>

          <!-- E-card Content -->
          <div v-else-if="ecard" class="space-y-8">
            <!-- Hero -->
            <section>
              <h1 class="text-3xl font-bold text-gray-900 text-center">
                You've received a Cardaroo e-card!
              </h1>
            </section>

            <!-- Card Image -->
            <section
              v-if="imageSrc"
              class="rounded-2xl overflow-hidden shadow-md"
            >
              <img
                :src="imageSrc"
                alt="Personalized greetings card"
                class="w-full max-h-[500px] object-contain mx-auto"
              />
            </section>

            <!-- Message -->
            <section
              class="bg-purple-50 border border-purple-100 rounded-xl p-6"
            >
              <div class="flex flex-col gap-2">
                <div
                  class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <span class="text-sm uppercase tracking-wide text-purple-500">
                    From
                  </span>
                  <span class="text-base font-medium text-gray-900">
                    {{ ecard.from }}
                  </span>
                </div>
                <div
                  class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <span class="text-sm uppercase tracking-wide text-purple-500">
                    To
                  </span>
                  <span class="text-base font-medium text-gray-900">
                    {{ ecard.to }}
                  </span>
                </div>
                <div
                  class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <span class="text-sm uppercase tracking-wide text-purple-500">
                    Sent
                  </span>
                  <span class="text-base font-medium text-gray-900">
                    {{ sentAtLabel || 'with love from Cardaroo' }}
                  </span>
                </div>
              </div>
              <div class="mt-6">
                <h2 class="text-lg font-semibold text-gray-900 mb-3">
                  Their message for you
                </h2>
                <p
                  class="text-gray-700 text-base whitespace-pre-line leading-relaxed"
                >
                  {{ ecard.message }}
                </p>
              </div>
            </section>

            <!-- Call to Action -->
            <section class="text-center space-y-4">
              <h2 class="text-2xl font-semibold text-gray-900">
                Feeling inspired?
              </h2>
              <p class="text-gray-600 max-w-2xl mx-auto">
                Cardaroo makes it easy to create heartfelt, one-of-a-kind
                greetings cards. Craft your own in minutes and share the joy.
              </p>
              <div class="flex flex-col sm:flex-row gap-4 justify-center">
                <UButton
                  size="lg"
                  variant="outline"
                  :href="storeUrl"
                  target="_blank"
                >
                  Explore cardaroo.shop
                </UButton>
                <UButton size="lg" color="primary" @click="handleCreateCard">
                  <Icon name="i-heroicons-sparkles" class="mr-2" />
                  Create your own card
                </UButton>
              </div>
            </section>
          </div>

          <!-- Missing -->
          <div v-else class="py-16 text-center space-y-4">
            <p class="text-lg text-gray-600">
              We're not able to display this e-card right now. Please try again
              shortly.
            </p>
            <div class="flex flex-col sm:flex-row gap-4 justify-center">
              <UButton color="primary" @click="handleCreateCard">
                <Icon name="i-heroicons-sparkles" class="mr-2" />
                Design your own card
              </UButton>
              <UButton variant="outline" :href="storeUrl" target="_blank">
                Visit cardaroo.shop
              </UButton>
            </div>
          </div>
        </UCard>
      </div>
    </UContainer>

    <AppFooter />
  </div>
</template>
