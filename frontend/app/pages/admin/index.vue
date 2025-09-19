<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  ssr: false,
});

useHead({
  title: 'Admin · Cards overview',
});

import { apiUrl } from '~/composables/use-api';

type Stage = 'original' | 'generated' | 'upscaled' | 'print';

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

type LoadedAdminCardStage = {
  stage: Stage;
  status: 'ready';
  image: string;
  meta: AdminCardImageMeta;
};

type MissingAdminCardStage = {
  stage: Stage;
  status: 'missing';
  error: string;
};

type AdminCardStage = LoadedAdminCardStage | MissingAdminCardStage;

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
  totalCount: number;
  cards: AdminCard[];
};

type Credentials = {
  username: string;
  password: string;
};

const STORAGE_KEY = 'cardaroo-admin-auth';

const totalCards = ref(0);
const cardCache = ref<Record<number, AdminCard>>({});
const credentials = ref<Credentials | null>(null);
const currentIndex = ref(0);
const isLoading = ref(false);
const authError = ref<string | null>(null);
const isVerifyingStoredCredentials = ref(true);
const form = reactive({ username: '', password: '' });

const isAuthenticated = computed(() => credentials.value !== null);

const stageLabels: Record<Stage, string> = {
  original: 'Original',
  generated: 'Generated',
  upscaled: 'Upscaled',
  print: 'Print-ready',
};

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const formatDate = (value: number) => {
  return dateFormatter.format(new Date(value));
};

const currentCard = computed<AdminCard | null>(() => {
  if (totalCards.value === 0) {
    return null;
  }
  return cardCache.value[currentIndex.value] ?? null;
});

const hasPrevious = computed(() => currentIndex.value > 0);
const hasNext = computed(() => currentIndex.value < totalCards.value - 1);

const positionLabel = computed(() => {
  if (totalCards.value === 0) {
    return '0 / 0';
  }
  const position = Math.min(currentIndex.value + 1, totalCards.value);
  return `${position} / ${totalCards.value}`;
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
  const order: Stage[] = ['original', 'generated', 'upscaled', 'print'];
  return order
    .map((stage) => card.stages.find((entry) => entry.stage === stage))
    .filter((entry): entry is AdminCardStage => Boolean(entry));
});

const isReadyStage = (stage: AdminCardStage): stage is LoadedAdminCardStage =>
  stage.status === 'ready';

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

const resetAdminState = () => {
  totalCards.value = 0;
  cardCache.value = {};
  currentIndex.value = 0;
};

type FetchAdminCardResult =
  | { ok: true; card: AdminCard | null; totalCount: number }
  | { ok: false; unauthorized: boolean };

type LoadCardResult = 'loaded' | 'empty' | 'out-of-range' | 'error';

const fetchAdminCard = async (
  index: number,
  creds: Credentials
): Promise<FetchAdminCardResult> => {
  isLoading.value = true;
  authError.value = null;

  try {
    const safeIndex = Math.max(0, index);
    const params = new URLSearchParams({
      offset: safeIndex.toString(),
      limit: '1',
    });

    const response = await fetch(apiUrl(`/admin/cards?${params.toString()}`), {
      headers: {
        Authorization: toBasicAuthHeader(creds),
      },
    });

    if (response.status === 401) {
      authError.value = 'Invalid credentials. Please try again.';
      clearStoredCredentials();
      credentials.value = null;
      resetAdminState();
      return { ok: false, unauthorized: true };
    }

    if (!response.ok) {
      throw new Error('Failed to load admin cards');
    }

    const data = (await response.json()) as AdminCardsResponse;
    const totalCount = data.totalCount ?? 0;
    totalCards.value = totalCount;

    credentials.value = creds;
    persistCredentials(creds);

    cardCache.value = {};

    if (totalCount === 0) {
      return { ok: true, card: null, totalCount };
    }

    const card = data.cards?.[0] ?? null;

    if (card && safeIndex < totalCount) {
      cardCache.value = {
        [safeIndex]: card,
      };
    }

    return { ok: true, card: card ?? null, totalCount };
  } catch (error) {
    authError.value =
      error instanceof Error ? error.message : 'Failed to load admin cards';
    return { ok: false, unauthorized: false };
  } finally {
    isLoading.value = false;
  }
};

const loadCardWithStoredCredentials = async (
  index: number,
  options: { force?: boolean } = {}
): Promise<LoadCardResult> => {
  if (index < 0) {
    return 'out-of-range';
  }

  if (!options.force && cardCache.value[index]) {
    return 'loaded';
  }

  const creds = credentials.value;
  if (!creds) {
    authError.value = 'Sign in to view admin data.';
    return 'error';
  }

  const result = await fetchAdminCard(index, creds);
  if (!result.ok) {
    return 'error';
  }

  if (result.totalCount === 0) {
    return 'empty';
  }

  if (index >= result.totalCount) {
    return 'out-of-range';
  }

  return result.card ? 'loaded' : 'error';
};

const ensureCurrentIndexWithinBounds = async () => {
  if (totalCards.value === 0) {
    currentIndex.value = 0;
    return;
  }

  if (currentIndex.value < 0) {
    currentIndex.value = 0;
    if (!cardCache.value[0]) {
      await loadCardWithStoredCredentials(0, { force: true });
    }
  }

  if (currentIndex.value >= totalCards.value) {
    const fallbackIndex = totalCards.value - 1;
    currentIndex.value = fallbackIndex;
    if (!cardCache.value[fallbackIndex]) {
      const status = await loadCardWithStoredCredentials(fallbackIndex, {
        force: true,
      });
      if (status === 'empty') {
        currentIndex.value = 0;
      }
    }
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
  resetAdminState();
  const result = await fetchAdminCard(0, creds);
  if (result.ok) {
    await ensureCurrentIndexWithinBounds();
    form.password = '';
  }
};

const logout = () => {
  credentials.value = null;
  resetAdminState();
  form.password = '';
  clearStoredCredentials();
};

const refresh = async () => {
  if (!credentials.value) {
    authError.value = 'Sign in to refresh admin data.';
    return;
  }

  const index = currentIndex.value;
  const result = await fetchAdminCard(index, credentials.value);
  if (!result.ok) {
    return;
  }

  if (result.totalCount === 0) {
    currentIndex.value = 0;
    return;
  }

  if (!result.card) {
    const fallbackIndex = Math.min(result.totalCount - 1, index);
    if (fallbackIndex >= 0) {
      const status = await loadCardWithStoredCredentials(fallbackIndex, {
        force: true,
      });
      if (status === 'loaded') {
        currentIndex.value = fallbackIndex;
        return;
      }

      if (status === 'empty') {
        currentIndex.value = 0;
        return;
      }
    }
    await ensureCurrentIndexWithinBounds();
    return;
  }

  await ensureCurrentIndexWithinBounds();
};

const selectPrevious = async () => {
  if (!hasPrevious.value) return;
  const targetIndex = currentIndex.value - 1;
  const status = await loadCardWithStoredCredentials(targetIndex);
  if (status === 'loaded') {
    currentIndex.value = targetIndex;
    return;
  }

  if (status === 'empty') {
    currentIndex.value = 0;
    return;
  }

  await ensureCurrentIndexWithinBounds();
};

const selectNext = async () => {
  if (!hasNext.value) return;
  const targetIndex = currentIndex.value + 1;
  const status = await loadCardWithStoredCredentials(targetIndex);
  if (status === 'loaded') {
    currentIndex.value = targetIndex;
    return;
  }

  if (status === 'empty') {
    currentIndex.value = 0;
    return;
  }

  await ensureCurrentIndexWithinBounds();
};

const imageSrc = (stage: AdminCardStage) => {
  if (!isReadyStage(stage)) return '';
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
          resetAdminState();
          const result = await fetchAdminCard(0, parsed);
          if (result.ok) {
            await ensureCurrentIndexWithinBounds();
          }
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
                {{ totalCards }}
              </p>
            </div>

            <div
              class="flex flex-col gap-3 md:flex-row md:items-center md:justify-end"
            >
              <p
                v-if="totalCards"
                class="text-sm text-gray-500 md:mr-2 md:text-right"
              >
                Viewing {{ positionLabel }}
              </p>

              <div class="flex gap-2">
                <UButton
                  variant="outline"
                  @click="selectPrevious"
                  :disabled="!hasPrevious || isLoading"
                >
                  <Icon name="i-heroicons-arrow-left" class="mr-2" />
                  Previous
                </UButton>
                <UButton
                  variant="outline"
                  @click="selectNext"
                  :disabled="!hasNext || isLoading"
                >
                  Next
                  <Icon name="i-heroicons-arrow-right" class="ml-2" />
                </UButton>
              </div>
            </div>
          </div>
        </div>
      </UCard>

      <div
        v-if="isLoading"
        class="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 text-gray-600"
      >
        <Icon name="i-heroicons-arrow-path" class="h-5 w-5 animate-spin" />
        <span>Loading admin data…</span>
      </div>

      <div
        v-else-if="totalCards === 0"
        class="rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center text-gray-600"
      >
        <p>No cards found yet. Generate a card to see it listed here.</p>
      </div>

      <div
        v-else-if="!currentCard"
        class="rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center text-gray-600"
      >
        <p>Unable to load this card. Try refreshing.</p>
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
                <span
                  v-if="isReadyStage(stage)"
                  class="text-xs uppercase text-gray-500"
                >
                  {{
                    stage.meta.format ? stage.meta.format.toUpperCase() : '—'
                  }}
                </span>
                <span
                  v-else
                  class="text-xs font-medium uppercase text-amber-600"
                >
                  Missing
                </span>
              </div>
            </template>

            <div v-if="isReadyStage(stage)" class="space-y-4">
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
            <div
              v-else
              class="space-y-2 rounded-lg border border-dashed border-amber-300 bg-amber-50 p-4 text-sm text-amber-800"
            >
              <p class="font-medium">
                Unable to load the {{ stageLabels[stage.stage] }} image.
              </p>
              <p class="text-amber-700">
                {{ stage.error }}
              </p>
            </div>
          </UCard>
        </div>
      </template>
    </template>
  </div>
</template>
