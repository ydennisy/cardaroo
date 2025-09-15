<script setup lang="ts">
interface Props {
  initialImage?: string | null;
  initialFile?: File | null;
}

interface Emits {
  (e: 'upload', payload: { file: File; preview: string }): void;
  (e: 'clear'): void;
  (e: 'next'): void;
}

const props = withDefaults(defineProps<Props>(), {
  initialImage: null,
  initialFile: null,
});

const emit = defineEmits<Emits>();

const uploadedImage = ref<string | null>(props.initialImage);
const uploadedFile = ref<File | null>(props.initialFile);
const fileInput = ref<HTMLInputElement | null>(null);
const isDragging = ref(false);
const isProcessing = ref(false);
const error = ref<string | null>(null);

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png'];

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
  error.value = null;

  const validationError = validateFile(file);
  if (validationError) {
    error.value = validationError;
    return;
  }

  isProcessing.value = true;

  try {
    const reader = new FileReader();

    await new Promise<void>((resolve, reject) => {
      reader.onload = (e) => {
        uploadedImage.value = e.target?.result as string;
        uploadedFile.value = file;
        resolve();
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });

    // Emit to parent
    emit('upload', {
      file: uploadedFile.value!,
      preview: uploadedImage.value!,
    });
  } catch (err) {
    error.value = 'Failed to process image. Please try again.';
    console.error('File processing error:', err);
  } finally {
    isProcessing.value = false;
  }
};

const handleFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (file) {
    processFile(file);
  }
};

const handleDrop = (event: DragEvent) => {
  event.preventDefault();
  isDragging.value = false;

  const file = event.dataTransfer?.files[0];
  if (file) {
    processFile(file);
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
  uploadedImage.value = null;
  uploadedFile.value = null;
  error.value = null;
  if (fileInput.value) {
    fileInput.value.value = '';
  }
  emit('clear');
};

const handleNext = () => {
  if (uploadedImage.value && uploadedFile.value) {
    emit('next');
  }
};

// Keyboard shortcuts
onMounted(() => {
  const handlePaste = async (e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          processFile(file);
          break;
        }
      }
    }
  };

  document.addEventListener('paste', handlePaste);
  onUnmounted(() => {
    document.removeEventListener('paste', handlePaste);
  });
});
</script>

<template>
  <div>
    <h3 class="text-2xl font-bold text-gray-900 mb-6">Upload Your Image</h3>

    <div class="space-y-6">
      <!-- Upload Area -->
      <div
        @drop="handleDrop"
        @dragover="handleDragOver"
        @dragleave="handleDragLeave"
        class="relative border-1 border-dashed rounded-lg p-8 text-center transition-all"
        :class="{
          'border-blue-400 bg-blue-50': isDragging,
          'border-gray-300 hover:border-blue-400':
            !isDragging && !uploadedImage,
          'border-green-400 bg-green-50': uploadedImage && !error,
          'border-red-400 bg-red-50': error,
        }"
      >
        <input
          ref="fileInput"
          type="file"
          :accept="ACCEPTED_EXTENSIONS.join(',')"
          @change="handleFileUpload"
          class="hidden"
          :disabled="isProcessing"
        />

        <!-- Processing State -->
        <div v-if="isProcessing" class="space-y-4">
          <Icon
            name="i-heroicons-arrow-path"
            class="mx-auto h-12 w-12 text-blue-600 animate-spin"
          />
          <p class="text-gray-600">Processing image...</p>
        </div>

        <!-- Upload State -->
        <div v-else-if="!uploadedImage" class="space-y-4">
          <Icon name="i-lucide-upload" class="mx-auto h-8 w-8 text-gray-400" />
          <div>
            <p class="text-lg font-medium text-gray-900 mb-1">
              Drop your image here, or click to browse
            </p>
            <p class="text-sm text-gray-500 mb-4">
              JPG, JPEG, or PNG (max. 10MB)
            </p>
          </div>
          <div class="flex justify-center gap-2">
            <UButton @click="fileInput?.click()" size="lg">
              <Icon name="i-heroicons-folder-open" class="mr-2" />
              Browse Files
            </UButton>
          </div>
          <p class="text-xs text-gray-400 mt-4">
            💡 Tip: You can also paste an image from your clipboard
          </p>
        </div>

        <!-- Success State -->
        <div v-else class="space-y-4">
          <div class="relative inline-block">
            <img
              :src="uploadedImage"
              alt="Uploaded image"
              class="max-w-xs max-h-64 mx-auto rounded-lg shadow-md object-contain"
            />
            <!-- File info badge -->
            <div
              class="absolute -top-2 -right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full"
            >
              ✓
            </div>
          </div>

          <div class="space-y-2">
            <p class="text-green-600 font-medium">
              Image uploaded successfully!
            </p>
            <p v-if="uploadedFile" class="text-sm text-gray-500">
              {{ uploadedFile.name }}
              ({{ (uploadedFile.size / 1024).toFixed(1) }}KB)
            </p>
          </div>

          <div class="flex justify-center gap-2">
            <UButton variant="outline" @click="clearImage" size="sm">
              <Icon name="i-heroicons-x-mark" class="mr-1" />
              Remove
            </UButton>
            <UButton variant="outline" @click="fileInput?.click()" size="sm">
              <Icon name="i-heroicons-arrow-path" class="mr-1" />
              Replace
            </UButton>
          </div>
        </div>

        <!-- Error State -->
        <div v-if="error" class="mt-4">
          <p class="text-red-600 text-sm flex items-center justify-center">
            <Icon name="i-heroicons-exclamation-circle" class="mr-1" />
            {{ error }}
          </p>
        </div>
      </div>

      <!-- Instructions -->
      <div v-if="!uploadedImage" class="bg-blue-50 rounded-lg p-4">
        <h4 class="font-medium text-blue-900 mb-2">Tips for best results:</h4>
        <ul class="text-sm text-blue-700 space-y-1">
          <li class="flex items-start">
            <Icon
              name="i-heroicons-check-circle"
              class="h-4 w-4 mr-2 mt-0.5 flex-shrink-0"
            />
            Use a clear, high-quality photo of the person
          </li>
          <li class="flex items-start">
            <Icon
              name="i-heroicons-check-circle"
              class="h-4 w-4 mr-2 mt-0.5 flex-shrink-0"
            />
            Face should be clearly visible for best personalization
          </li>
          <li class="flex items-start">
            <Icon
              name="i-heroicons-check-circle"
              class="h-4 w-4 mr-2 mt-0.5 flex-shrink-0"
            />
            Avoid blurry or low-light images
          </li>
        </ul>
      </div>

      <!-- Navigation -->
      <div class="flex justify-end">
        <UButton
          @click="handleNext"
          :disabled="!uploadedImage || isProcessing"
          size="lg"
        >
          Continue
          <Icon name="i-heroicons-arrow-right" class="ml-2" />
        </UButton>
      </div>
    </div>
  </div>
</template>
