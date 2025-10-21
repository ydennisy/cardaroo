<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  ssr: false,
});

useHead({
  title: 'Admin · Prompt lab',
});

import { apiUrl } from '~/composables/use-api';
import {
  toBasicAuthHeader,
  persistAdminCredentials,
  clearStoredAdminCredentials,
  readStoredAdminCredentials,
  type AdminCredentials,
} from '~/utils/admin-auth';

const imageOptions = [
  {
    label: 'Sample 1',
    value:
      'https://www.tu-ilmenau.de/unionline/fileadmin/_processed_/0/0/csm_Person_Yury_Prof_Foto_AnLI_Footgrafie__2_.JPG_5845266f99.jpg',
  },
  {
    label: 'Sample 2',
    value:
      'https://media.cnn.com/api/v1/images/stellar/prod/gettyimages-1419411609-20240305012817824.jpg',
  },
  {
    label: 'Sample 3',
    value:
      'https://ai.google.dev/static/gemini-api/docs/images/imagen/imagen3_long-prompt.png',
  },
] as const;

type Credentials = AdminCredentials;

type VerificationResult = 'ok' | 'unauthorized' | 'error';

const defaultPrompt = [
  'You are designing the front cover for a printed greeting card.',
  'Use the first uploaded photo as the visual reference and match the framing of the second image for final dimensions.',
  'Deliver a polished, print-ready card design with thoughtful composition and typography when appropriate.',
].join('\n');

const credentials = ref<Credentials | null>(null);
const form = reactive({ username: '', password: '' });
const cardForm = reactive({
  description: 'Happy birthday!',
  occasion: 'birthday',
  customOccasion: '',
  artStyle: 'cartoon',
  customStyle: '',
  prompt: defaultPrompt,
});

const selectedImageUrl = ref<string | undefined>(undefined);
const uploadedImage = ref<string | null>(null);
const uploadedFile = ref<File | null>(null);

const isGenerating = ref(false);
const generatedCard = ref<string | null>(null);
const lastCreatedCardId = ref<string | null>(null);
const generationError = ref<string | null>(null);

const authError = ref<string | null>(null);
const isVerifyingStoredCredentials = ref(true);
const isCheckingCredentials = ref(false);

const timer = ref(0);
let timerInterval: ReturnType<typeof setInterval> | null = null;
let startTime: number | null = null;

const isAuthenticated = computed(() => credentials.value !== null);

const startTimer = () => {
  startTime = Date.now();
  timer.value = 0;
  timerInterval = setInterval(() => {
    if (startTime) {
      timer.value = Math.floor((Date.now() - startTime) / 1000);
    }
  }, 1000);
};

const stopTimer = () => {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  if (startTime) {
    timer.value = Math.floor((Date.now() - startTime) / 1000);
  }
};

const resetGenerationState = () => {
  generatedCard.value = null;
  lastCreatedCardId.value = null;
  generationError.value = null;
  timer.value = 0;
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  startTime = null;
};

const setUploadedFile = (file: File) => {
  uploadedFile.value = file;
  const reader = new FileReader();
  reader.onload = (event) => {
    uploadedImage.value = event.target?.result as string;
  };
  reader.readAsDataURL(file);
  resetGenerationState();
};

watch(selectedImageUrl, async (url) => {
  if (!url) return;
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const file = new File([blob], 'sample.jpg', { type: blob.type });
    setUploadedFile(file);
  } catch (error) {
    console.error('failed to load sample image', error);
    uploadedFile.value = null;
    uploadedImage.value = null;
    generationError.value = 'Unable to load the selected sample image. Try another option or upload manually.';
  }
});

const handleFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;
  selectedImageUrl.value = undefined;
  setUploadedFile(file);
  target.value = '';
};

const verifyCredentials = async (
  creds: Credentials
): Promise<VerificationResult> => {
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
  generationError.value = null;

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
  resetGenerationState();
  authError.value = null;
  selectedImageUrl.value = undefined;
  uploadedFile.value = null;
  uploadedImage.value = null;
};

const generateCard = async () => {
  if (!credentials.value) {
    authError.value = 'Sign in to generate cards with custom prompts.';
    return;
  }

  if (!uploadedFile.value) {
    generationError.value = 'Upload an image or select a sample before generating.';
    return;
  }

  const prompt = cardForm.prompt.trim();
  if (!prompt) {
    generationError.value = 'Enter the exact prompt you want to test.';
    return;
  }

  isGenerating.value = true;
  authError.value = null;
  generationError.value = null;
  generatedCard.value = null;
  lastCreatedCardId.value = null;

  startTimer();

  const formData = new FormData();
  formData.append('image', uploadedFile.value);
  formData.append('description', cardForm.description);
  formData.append('occasion', cardForm.occasion);
  formData.append('customOccasion', cardForm.customOccasion);
  formData.append('artStyle', cardForm.artStyle);
  formData.append('customStyle', cardForm.customStyle);
  formData.append('prompt', prompt);

  try {
    const response = await fetch(apiUrl('/admin/cards'), {
      method: 'POST',
      body: formData,
      headers: {
        Authorization: toBasicAuthHeader(credentials.value),
      },
    });

    if (response.status === 401) {
      authError.value = 'Session expired. Please sign in again.';
      credentials.value = null;
      clearStoredAdminCredentials();
      form.password = '';
      return;
    }

    if (!response.ok) {
      generationError.value = 'Failed to generate card with the provided prompt.';
      return;
    }

    const data = (await response.json()) as { result?: { id: string; image: string; url: string } };
    if (!data?.result) {
      generationError.value = 'Unexpected response from the server.';
      return;
    }

    generatedCard.value = data.result.image ?? null;
    lastCreatedCardId.value = data.result.id;
  } catch (error) {
    console.error('failed to generate card', error);
    generationError.value = 'An unexpected error occurred while generating the card.';
  } finally {
    isGenerating.value = false;
    stopTimer();
  }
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
    }
  }
  isVerifyingStoredCredentials.value = false;
});
</script>

<template>
  <div class="space-y-6">
    <!-- Section: Authentication -->
    <UCard v-if="!isAuthenticated">
      <template #header>
        <div class="space-y-1">
          <h1 class="text-xl font-semibold text-gray-900">Prompt lab access</h1>
          <p class="text-sm text-gray-500">
            Sign in with your admin credentials to experiment with custom prompts.
          </p>
        </div>
      </template>

      <div v-if="isVerifyingStoredCredentials || isCheckingCredentials" class="flex items-center gap-3 text-gray-600">
        <Icon name="i-heroicons-arrow-path" class="h-5 w-5 animate-spin" />
        <span>Verifying credentials…</span>
      </div>

      <form v-else @submit.prevent="login" class="space-y-6">
        <UAlert v-if="authError" color="error" variant="soft" :description="authError" />

        <div class="grid gap-4">
          <UFormField label="Username">
            <UInput v-model="form.username" placeholder="Enter admin username" autocomplete="username" />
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
      <!-- Section: Prompt lab workspace -->
      <UCard class="max-w-5xl">
        <template #header>
          <div class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div class="space-y-1">
              <h1 class="text-xl font-semibold text-gray-900">Prompt lab</h1>
              <p class="text-sm text-gray-500">
                Upload a reference image, craft a full prompt, and review the generated result.
              </p>
            </div>

            <div class="flex gap-2">
              <UButton variant="outline" color="neutral" @click="logout">
                <Icon name="i-heroicons-arrow-left-end-on-rectangle" class="mr-2" />
                Sign out
              </UButton>
            </div>
          </div>
        </template>

        <div class="space-y-8">
          <!-- Section: Alerts -->
          <div class="space-y-3">
            <UAlert v-if="authError" color="error" variant="soft" :description="authError" />
            <UAlert v-if="generationError" color="error" variant="soft" :description="generationError" />
          </div>

          <!-- Section: Prompt inputs -->
          <section class="space-y-4">
            <div class="space-y-1">
              <h2 class="text-lg font-semibold text-gray-900">Prompt</h2>
              <p class="text-sm text-gray-500">
                Provide the exact prompt text that should be sent to the model.
              </p>
            </div>

            <UFormField label="Prompt text">
              <UTextarea
                v-model="cardForm.prompt"
                :rows="8"
                placeholder="Write the complete prompt you want to test"
              />
            </UFormField>
          </section>

          <!-- Section: Card metadata -->
          <section class="space-y-4">
            <div class="space-y-1">
              <h2 class="text-lg font-semibold text-gray-900">Card metadata</h2>
              <p class="text-sm text-gray-500">
                These details help label the generated card and match the existing schema.
              </p>
            </div>

            <div class="grid gap-4 md:grid-cols-2">
              <UFormField label="Description">
                <UInput v-model="cardForm.description" placeholder="Short summary of the card" />
              </UFormField>

              <UFormField label="Occasion">
                <UInput v-model="cardForm.occasion" placeholder="e.g. birthday" />
              </UFormField>

              <UFormField label="Custom occasion (optional)">
                <UInput v-model="cardForm.customOccasion" placeholder="Overrides the base occasion" />
              </UFormField>

              <UFormField label="Art style">
                <UInput v-model="cardForm.artStyle" placeholder="e.g. cartoon" />
              </UFormField>

              <UFormField label="Custom style (optional)">
                <UInput v-model="cardForm.customStyle" placeholder="Overrides the base style" />
              </UFormField>
            </div>
          </section>

          <!-- Section: Image selection -->
          <section class="space-y-4">
            <div class="space-y-1">
              <h2 class="text-lg font-semibold text-gray-900">Reference image</h2>
              <p class="text-sm text-gray-500">
                Pick a sample image or upload your own reference photo for the prompt.
              </p>
            </div>

            <div class="grid gap-4 md:grid-cols-2">
              <UFormField label="Select sample image">
                <USelect
                  v-model="selectedImageUrl"
                  :items="imageOptions"
                  placeholder="Choose image"
                  option-attribute="label"
                />
              </UFormField>

              <UFormField label="Upload custom image">
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  @change="handleFileChange"
                  class="block w-full text-sm text-gray-600"
                />
              </UFormField>
            </div>

            <div class="grid gap-4 md:grid-cols-2">
              <div class="text-center space-y-3">
                <h3 class="text-sm font-medium text-gray-700">Original</h3>
                <div class="aspect-square w-full max-w-sm mx-auto flex items-center justify-center bg-gray-100 rounded-lg border border-gray-200">
                  <img
                    v-if="uploadedImage"
                    :src="uploadedImage"
                    alt="Uploaded"
                    class="max-h-full max-w-full rounded shadow"
                  />
                  <p v-else class="text-xs text-gray-500">Select a sample or upload an image</p>
                </div>
              </div>

              <div class="text-center space-y-3">
                <h3 class="text-sm font-medium text-gray-700">Generated</h3>
                <div class="aspect-square w-full max-w-sm mx-auto flex items-center justify-center bg-gray-100 rounded-lg border border-gray-200">
                  <img
                    v-if="generatedCard"
                    :src="`data:image/png;base64,${generatedCard}`"
                    alt="Generated card"
                    class="max-h-full max-w-full rounded shadow"
                  />
                  <p v-else class="text-xs text-gray-500">Run a generation to preview the result</p>
                </div>
              </div>
            </div>
          </section>

          <!-- Section: Actions -->
          <section class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div class="space-y-1 text-sm text-gray-600">
              <p v-if="timer > 0 || isGenerating">Generation time: {{ timer }}s</p>
              <p v-if="lastCreatedCardId" class="font-mono text-gray-700">
                Created card ID: {{ lastCreatedCardId }}
              </p>
            </div>

            <div class="flex items-center gap-3">
              <UButton @click="generateCard" :loading="isGenerating" :disabled="isGenerating">
                <Icon name="i-heroicons-sparkles" class="mr-2" />
                Generate
              </UButton>
            </div>
          </section>
        </div>
      </UCard>
    </template>
  </div>
</template>
