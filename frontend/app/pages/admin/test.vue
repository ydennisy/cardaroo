<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  ssr: false,
});

useHead({
  title: 'Admin · Test tools',
});

import { apiUrl } from '~/composables/use-api';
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
];

const selectedImageUrl = ref<string | undefined>(undefined);
const uploadedImage = ref<string | null>(null);
const uploadedFile = ref<File | null>(null);
const isGenerating = ref(false);
const generatedCard = ref<string | null>(null);
const timer = ref(0);
let timerInterval: ReturnType<typeof setInterval> | null = null;
let startTime: number | null = null;

watch(selectedImageUrl, async (url) => {
  if (!url) return;
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    uploadedFile.value = new File([blob], 'sample.jpg', { type: blob.type });
    const reader = new FileReader();
    reader.onload = (e) => {
      uploadedImage.value = e.target?.result as string;
    };
    reader.readAsDataURL(blob);
  } catch (e) {
    console.error('failed to load image', e);
  }
});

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

const cardData = {
  description: 'Happy birthday!',
  occasion: 'birthday',
  customOccasion: '',
  artStyle: 'cartoon',
  customStyle: '',
};

const generateCard = async () => {
  if (!uploadedFile.value) return;
  isGenerating.value = true;
  generatedCard.value = null;
  startTimer();
  const formData = new FormData();
  formData.append('image', uploadedFile.value);
  formData.append('description', cardData.description);
  formData.append('occasion', cardData.occasion);
  formData.append('customOccasion', cardData.customOccasion);
  formData.append('artStyle', cardData.artStyle);
  formData.append('customStyle', cardData.customStyle);
  try {
    const response = await fetch(apiUrl('/cards'), {
      method: 'POST',
      body: formData,
    });
    const { result } = await response.json();
    generatedCard.value = result.image || null;
  } catch (e) {
    console.error('failed to generate card', e);
  } finally {
    isGenerating.value = false;
    stopTimer();
  }
};
</script>

<template>
  <div class="space-y-6">
    <UCard class="max-w-3xl">
      <template #header>
        <div class="space-y-1">
          <h1 class="text-xl font-semibold text-gray-900">
            Image generation sandbox
          </h1>
          <p class="text-sm text-gray-500">
            Quickly try prompts and sample photos without leaving the admin
            area.
          </p>
        </div>
      </template>

      <div class="space-y-6">
        <UFormField label="Select sample image">
          <USelect
            v-model="selectedImageUrl"
            :items="imageOptions"
            placeholder="Choose image"
          />
        </UFormField>

        <div class="grid gap-4 md:grid-cols-2">
          <div class="text-center space-y-3">
            <h3 class="text-sm font-medium text-gray-700">Original</h3>
            <div
              class="aspect-square w-full max-w-sm mx-auto flex items-center justify-center bg-gray-100 rounded-lg border border-gray-200"
            >
              <img
                v-if="uploadedImage"
                :src="uploadedImage"
                alt="Uploaded"
                class="max-h-full max-w-full rounded shadow"
              />
              <p v-else class="text-xs text-gray-500">Choose a sample image</p>
            </div>
          </div>

          <div class="text-center space-y-3">
            <h3 class="text-sm font-medium text-gray-700">Generated</h3>
            <div
              class="aspect-square w-full max-w-sm mx-auto flex items-center justify-center bg-gray-100 rounded-lg border border-gray-200"
            >
              <img
                v-if="generatedCard"
                :src="`data:image/png;base64,${generatedCard}`"
                alt="Generated card"
                class="max-h-full max-w-full rounded shadow"
              />
              <p v-else class="text-xs text-gray-500">
                Generate to preview the AI output
              </p>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-center gap-4">
          <UButton
            @click="generateCard"
            :loading="isGenerating"
            :disabled="!uploadedFile"
          >
            <Icon name="i-heroicons-sparkles" class="mr-2" />
            Generate
          </UButton>
          <span v-if="timer > 0 || isGenerating" class="text-sm text-gray-600">
            {{ timer }}s
          </span>
        </div>
      </div>
    </UCard>
  </div>
</template>
