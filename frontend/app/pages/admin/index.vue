<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  ssr: false,
});

useHead({
  title: 'Admin · Cards overview',
});

import { apiUrl } from '~/composables/use-api';

type Stage = 'original' | 'generated' | 'upscaled';

type AdminCardImageMeta = {
  format: string | null;
  width: number | null;
  height: number | null;
  sizeBytes: number;
  megabytes: number;
  pixels: number | null;
  aspectRatio: number | null;
  aspectRatioLabel: string | null;
};

type AdminCardStage = {
  stage: Stage;
  image: string;
  meta: AdminCardImageMeta;
};

type AdminCard = {
  id: string;
  description: string;
  occasion: string;
  customOccasion: string | null;
  artStyle: string;
  customStyle: string | null;
  createdAt: number;
  updatedAt: number;
  prompt: string;
  stages: AdminCardStage[];
};

type AdminCardsResponse = {
  cards: AdminCard[];
};

type Credentials = {
  username: string;
  password: string;
};

const STORAGE_KEY = 'cardaroo-admin-auth';

const cards = ref<AdminCard[]>([]);
const credentials = ref<Credentials | null>(null);
const selectedCardId = ref<string | undefined>(undefined);
const isLoading = ref(false);
const authError = ref<string | null>(null);
const isVerifyingStoredCredentials = ref(true);
const form = reactive({ username: '', password: '' });

const isAuthenticated = computed(() => credentials.value !== null);

const stageLabels: Record<Stage, string> = {
  original: 'Original',
  generated: 'Generated',
  upscaled: 'Upscaled',
};

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const formatDate = (value: number) => {
  return dateFormatter.format(new Date(value));
};

const cardOptions = computed(() =>
  cards.value.map((card) => ({
    label: `${formatDate(card.createdAt)} · ${card.description}`,
    value: card.id,
  }))
);

const currentCard = computed<AdminCard | null>(() => {
  if (cards.value.length === 0) {
    return null;
  }

  if (!selectedCardId.value) {
    return cards.value[0] ?? null;
  }

  const match = cards.value.find((card) => card.id === selectedCardId.value);
  return match ?? cards.value[0] ?? null;
});

const currentIndex = computed(() => {
  if (!selectedCardId.value) {
    return cards.value.length > 0 ? 0 : -1;
  }
  return cards.value.findIndex((card) => card.id === selectedCardId.value);
});

const hasPrevious = computed(() => currentIndex.value > 0);
const hasNext = computed(
  () => currentIndex.value >= 0 && currentIndex.value < cards.value.length - 1
);

const positionLabel = computed(() => {
  if (cards.value.length === 0) {
    return '0 / 0';
  }
  if (currentIndex.value < 0) {
    return `0 / ${cards.value.length}`;
  }
  return `${currentIndex.value + 1} / ${cards.value.length}`;
});

const createdAtDisplay = computed(() =>
  currentCard.value ? formatDate(currentCard.value.createdAt) : ''
);

const updatedAtDisplay = computed(() => {
  if (!currentCard.value) return '';
  if (currentCard.value.updatedAt !== currentCard.value.createdAt) {
    return formatDate(currentCard.value.updatedAt);
  }
  return '';
});

const occasionDisplay = computed(() => {
  if (!currentCard.value) return '';
  const custom = currentCard.value.customOccasion?.trim();
  return custom && custom.length > 0 ? custom : currentCard.value.occasion;
});

const artStyleDisplay = computed(() => {
  if (!currentCard.value) return '';
  const custom = currentCard.value.customStyle?.trim();
  return custom && custom.length > 0 ? custom : currentCard.value.artStyle;
});

const orderedStages = computed(() => {
  const card = currentCard.value;
  if (!card) return [] as AdminCardStage[];
  const order: Stage[] = ['original', 'generated', 'upscaled'];
  return order
    .map((stage) => card.stages.find((entry) => entry.stage === stage))
    .filter((entry): entry is AdminCardStage => Boolean(entry));
});

const toBasicAuthHeader = (creds: Credentials) => {
  const raw = `${creds.username}:${creds.password}`;
  const encoder = new TextEncoder();
  const bytes = encoder.encode(raw);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return `Basic ${btoa(binary)}`;
};

const persistCredentials = (creds: Credentials) => {
  if (process.client) {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(creds));
  }
};

const clearStoredCredentials = () => {
  if (process.client) {
    sessionStorage.removeItem(STORAGE_KEY);
  }
};

const fetchCards = async (creds: Credentials): Promise<boolean> => {
  isLoading.value = true;
  authError.value = null;

  try {
    const response = await fetch(apiUrl('/admin/cards'), {
      headers: {
        Authorization: toBasicAuthHeader(creds),
      },
    });

    if (response.status === 401) {
      authError.value = 'Invalid credentials. Please try again.';
      clearStoredCredentials();
      credentials.value = null;
      cards.value = [];
      selectedCardId.value = undefined;
      return false;
    }

    if (!response.ok) {
      throw new Error('Failed to load admin cards');
    }

    const data = (await response.json()) as AdminCardsResponse;
    const nextCards = data.cards ?? [];
    const previousId = selectedCardId.value;
    cards.value = nextCards;

    if (nextCards.length === 0) {
      selectedCardId.value = undefined;
    } else if (previousId && nextCards.some((card) => card.id === previousId)) {
      selectedCardId.value = previousId;
    } else {
      const fallbackCard = nextCards[0];
      selectedCardId.value = fallbackCard ? fallbackCard.id : undefined;
    }

    credentials.value = creds;
    persistCredentials(creds);
    return true;
  } catch (error) {
    authError.value =
      error instanceof Error ? error.message : 'Failed to load admin cards';
    return false;
  } finally {
    isLoading.value = false;
  }
};

const login = async () => {
  authError.value = null;
  const username = form.username.trim();
  const password = form.password;
  if (!username || !password) {
    authError.value = 'Enter your admin username and password to continue.';
    return;
  }

  const creds = { username, password } satisfies Credentials;
  const ok = await fetchCards(creds);
  if (ok) {
    form.password = '';
  }
};

const logout = () => {
  credentials.value = null;
  cards.value = [];
  selectedCardId.value = undefined;
  form.password = '';
  clearStoredCredentials();
};

const refresh = async () => {
  if (!credentials.value) {
    authError.value = 'Sign in to refresh admin data.';
    return;
  }
  await fetchCards(credentials.value);
};

const selectPrevious = () => {
  if (!hasPrevious.value) return;
  const previous = cards.value[currentIndex.value - 1];
  if (previous) {
    selectedCardId.value = previous.id;
  }
};

const selectNext = () => {
  if (!hasNext.value) return;
  const next = cards.value[currentIndex.value + 1];
  if (next) {
    selectedCardId.value = next.id;
  }
};

const imageSrc = (stage: AdminCardStage) => {
  const format = stage.meta.format ?? 'png';
  return `data:image/${format};base64,${stage.image}`;
};

const formatDimensions = (meta: AdminCardImageMeta) => {
  if (meta.width && meta.height) {
    return `${meta.width} × ${meta.height}`;
  }
  return '—';
};

const formatAspectRatioValue = (meta: AdminCardImageMeta) => {
  const decimal =
    meta.aspectRatio !== null ? meta.aspectRatio.toFixed(3) : null;
  if (meta.aspectRatioLabel && decimal) {
    return `${meta.aspectRatioLabel} (${decimal})`;
  }
  if (meta.aspectRatioLabel) {
    return meta.aspectRatioLabel;
  }
  if (decimal) {
    return decimal;
  }
  return '—';
};

const formatPixels = (meta: AdminCardImageMeta) => {
  if (!meta.pixels) return '—';
  return `${meta.pixels.toLocaleString()} px`;
};

const formatFileSize = (meta: AdminCardImageMeta) => {
  const megabytes = meta.megabytes.toFixed(2);
  const bytes = meta.sizeBytes.toLocaleString();
  return `${megabytes} MB (${bytes} bytes)`;
};

onMounted(async () => {
  if (process.client) {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as Credentials;
        if (parsed?.username && parsed?.password) {
          await fetchCards(parsed);
        }
      } catch {
        clearStoredCredentials();
      }
    }
  }
  isVerifyingStoredCredentials.value = false;
});
</script>

<template>
  <div class="space-y-6">
    <UCard v-if="!isAuthenticated">
      <template #header>
        <div class="space-y-1">
          <h1 class="text-xl font-semibold text-gray-900">Admin access</h1>
          <p class="text-sm text-gray-500">
            Enter your basic auth credentials to view generated cards.
          </p>
        </div>
      </template>

      <div
        v-if="isVerifyingStoredCredentials || isLoading"
        class="flex items-center gap-3 text-gray-600"
      >
        <Icon name="i-heroicons-arrow-path" class="h-5 w-5 animate-spin" />
        <span>Checking credentials…</span>
      </div>

      <form v-else @submit.prevent="login" class="space-y-6">
        <UAlert
          v-if="authError"
          color="error"
          variant="soft"
          :description="authError"
        />

        <div class="grid gap-4">
          <UFormField label="Username">
            <UInput
              v-model="form.username"
              placeholder="Enter admin username"
              autocomplete="username"
            />
          </UFormField>

          <UFormField label="Password">
            <UInput
              v-model="form.password"
              type="password"
              placeholder="Enter admin password"
              autocomplete="current-password"
            />
          </UFormField>
        </div>

        <div class="flex justify-end gap-3">
          <UButton type="submit">
            <Icon name="i-heroicons-lock-closed" class="mr-2" />
            Sign in
          </UButton>
        </div>
      </form>
    </UCard>

    <template v-else>
      <UCard>
        <template #header>
          <div
            class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between"
          >
            <div class="space-y-1">
              <h1 class="text-xl font-semibold text-gray-900">
                Cards overview
              </h1>
              <p class="text-sm text-gray-500">
                Browse generated images, prompts, and metadata.
              </p>
            </div>
            <div class="flex gap-2">
              <UButton variant="outline" @click="refresh" :disabled="isLoading">
                <Icon name="i-heroicons-arrow-path" class="mr-2" />
                Refresh
              </UButton>
              <UButton variant="outline" color="neutral" @click="logout">
                <Icon
                  name="i-heroicons-arrow-left-end-on-rectangle"
                  class="mr-2"
                />
                Sign out
              </UButton>
            </div>
          </div>
        </template>

        <div class="space-y-4">
          <UAlert
            v-if="authError"
            color="error"
            variant="soft"
            :description="authError"
          />

          <div
            class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
          >
            <div>
              <p class="text-sm text-gray-600">Total cards</p>
              <p class="text-2xl font-semibold text-gray-900">
                {{ cards.length }}
              </p>
            </div>

            <div class="flex flex-col gap-3 md:flex-row md:items-center">
              <USelect
                v-model="selectedCardId"
                :items="cardOptions"
                placeholder="Select a card"
                class="md:min-w-[320px]"
              />

              <div class="flex gap-2">
                <UButton
                  variant="outline"
                  @click="selectPrevious"
                  :disabled="!hasPrevious"
                >
                  <Icon name="i-heroicons-arrow-left" class="mr-2" />
                  Previous
                </UButton>
                <UButton
                  variant="outline"
                  @click="selectNext"
                  :disabled="!hasNext"
                >
                  Next
                  <Icon name="i-heroicons-arrow-right" class="ml-2" />
                </UButton>
              </div>
            </div>
          </div>

          <p v-if="cards.length" class="text-sm text-gray-500">
            Viewing {{ positionLabel }}
          </p>
        </div>
      </UCard>

      <div
        v-if="isLoading"
        class="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 text-gray-600"
      >
        <Icon name="i-heroicons-arrow-path" class="h-5 w-5 animate-spin" />
        <span>Loading cards…</span>
      </div>

      <div
        v-else-if="cards.length === 0"
        class="rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center text-gray-600"
      >
        <p>No cards found yet. Generate a card to see it listed here.</p>
      </div>

      <template v-else>
        <UCard>
          <template #header>
            <div class="flex flex-col gap-1">
              <h2 class="text-lg font-semibold text-gray-900">Card details</h2>
              <p class="text-sm text-gray-500">
                Created {{ createdAtDisplay }}
                <span v-if="updatedAtDisplay"
                  >· Updated {{ updatedAtDisplay }}</span
                >
              </p>
            </div>
          </template>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <p
                class="text-xs font-semibold uppercase tracking-wide text-gray-500"
              >
                Card ID
              </p>
              <p class="font-mono text-sm text-gray-900 break-all">
                {{ currentCard?.id }}
              </p>
            </div>

            <div>
              <p
                class="text-xs font-semibold uppercase tracking-wide text-gray-500"
              >
                Occasion
              </p>
              <p class="text-sm text-gray-900">{{ occasionDisplay }}</p>
              <p
                v-if="currentCard?.customOccasion"
                class="text-xs text-gray-500"
              >
                Base occasion: {{ currentCard.occasion }}
              </p>
            </div>

            <div>
              <p
                class="text-xs font-semibold uppercase tracking-wide text-gray-500"
              >
                Art style
              </p>
              <p class="text-sm text-gray-900">{{ artStyleDisplay }}</p>
              <p v-if="currentCard?.customStyle" class="text-xs text-gray-500">
                Base style: {{ currentCard.artStyle }}
              </p>
            </div>

            <div>
              <p
                class="text-xs font-semibold uppercase tracking-wide text-gray-500"
              >
                Description
              </p>
              <p class="text-sm text-gray-900 whitespace-pre-line">
                {{ currentCard?.description || '—' }}
              </p>
            </div>
          </div>
        </UCard>

        <UCard>
          <template #header>
            <div class="flex items-center justify-between">
              <h2 class="text-lg font-semibold text-gray-900">Prompt</h2>
              <span
                class="text-xs font-medium uppercase tracking-wide text-gray-500"
              >
                Generated
              </span>
            </div>
          </template>

          <pre
            class="whitespace-pre-wrap rounded-lg border border-gray-200 bg-gray-50 p-4 font-mono text-sm text-gray-900"
            >{{ currentCard?.prompt }}</pre
          >
        </UCard>

        <div class="grid gap-6 lg:grid-cols-3">
          <UCard v-for="stage in orderedStages" :key="stage.stage">
            <template #header>
              <div class="flex items-center justify-between">
                <h3 class="text-base font-semibold text-gray-900">
                  {{ stageLabels[stage.stage] }} image
                </h3>
                <span class="text-xs uppercase text-gray-500">
                  {{
                    stage.meta.format ? stage.meta.format.toUpperCase() : '—'
                  }}
                </span>
              </div>
            </template>

            <div class="space-y-4">
              <div
                class="overflow-hidden rounded-lg border border-gray-200 bg-gray-50 p-2"
              >
                <img
                  :src="imageSrc(stage)"
                  :alt="`${stageLabels[stage.stage]} stage`"
                  class="mx-auto h-64 w-full max-w-full object-contain"
                />
              </div>

              <dl class="space-y-2 text-sm">
                <div class="flex items-center justify-between gap-4">
                  <dt class="text-gray-500">Dimensions</dt>
                  <dd class="font-medium text-gray-900">
                    {{ formatDimensions(stage.meta) }}
                  </dd>
                </div>
                <div class="flex items-center justify-between gap-4">
                  <dt class="text-gray-500">Aspect ratio</dt>
                  <dd class="font-medium text-gray-900">
                    {{ formatAspectRatioValue(stage.meta) }}
                  </dd>
                </div>
                <div class="flex items-center justify-between gap-4">
                  <dt class="text-gray-500">Pixels</dt>
                  <dd class="font-medium text-gray-900">
                    {{ formatPixels(stage.meta) }}
                  </dd>
                </div>
                <div class="flex items-center justify-between gap-4">
                  <dt class="text-gray-500">File size</dt>
                  <dd class="font-medium text-gray-900">
                    {{ formatFileSize(stage.meta) }}
                  </dd>
                </div>
              </dl>
            </div>
          </UCard>
        </div>
      </template>
    </template>
  </div>
</template>
