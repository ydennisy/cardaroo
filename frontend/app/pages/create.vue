<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { apiUrl } from '~/composables/use-api';
import { useCreateFlow } from '~/composables/use-create-flow';

const {
  currentStep,
  uploadedImage,
  uploadedFile,
  generatedCard,
  generatedCardId,
  cardData,
  nextStep,
  prevStep,
  handleUpload,
  handleClear,
  handleGenerated,
  handleSendEcard,
  handleCheckout,
  ecardStatus,
  ecardError,
} = useCreateFlow();

type VariationStatus = 'idle' | 'loading' | 'success' | 'error';

interface VariationState {
  index: number;
  status: VariationStatus;
  image: string | null;
  cardId: string | null;
  errorMessage: string | null;
  errorCode: string | null;
}

interface GenerationPayload {
  description: string;
  occasion: string;
  artStyle: string;
}

const totalVariations = 4;
const descriptionLimit = 500;

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png'];

const occasions = [
  { label: 'Birthday', value: 'birthday' },
  { label: 'Anniversary', value: 'anniversary' },
  { label: 'Thank You', value: 'thank_you' },
  { label: 'Congratulations', value: 'congratulations' },
  { label: 'Get Well Soon', value: 'get_well' },
  { label: 'Custom', value: 'custom' },
];

const artStyles = [
  { label: 'Cartoon', value: 'cartoon' },
  { label: 'Realistic', value: 'realistic' },
  { label: 'Watercolor', value: 'watercolor' },
  { label: 'Vintage', value: 'vintage' },
  { label: 'Modern', value: 'modern' },
  { label: 'Custom', value: 'custom' },
];

const presetOccasionValues = new Set(
  occasions.slice(0, -1).map((occasion) => occasion.value)
);
const presetArtStyleValues = new Set(
  artStyles.slice(0, -1).map((style) => style.value)
);

const isOccasionCustom = ref(
  !!cardData.value.occasion &&
    !presetOccasionValues.has(cardData.value.occasion)
);
const isArtStyleCustom = ref(
  !!cardData.value.artStyle &&
    !presetArtStyleValues.has(cardData.value.artStyle)
);

const fileInput = ref<HTMLInputElement | null>(null);
const isDragging = ref(false);
const isProcessingUpload = ref(false);
const uploadError = ref<string | null>(null);

const defaultGenerationErrorMessage =
  'We could not generate your card right now. Please try again.';
const prohibitedContentMessage =
  "We couldn't use that photo because it looks like it features a famous person. " +
  'Please upload a different image that you have permission to use.';

const createVariationState = (index: number): VariationState => ({
  index,
  status: 'idle',
  image: null,
  cardId: null,
  errorMessage: null,
  errorCode: null,
});

const variations = ref<VariationState[]>(
  Array.from({ length: totalVariations }, (_, index) =>
    createVariationState(index)
  )
);
const selectedVariationIndex = ref<number | null>(null);
const lastGenerationSignature = ref<string | null>(null);
const generationToken = ref(0);

const trimmedDescription = computed(() => cardData.value.description.trim());
const trimmedOccasion = computed(() => cardData.value.occasion.trim());
const trimmedArtStyle = computed(() => cardData.value.artStyle.trim());

const isCardDataComplete = computed(
  () =>
    Boolean(trimmedDescription.value) &&
    Boolean(trimmedOccasion.value) &&
    Boolean(trimmedArtStyle.value)
);

const generationSignature = computed(() => {
  if (!uploadedFile.value || !isCardDataComplete.value) {
    return null;
  }

  return JSON.stringify({
    fileName: uploadedFile.value.name,
    fileSize: uploadedFile.value.size,
    fileLastModified: uploadedFile.value.lastModified,
    description: trimmedDescription.value,
    occasion: trimmedOccasion.value,
    artStyle: trimmedArtStyle.value,
  });
});

const isAwaitingInputs = computed(() => !generationSignature.value);
const hasGeneratedBefore = computed(
  () => lastGenerationSignature.value !== null
);
const hasPendingChanges = computed(
  () =>
    Boolean(generationSignature.value) &&
    generationSignature.value !== lastGenerationSignature.value
);
const canGenerate = computed(() => hasPendingChanges.value);

const completedCount = computed(
  () =>
    variations.value.filter(
      (variation) =>
        variation.status === 'success' || variation.status === 'error'
    ).length
);

const hasAnySuccess = computed(() =>
  variations.value.some((variation) => variation.status === 'success')
);

const isGenerating = computed(() =>
  variations.value.some((variation) => variation.status === 'loading')
);

const allFailed = computed(
  () => completedCount.value === totalVariations && !hasAnySuccess.value
);

const generationProgress = computed(() => {
  if (!totalVariations) {
    return 0;
  }
  return Math.round((completedCount.value / totalVariations) * 100);
});

const variationsHeading = computed(() => {
  if (isGenerating.value) {
    return 'Creating your greeting cards...';
  }
  if (isAwaitingInputs.value) {
    return 'Set up your card';
  }
  if (canGenerate.value) {
    return hasGeneratedBefore.value
      ? 'Refresh your designs'
      : 'Generate your greeting cards';
  }
  if (hasAnySuccess.value) {
    return 'Choose your favourite design';
  }
  if (hasGeneratedBefore.value) {
    return 'We could not generate your designs';
  }
  return 'Generate your greeting cards';
});

const variationsDescription = computed(() => {
  if (isGenerating.value) {
    return `We’re generating ${totalVariations} variations. They’ll appear as soon as they’re ready.`;
  }
  if (isAwaitingInputs.value) {
    return 'Upload an image and complete the prompts to get started.';
  }
  if (canGenerate.value) {
    return hasGeneratedBefore.value
      ? 'You updated your inputs. Generate a fresh set of designs when you are ready.'
      : 'When you are happy with the inputs, generate four unique designs.';
  }
  if (hasAnySuccess.value) {
    return 'Select the design you love most to move on to delivery.';
  }
  return 'We could not generate any cards. Update your inputs and try again.';
});

const generateButtonDisabled = computed(
  () => !canGenerate.value || isGenerating.value || isProcessingUpload.value
);
const showPendingChangesNotice = computed(
  () => hasGeneratedBefore.value && canGenerate.value
);

const validateFile = (file: File): string | null => {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return 'Please upload a JPG, JPEG, or PNG image';
  }
  if (file.size > MAX_FILE_SIZE) {
    return `File size must be less than ${MAX_FILE_SIZE / (1024 * 1024)}MB`;
  }
  return null;
};

const processFile = async (file: File) => {
  uploadError.value = null;

  const validationError = validateFile(file);
  if (validationError) {
    uploadError.value = validationError;
    return;
  }

  isProcessingUpload.value = true;

  try {
    const reader = new FileReader();
    const preview = await new Promise<string>((resolve, reject) => {
      reader.onload = (event) => {
        const result = event.target?.result;
        if (typeof result === 'string') {
          resolve(result);
        } else {
          reject(new Error('failed to read file'));
        }
      };
      reader.onerror = () => reject(new Error('failed to read file'));
      reader.readAsDataURL(file);
    });

    handleUpload({ file, preview });
  } catch (error) {
    uploadError.value = 'Failed to process image. Please try again.';
    console.error('failed to process file', error);
  } finally {
    isProcessingUpload.value = false;
  }
};

const handleFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement | null;
  const file = target?.files?.[0];
  if (file) {
    void processFile(file);
  }
};

const handleDrop = (event: DragEvent) => {
  event.preventDefault();
  isDragging.value = false;

  const file = event.dataTransfer?.files[0];
  if (file) {
    void processFile(file);
  }
};

const handleDragOver = (event: DragEvent) => {
  event.preventDefault();
  isDragging.value = true;
};

const handleDragLeave = () => {
  isDragging.value = false;
};

const clearImage = () => {
  handleClear();
  selectedVariationIndex.value = null;
  handleGenerated({ image: null, id: null });
  lastGenerationSignature.value = null;
  resetVariations();
  if (currentStep.value !== 'build') {
    currentStep.value = 'build';
  }
  if (fileInput.value) {
    fileInput.value.value = '';
  }
};

const updateVariation = (index: number, patch: Partial<VariationState>) => {
  const current = variations.value[index];
  if (!current) {
    return;
  }
  const next = [...variations.value];
  next[index] = { ...current, ...patch };
  variations.value = next;
};

const resetVariations = () => {
  variations.value = Array.from({ length: totalVariations }, (_, index) =>
    createVariationState(index)
  );
};

const parseErrorResponse = (data: unknown) => {
  let message = defaultGenerationErrorMessage;
  let code: string | null = null;

  if (typeof data === 'string') {
    message = data;
  } else if (data && typeof data === 'object') {
    const payload = data as Record<string, unknown>;
    if (typeof payload.error === 'string') {
      message = payload.error;
    } else if (payload.error && typeof payload.error === 'object') {
      const errorPayload = payload.error as Record<string, unknown>;
      if (typeof errorPayload.code === 'string') {
        code = errorPayload.code;
      }
      if (code === 'PROHIBITED_CONTENT') {
        message = prohibitedContentMessage;
      } else if (
        typeof errorPayload.message === 'string' &&
        errorPayload.message.trim()
      ) {
        message = errorPayload.message;
      }
    }
  }

  return { message, code };
};

const generateVariation = async ({
  index,
  runId,
  file,
  payload,
}: {
  index: number;
  runId: number;
  file: File;
  payload: GenerationPayload;
}) => {
  updateVariation(index, {
    status: 'loading',
    image: null,
    cardId: null,
    errorMessage: null,
    errorCode: null,
  });

  try {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('description', payload.description);
    formData.append('occasion', payload.occasion);
    formData.append('artStyle', payload.artStyle);

    const response = await fetch(apiUrl('/cards'), {
      method: 'POST',
      body: formData,
    });

    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (runId !== generationToken.value) {
      return;
    }

    if (!response.ok) {
      const { message, code } = parseErrorResponse(data);
      const error = new Error(message);
      (error as { code?: string | null }).code = code;
      throw error;
    }

    const resultPayload =
      data && typeof data === 'object'
        ? (data as { result?: { image?: string | null; id?: string | null } })
        : null;

    const result = resultPayload?.result;
    if (!result || !result.image) {
      throw new Error(defaultGenerationErrorMessage);
    }

    updateVariation(index, {
      status: 'success',
      image: result.image || null,
      cardId: result.id || null,
    });
  } catch (error) {
    if (runId !== generationToken.value) {
      return;
    }

    let message = defaultGenerationErrorMessage;
    let code: string | null = null;

    if (error && typeof error === 'object' && 'code' in error) {
      const withCode = error as { code?: string | null };
      if (typeof withCode.code === 'string') {
        code = withCode.code;
      }
    }

    if (error instanceof Error && error.message) {
      message = error.message;
    } else if (
      error &&
      typeof error === 'object' &&
      'message' in error &&
      typeof (error as { message?: unknown }).message === 'string'
    ) {
      message = (error as { message?: string }).message ?? message;
    }

    updateVariation(index, {
      status: 'error',
      errorMessage: message,
      errorCode: code,
    });
  }
};

const startGeneration = () => {
  const signature = generationSignature.value;
  const file = uploadedFile.value;

  if (!signature || !file || !isCardDataComplete.value || isGenerating.value) {
    return;
  }

  lastGenerationSignature.value = signature;
  generationToken.value += 1;
  const runId = generationToken.value;
  const payload: GenerationPayload = {
    description: trimmedDescription.value,
    occasion: trimmedOccasion.value,
    artStyle: trimmedArtStyle.value,
  };

  selectedVariationIndex.value = null;
  handleGenerated({ image: null, id: null });
  resetVariations();
  currentStep.value = 'build';

  for (let index = 0; index < totalVariations; index += 1) {
    void generateVariation({
      index,
      runId,
      file,
      payload,
    });
  }
};

watch(generationSignature, (signature) => {
  if (!signature) {
    resetVariations();
    lastGenerationSignature.value = null;
    selectedVariationIndex.value = null;
    handleGenerated({ image: null, id: null });
    if (currentStep.value !== 'build') {
      currentStep.value = 'build';
    }
    return;
  }
  if (
    lastGenerationSignature.value &&
    signature !== lastGenerationSignature.value
  ) {
    resetVariations();
    selectedVariationIndex.value = null;
    handleGenerated({ image: null, id: null });
    if (currentStep.value !== 'build') {
      currentStep.value = 'build';
    }
  }
});

const selectVariation = (index: number) => {
  const variation = variations.value[index];
  if (!variation || variation.status !== 'success' || !variation.image) {
    return;
  }
  selectedVariationIndex.value = index;
  handleGenerated({
    image: variation.image,
    id: variation.cardId ?? null,
  });
  if (currentStep.value !== 'fulfill') {
    nextStep();
  }
};

const variationErrorMessage = (variation: VariationState) => {
  if (variation.errorCode === 'PROHIBITED_CONTENT') {
    return prohibitedContentMessage;
  }
  return variation.errorMessage || defaultGenerationErrorMessage;
};

const handlePaste = async (event: ClipboardEvent) => {
  const items = event.clipboardData?.items;
  if (!items) {
    return;
  }

  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) {
        await processFile(file);
        break;
      }
    }
  }
};

onMounted(() => {
  document.addEventListener('paste', handlePaste);
});

onUnmounted(() => {
  document.removeEventListener('paste', handlePaste);
});
</script>

<template>
  <div
    class="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex flex-col"
  >
    <AppHeader />

    <div v-if="currentStep === 'build'" class="flex-grow">
      <div class="w-full mx-auto px-4 sm:px-6 lg:px-12 py-10">
        <div
          class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-start"
        >
          <!-- Input Panel -->
          <div class="space-y-8">
            <div class="bg-white rounded-2xl shadow-lg p-6 space-y-6">
              <header class="space-y-2">
                <p class="text-sm font-semibold text-blue-600">
                  Card inspiration
                </p>
                <h2 class="text-2xl font-bold text-gray-900">
                  Upload your image & set the vibe
                </h2>
                <p class="text-sm text-gray-500">
                  Paste (⌘V), drag and drop, or browse to add the photo that
                  will guide your designs.
                </p>
              </header>

              <div
                @drop="handleDrop"
                @dragover="handleDragOver"
                @dragleave="handleDragLeave"
                class="relative border-1 border-dashed rounded-xl p-6 text-center transition-all"
                :class="{
                  'border-blue-400 bg-blue-50': isDragging,
                  'border-gray-300 hover:border-blue-400':
                    !isDragging && !uploadedImage,
                  'border-green-400 bg-green-50': uploadedImage && !uploadError,
                  'border-red-400 bg-red-50': uploadError,
                }"
              >
                <input
                  ref="fileInput"
                  type="file"
                  :accept="ACCEPTED_EXTENSIONS.join(',')"
                  class="hidden"
                  :disabled="isProcessingUpload"
                  @change="handleFileUpload"
                />

                <div v-if="isProcessingUpload" class="space-y-3">
                  <Icon
                    name="i-heroicons-arrow-path"
                    class="mx-auto h-10 w-10 text-blue-600 animate-spin"
                  />
                  <p class="text-gray-600 text-sm">Processing image...</p>
                </div>

                <div v-else-if="uploadedImage" class="space-y-4">
                  <div class="relative inline-block">
                    <img
                      :src="uploadedImage"
                      alt="Uploaded inspiration"
                      class="max-h-64 rounded-xl shadow-md object-contain mx-auto bg-white"
                    />
                    <div
                      class="absolute -top-2 -right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full"
                    >
                      ready
                    </div>
                  </div>
                  <div class="flex justify-center gap-2">
                    <UButton variant="outline" size="sm" @click="clearImage">
                      <Icon name="i-heroicons-x-mark" class="mr-1" />
                      Remove
                    </UButton>
                    <UButton
                      variant="outline"
                      size="sm"
                      @click="fileInput?.click()"
                    >
                      <Icon name="i-heroicons-arrow-path" class="mr-1" />
                      Replace
                    </UButton>
                  </div>
                </div>

                <div v-else class="space-y-4">
                  <Icon
                    name="i-lucide-upload"
                    class="mx-auto h-10 w-10 text-gray-400"
                  />
                  <div>
                    <p class="text-base font-semibold text-gray-900">
                      Drop an image here or browse to upload
                    </p>
                    <p class="text-xs text-gray-500">JPG or PNG up to 10MB</p>
                  </div>
                  <div class="flex justify-center">
                    <UButton size="sm" @click="fileInput?.click()">
                      <Icon name="i-heroicons-folder-open" class="mr-2" />
                      Browse files
                    </UButton>
                  </div>
                </div>

                <p v-if="uploadError" class="text-sm text-red-600 mt-4">
                  {{ uploadError }}
                </p>
              </div>

              <div v-if="!uploadedImage" class="bg-blue-50 rounded-xl p-4">
                <h3 class="text-sm font-semibold text-blue-900 mb-2">
                  Tips for best results
                </h3>
                <ul class="text-xs text-blue-700 space-y-1">
                  <li class="flex items-start">
                    <Icon
                      name="i-heroicons-check-circle"
                      class="h-4 w-4 mr-2 mt-0.5 flex-shrink-0"
                    />
                    Use a clear, well-lit photo of the person
                  </li>
                  <li class="flex items-start">
                    <Icon
                      name="i-heroicons-check-circle"
                      class="h-4 w-4 mr-2 mt-0.5 flex-shrink-0"
                    />
                    Make sure faces are visible for personalization
                  </li>
                  <li class="flex items-start">
                    <Icon
                      name="i-heroicons-check-circle"
                      class="h-4 w-4 mr-2 mt-0.5 flex-shrink-0"
                    />
                    Avoid blurry or low-resolution images
                  </li>
                </ul>
              </div>
            </div>

            <div class="bg-white rounded-2xl shadow-lg p-6 space-y-6">
              <header class="space-y-2">
                <p class="text-sm font-semibold text-purple-600">
                  Prompt details
                </p>
                <h2 class="text-2xl font-bold text-gray-900">
                  Describe the card you have in mind
                </h2>
                <p class="text-sm text-gray-500">
                  Update the prompts and generate new designs whenever you're
                  ready.
                </p>
              </header>

              <UFormField
                label="Personalisation details"
                description="Share what makes this person special, their vibes, inside jokes, or anything else we should include."
              >
                <UTextarea
                  v-model="cardData.description"
                  :rows="6"
                  :maxlength="descriptionLimit"
                  placeholder="e.g. They love tennis and guitar, adore their tabby cat, and drink way too much iced coffee."
                  autoresize
                />
                <p class="text-xs text-gray-500 mt-1">
                  {{ cardData.description.length }}/{{ descriptionLimit }}
                  characters
                </p>
              </UFormField>

              <div class="grid gap-6">
                <div class="space-y-3">
                  <UFormField
                    label="Occasion"
                    description="Pick the reason you’re sending this card."
                  >
                    <div class="grid grid-cols-3 gap-3">
                      <button
                        v-for="occasion in occasions.slice(0, -1)"
                        :key="occasion.value"
                        type="button"
                        class="relative aspect-square rounded-lg border-4 transition-all overflow-hidden"
                        :class="
                          cardData.occasion === occasion.value
                            ? 'border-blue-500'
                            : 'border-gray-200 hover:border-blue-400'
                        "
                        @click="
                          cardData.occasion = occasion.value;
                          isOccasionCustom = false;
                        "
                      >
                        <img
                          :src="`/occasion-banners/occasion-${occasion.value}.webp`"
                          :alt="`${occasion.label} example`"
                          class="w-full h-full object-cover"
                        />
                        <div
                          class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end justify-center p-2"
                        >
                          <span
                            class="text-white text-xs font-medium text-center"
                            >{{ occasion.label }}</span
                          >
                        </div>
                      </button>
                      <button
                        type="button"
                        class="aspect-square rounded-lg border-4 transition-all flex items-center justify-center text-xs font-medium"
                        :class="
                          isOccasionCustom
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : 'border-gray-200 hover:border-blue-400 bg-white text-gray-700'
                        "
                        @click="
                          isOccasionCustom = true;
                          cardData.occasion = '';
                        "
                      >
                        Custom
                      </button>
                    </div>
                  </UFormField>
                  <UFormField v-if="isOccasionCustom" label="Custom occasion">
                    <UInput
                      v-model="cardData.occasion"
                      placeholder="Describe the occasion"
                    />
                  </UFormField>
                </div>

                <div class="space-y-3">
                  <UFormField
                    label="Art style"
                    description="Choose the look and feel for the artwork."
                  >
                    <div class="grid grid-cols-3 gap-3">
                      <button
                        v-for="style in artStyles.slice(0, -1)"
                        :key="style.value"
                        type="button"
                        class="relative aspect-square rounded-lg border-4 transition-all overflow-hidden"
                        :class="
                          cardData.artStyle === style.value
                            ? 'border-purple-500'
                            : 'border-gray-200 hover:border-purple-400'
                        "
                        @click="
                          cardData.artStyle = style.value;
                          isArtStyleCustom = false;
                        "
                      >
                        <img
                          :src="`/style-examples/style-${style.value}.webp`"
                          :alt="`${style.label} example`"
                          class="w-full h-full object-cover"
                        />
                        <div
                          class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end justify-center p-2"
                        >
                          <span
                            class="text-white text-xs font-medium text-center"
                            >{{ style.label }}</span
                          >
                        </div>
                      </button>
                      <button
                        type="button"
                        class="aspect-square rounded-lg border-4 transition-all flex items-center justify-center text-xs font-medium"
                        :class="
                          isArtStyleCustom
                            ? 'border-purple-500 bg-purple-50 text-purple-700'
                            : 'border-gray-200 hover:border-purple-400 bg-white text-gray-700'
                        "
                        @click="
                          isArtStyleCustom = true;
                          cardData.artStyle = '';
                        "
                      >
                        Custom
                      </button>
                    </div>
                  </UFormField>
                  <UFormField v-if="isArtStyleCustom" label="Custom style">
                    <UInput
                      v-model="cardData.artStyle"
                      placeholder="e.g. Bold contemporary collage with neon pops"
                    />
                  </UFormField>
                </div>
              </div>

              <div
                class="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <p
                  v-if="showPendingChangesNotice"
                  class="text-xs font-medium text-amber-600 flex items-center gap-2"
                >
                  <Icon
                    name="i-heroicons-exclamation-triangle"
                    class="h-4 w-4"
                  />
                  Inputs updated — generate to see the latest designs.
                </p>
                <p
                  v-else-if="hasGeneratedBefore && !isGenerating"
                  class="text-xs text-slate-500"
                >
                  Your current designs match these inputs.
                </p>
                <UButton
                  size="lg"
                  class="sm:ml-auto"
                  :disabled="generateButtonDisabled"
                  @click="startGeneration"
                >
                  <Icon name="i-heroicons-sparkles" class="mr-2" />
                  {{
                    isGenerating
                      ? 'Generating...'
                      : hasGeneratedBefore
                        ? 'Generate again'
                        : 'Generate designs'
                  }}
                </UButton>
              </div>
            </div>
          </div>

          <!-- Variations Panel -->
          <div class="space-y-6">
            <div class="bg-white rounded-2xl shadow-lg p-6 space-y-6">
              <header class="space-y-2 text-center lg:text-left">
                <p class="text-sm font-semibold text-slate-500 uppercase">
                  Your designs
                </p>
                <h2 class="text-2xl font-bold text-gray-900">
                  {{ variationsHeading }}
                </h2>
                <p class="text-sm text-gray-500">
                  {{ variationsDescription }}
                </p>
                <div v-if="isGenerating" class="max-w-xs lg:max-w-sm">
                  <div class="bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div
                      class="bg-blue-600 h-2 rounded-full transition-all duration-500"
                      :style="`width: ${generationProgress}%`"
                    ></div>
                  </div>
                  <p class="text-xs text-gray-500 mt-2">
                    {{ completedCount }} of {{ totalVariations }} designs ready
                  </p>
                </div>
              </header>

              <div
                v-if="isAwaitingInputs"
                class="border border-dashed border-slate-200 rounded-xl p-6 text-sm text-slate-600 text-center bg-slate-50"
              >
                <p class="font-medium text-slate-700 mb-1">
                  Waiting for inputs
                </p>
                <p>
                  Upload an image and complete the prompts on the left to see
                  four AI-generated greeting card options.
                </p>
              </div>

              <div
                v-else
                class="grid grid-cols-1 md:grid-cols-2 gap-5"
                data-testid="variations-grid"
              >
                <div
                  v-for="(variation, index) in variations"
                  :key="variation.index"
                  class="flex flex-col h-full rounded-2xl border transition-all bg-slate-50"
                  :class="[
                    variation.status === 'success'
                      ? 'bg-white hover:shadow-lg cursor-pointer'
                      : '',
                    selectedVariationIndex === index &&
                    variation.status === 'success'
                      ? 'border-blue-500 ring-2 ring-blue-200 shadow-xl'
                      : 'border-gray-200 hover:border-blue-300',
                  ]"
                  @click="
                    variation.status === 'success'
                      ? selectVariation(index)
                      : undefined
                  "
                >
                  <div
                    class="relative aspect-[4/5] w-full overflow-hidden rounded-t-2xl bg-gray-100"
                  >
                    <template
                      v-if="variation.status === 'success' && variation.image"
                    >
                      <div
                        class="absolute inset-0 bg-cover bg-center"
                        :style="`background-image: url(data:image/png;base64,${variation.image})`"
                      ></div>
                      <div
                        class="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent"
                      ></div>
                      <div
                        v-if="selectedVariationIndex === index"
                        class="absolute top-3 right-3 h-9 w-9 rounded-full bg-white/90 text-blue-600 shadow-md flex items-center justify-center"
                      >
                        <Icon name="i-heroicons-check" class="h-5 w-5" />
                      </div>
                    </template>
                    <template v-else-if="variation.status === 'loading'">
                      <div
                        class="absolute inset-0 flex flex-col items-center justify-center text-gray-600 gap-3"
                      >
                        <div
                          class="w-24 h-36 rounded-xl bg-gradient-to-br from-gray-200 via-gray-100 to-gray-200 animate-pulse"
                        ></div>
                        <Icon
                          name="i-heroicons-arrow-path"
                          class="h-5 w-5 text-blue-500 animate-spin"
                        />
                        <p class="text-xs font-medium">
                          Creating option {{ index + 1 }}...
                        </p>
                      </div>
                    </template>
                    <template v-else-if="variation.status === 'error'">
                      <div
                        class="absolute inset-0 flex flex-col items-center justify-center px-4 text-center text-xs text-gray-700 gap-3"
                      >
                        <Icon
                          name="i-heroicons-information-circle"
                          class="h-7 w-7 text-amber-500"
                        />
                        <p>{{ variationErrorMessage(variation) }}</p>
                      </div>
                    </template>
                    <template v-else>
                      <div
                        class="absolute inset-0 flex items-center justify-center text-gray-500"
                      >
                        <p class="text-xs">Waiting to generate...</p>
                      </div>
                    </template>
                  </div>

                  <div class="p-5 flex flex-col gap-3 flex-1">
                    <template v-if="variation.status === 'success'">
                      <p class="text-xs text-gray-500">
                        Variation {{ index + 1 }}
                      </p>
                      <UButton
                        color="primary"
                        size="md"
                        class="w-full"
                        :variant="
                          selectedVariationIndex === index ? 'solid' : 'outline'
                        "
                        @click.stop="selectVariation(index)"
                      >
                        <Icon
                          :name="
                            selectedVariationIndex === index
                              ? 'i-heroicons-check-circle'
                              : 'i-heroicons-hand-thumb-up'
                          "
                          class="mr-2"
                        />
                        {{
                          selectedVariationIndex === index
                            ? 'Selected'
                            : 'Use this design'
                        }}
                      </UButton>
                    </template>
                    <template v-else-if="variation.status === 'loading'">
                      <p class="text-xs text-gray-500 text-center">
                        Generating artwork...
                      </p>
                    </template>
                    <template v-else-if="variation.status === 'error'">
                      <p class="text-xs text-gray-500 text-center">
                        Update your inputs to try again.
                      </p>
                    </template>
                    <template v-else>
                      <p class="text-xs text-gray-500 text-center">
                        Preparing to generate...
                      </p>
                    </template>
                  </div>
                </div>
              </div>

              <div
                v-if="allFailed && !isAwaitingInputs"
                class="text-sm text-center text-gray-600 bg-orange-50 border border-orange-200 rounded-xl p-4"
              >
                We couldn’t turn that combination into a card. Update the photo
                or prompts to generate a new set.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div
      v-else
      class="flex-grow flex items-stretch justify-center px-4 sm:px-6 lg:px-10 py-10"
    >
      <div class="w-full max-w-4xl">
        <FulfillStep
          :generated-card-id="generatedCardId"
          :generated-card="generatedCard"
          :ecard-status="ecardStatus"
          :ecard-error="ecardError"
          @back="prevStep"
          @checkout="handleCheckout"
          @send-ecard="handleSendEcard"
        />
      </div>
    </div>

    <AppFooter />
  </div>
</template>
