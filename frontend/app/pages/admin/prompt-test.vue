<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  ssr: false,
});

useHead({
  title: 'Admin · Prompt Testing',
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

const defaultPrompt = `You are designing the front cover for a printed greeting card.

Use the first uploaded photo as the visual reference for this card. Transform the person or subject into the central focus of the card design.

This card celebrates: [OCCASION].

Spotlight this concept: [DESCRIPTION].

Render the artwork in a [STYLE] aesthetic. Maintain vibrant colors, balanced composition, and visual clarity suitable for a 5×7 inch greeting card format.

Deliver a polished, print-ready card design. The image should fill the entire card front without text, borders, or frames.`;

const selectedImageUrl = ref<string | undefined>(undefined);
const uploadedImage = ref<string | null>(null);
const uploadedFile = ref<File | null>(null);
const customPrompt = ref<string>(defaultPrompt);
const isGenerating = ref(false);
const generatedCard = ref<string | null>(null);
const generatedCardId = ref<string | null>(null);
const timer = ref(0);
const errorMessage = ref<string | null>(null);
let timerInterval: ReturnType<typeof setInterval> | null = null;
let startTime: number | null = null;

const handleFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  uploadedFile.value = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    uploadedImage.value = e.target?.result as string;
  };
  reader.readAsDataURL(file);
  selectedImageUrl.value = undefined;
};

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

const generateCard = async () => {
  if (!uploadedFile.value) return;
  if (!customPrompt.value.trim()) {
    errorMessage.value = 'Please enter a prompt';
    return;
  }

  isGenerating.value = true;
  generatedCard.value = null;
  generatedCardId.value = null;
  errorMessage.value = null;
  startTimer();

  const formData = new FormData();
  formData.append('image', uploadedFile.value);
  formData.append('prompt', customPrompt.value);

  try {
    const credentials =
      typeof window !== 'undefined'
        ? sessionStorage.getItem('adminAuth')
        : null;
    const response = await fetch(apiUrl('/admin/cards/test-prompt'), {
      method: 'POST',
      headers: credentials
        ? {
            Authorization: credentials,
          }
        : {},
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'failed to generate card');
    }

    const { result } = await response.json();
    generatedCard.value = result.image || null;
    generatedCardId.value = result.id || null;
  } catch (e) {
    console.error('failed to generate card', e);
    errorMessage.value =
      e instanceof Error ? e.message : 'failed to generate card';
  } finally {
    isGenerating.value = false;
    stopTimer();
  }
};

const viewAllStages = () => {
  if (generatedCardId.value) {
    window.open(`/admin?highlight=${generatedCardId.value}`, '_blank');
  }
};
</script>

<template>
  <div class="space-y-6">
    <!-- Header Section -->
    <UCard class="max-w-6xl">
      <template #header>
        <div class="space-y-1">
          <h1 class="text-xl font-semibold text-gray-900">
            Prompt Testing Lab
          </h1>
          <p class="text-sm text-gray-500">
            Test custom prompts with full control over the AI model input.
            Generated cards are saved for later review.
          </p>
        </div>
      </template>

      <div class="space-y-8">
        <!-- Image Selection Section -->
        <div class="space-y-4">
          <h2 class="text-sm font-semibold text-gray-700">Image Input</h2>
          <div class="grid gap-4 md:grid-cols-2">
            <UFormField label="Select sample image">
              <USelect
                v-model="selectedImageUrl"
                :items="imageOptions"
                placeholder="Choose sample image"
              />
            </UFormField>

            <UFormField label="Or upload your own">
              <UInput
                type="file"
                accept="image/png,image/jpeg,image/jpg"
                @change="handleFileUpload"
              />
            </UFormField>
          </div>

          <div class="flex justify-center">
            <div
              class="aspect-square w-full max-w-xs flex items-center justify-center bg-gray-100 rounded-lg border border-gray-200"
            >
              <img
                v-if="uploadedImage"
                :src="uploadedImage"
                alt="Uploaded"
                class="max-h-full max-w-full rounded shadow"
              />
              <p v-else class="text-xs text-gray-500 p-4 text-center">
                Select a sample or upload an image to begin
              </p>
            </div>
          </div>
        </div>

        <!-- Prompt Section -->
        <div class="space-y-4">
          <h2 class="text-sm font-semibold text-gray-700">Custom Prompt</h2>
          <UFormField
            label="Enter your full prompt for the AI model"
            description="This prompt will be sent directly to the model without any template processing."
          >
            <UTextarea
              v-model="customPrompt"
              :rows="12"
              placeholder="Enter your custom prompt here..."
              class="font-mono text-sm"
            />
          </UFormField>
        </div>

        <!-- Actions Section -->
        <div class="flex flex-col items-center gap-4">
          <div class="flex items-center gap-4">
            <UButton
              @click="generateCard"
              :loading="isGenerating"
              :disabled="!uploadedFile || !customPrompt.trim()"
              size="lg"
            >
              <Icon name="i-heroicons-sparkles" class="mr-2" />
              Generate Card
            </UButton>
            <span
              v-if="timer > 0 || isGenerating"
              class="text-sm text-gray-600 font-medium"
            >
              {{ timer }}s
            </span>
          </div>
          <UAlert
            v-if="errorMessage"
            color="error"
            variant="soft"
            :title="errorMessage"
            class="max-w-md"
          />
        </div>

        <!-- Results Section -->
        <div v-if="generatedCard" class="space-y-4 pt-6 border-t">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-semibold text-gray-700">Generated Card</h2>
            <UButton
              v-if="generatedCardId"
              @click="viewAllStages"
              variant="outline"
              size="sm"
            >
              <Icon name="i-heroicons-arrow-top-right-on-square" class="mr-2" />
              View all stages
            </UButton>
          </div>

          <div class="flex justify-center">
            <div
              class="w-full max-w-xl flex items-center justify-center bg-gray-100 rounded-lg border border-gray-200 p-4"
            >
              <img
                :src="`data:image/png;base64,${generatedCard}`"
                alt="Generated card"
                class="max-w-full rounded shadow-lg"
              />
            </div>
          </div>

          <div v-if="generatedCardId" class="text-center text-xs text-gray-500">
            Card ID: {{ generatedCardId }}
          </div>
        </div>
      </div>
    </UCard>
  </div>
</template>
