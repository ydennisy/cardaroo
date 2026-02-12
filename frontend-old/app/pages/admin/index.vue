<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  ssr: false,
});

useHead({
  title: 'Admin · Dashboard',
});

import {
  toBasicAuthHeader,
  persistAdminCredentials,
  clearStoredAdminCredentials,
  readStoredAdminCredentials,
  type AdminCredentials,
} from '~/utils/admin-auth';

type Credentials = AdminCredentials;

const credentials = useState<Credentials | null>(
  'admin-credentials',
  () => null
);

const form = reactive({ username: '', password: '' });
const authError = ref<string | null>(null);
const isCheckingCredentials = ref(false);
const isVerifyingStoredCredentials = ref(true);

const isAuthenticated = computed(() => credentials.value !== null);

const links = [
  {
    label: 'Cards overview',
    description: 'Browse generated images, prompts, and metadata.',
    to: '/admin/cards',
    icon: 'i-heroicons-photo',
  },
  {
    label: 'Prompt lab',
    description: 'Test custom prompts and upload reference images.',
    to: '/admin/prompts',
    icon: 'i-heroicons-beaker',
  },
  {
    label: 'Test tools',
    description: 'Run quality assurance tools for admin workflows.',
    to: '/admin/test',
    icon: 'i-heroicons-wrench-screwdriver',
  },
  {
    label: 'Design system',
    description: 'Review internal UI components and tokens.',
    to: '/admin/design-system',
    icon: 'i-heroicons-swatch',
  },
  {
    label: 'Facebook',
    description: 'Manage Facebook-specific assets and previews.',
    to: '/admin/facebook',
    icon: 'i-heroicons-globe-alt',
  },
] as const;

const verifyCredentials = async (
  creds: Credentials
): Promise<'ok' | 'unauthorized' | 'error'> => {
  try {
    const params = new URLSearchParams({ offset: '0', limit: '1' });
    const response = await fetch(apiUrl(`/admin/cards?${params.toString()}`), {
      headers: {
        Authorization: toBasicAuthHeader(creds),
      },
    });

    if (response.status === 401) {
      return 'unauthorized';
    }

    if (!response.ok) {
      return 'error';
    }

    return 'ok';
  } catch (error) {
    console.error('failed to verify admin credentials', error);
    return 'error';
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

  isCheckingCredentials.value = true;
  try {
    const result = await verifyCredentials(creds);
    if (result === 'unauthorized') {
      authError.value = 'Invalid credentials. Please try again.';
      clearStoredAdminCredentials();
      credentials.value = null;
      return;
    }

    if (result === 'error') {
      authError.value = 'Unable to verify admin credentials. Please try again.';
      return;
    }

    credentials.value = creds;
    persistAdminCredentials(creds);
    form.username = username;
    form.password = '';
  } finally {
    isCheckingCredentials.value = false;
  }
};

const logout = () => {
  credentials.value = null;
  clearStoredAdminCredentials();
  form.password = '';
};

onMounted(async () => {
  const stored = readStoredAdminCredentials();
  if (stored?.username && stored.password) {
    form.username = stored.username;
    const result = await verifyCredentials(stored);
    if (result === 'ok') {
      credentials.value = stored;
    } else if (result === 'unauthorized') {
      clearStoredAdminCredentials();
    } else {
      authError.value =
        'Unable to verify stored credentials. Please sign in again.';
    }
  }
  isVerifyingStoredCredentials.value = false;
});
</script>

<template>
  <div class="space-y-6">
    <UCard>
      <template #header>
        <div class="space-y-1">
          <h1 class="text-xl font-semibold text-gray-900">Admin access</h1>
          <p class="text-sm text-gray-500">
            Sign in to unlock the administrative tools for generated cards and
            prompts.
          </p>
        </div>
      </template>

      <div
        v-if="isVerifyingStoredCredentials || isCheckingCredentials"
        class="flex items-center gap-3 text-gray-600"
      >
        <Icon name="i-heroicons-arrow-path" class="h-5 w-5 animate-spin" />
        <span>Verifying credentials…</span>
      </div>

      <template v-else-if="!isAuthenticated">
        <UAlert
          v-if="authError"
          color="error"
          variant="soft"
          :description="authError"
          class="mb-6"
        />

        <form @submit.prevent="login" class="space-y-6">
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
      </template>

      <template v-else>
        <div
          class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
        >
          <div>
            <p class="text-sm text-gray-500">Signed in as</p>
            <p class="text-base font-medium text-gray-900">
              {{ form.username }}
            </p>
          </div>

          <div class="flex gap-2">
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
    </UCard>

    <UCard>
      <template #header>
        <div
          class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between"
        >
          <div class="space-y-1">
            <h2 class="text-lg font-semibold text-gray-900">Admin tools</h2>
            <p class="text-sm text-gray-500">
              Choose where you’d like to go next in the admin experience.
            </p>
          </div>

          <UButton
            v-if="isAuthenticated"
            variant="outline"
            color="neutral"
            @click="logout"
          >
            <Icon name="i-heroicons-arrow-left-end-on-rectangle" class="mr-2" />
            Sign out
          </UButton>
        </div>
      </template>

      <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          :to="isAuthenticated ? link.to : '/admin'"
          class="flex items-start gap-4 rounded-lg border border-gray-200 bg-white p-4 transition-colors hover:border-purple-200 hover:bg-purple-50"
          :class="{
            'pointer-events-none opacity-60': !isAuthenticated,
          }"
        >
          <div
            class="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100 text-purple-700"
          >
            <Icon :name="link.icon" class="h-5 w-5" />
          </div>
          <div>
            <p class="text-sm font-medium text-gray-900">{{ link.label }}</p>
            <p class="text-sm text-gray-500">{{ link.description }}</p>
          </div>
        </NuxtLink>
      </div>

      <p v-if="!isAuthenticated" class="mt-6 text-sm text-gray-500">
        Sign in above to access these administrative tools.
      </p>
    </UCard>
  </div>
</template>
