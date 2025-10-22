<script setup lang="ts">
import type { CardData } from '~/composables/use-create-flow';

interface Props {
  uploadedImage: string | null;
  initialCardData?: CardData;
}

interface Emits {
  (e: 'update', payload: CardData): void;
  (e: 'next'): void;
  (e: 'back'): void;
}

const props = withDefaults(defineProps<Props>(), {
  uploadedImage: null,
  initialCardData: () => ({
    description: '',
    occasion: '',
    artStyle: '',
  }),
});

const emit = defineEmits<Emits>();

const uploadedImage = toRef(props, 'uploadedImage');
const cardData = ref<CardData>({ ...props.initialCardData });
const isOccasionCustom = ref<boolean>(false);
const isArtStyleCustom = ref<boolean>(false);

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

watch(
  cardData,
  (newVal) => {
    emit('update', newVal);
  },
  { deep: true }
);

const isFormComplete = computed(() => {
  return (
    cardData.value.description.trim() &&
    cardData.value.occasion.trim() &&
    cardData.value.artStyle.trim()
  );
});

const handleNext = () => {
  if (isFormComplete.value) {
    emit('next');
  }
};

const handleBack = () => {
  emit('back');
};
</script>

<template>
  <div>
    <h3 class="text-2xl font-bold text-gray-900 mb-6">Customize Your Card</h3>
    <div class="space-y-6">
      <!-- Description and Image in full row -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <!-- Description - Takes 2/3 width -->
        <div class="lg:col-span-2">
          <UFormField
            label="Personalization Details"
            description="Tell us about your vision to make this card uniquely theirs"
          >
            <UTextarea
              v-model="cardData.description"
              placeholder="e.g., They love tennis and playing guitar, or maybe they're obsessed with cats and coffee, or they dream of being an astronaut..."
              :rows="6"
              :maxlength="500"
              class="w-full"
              autoresize
            />
            <p class="text-xs text-gray-500 mt-1">
              {{ cardData.description.length }}/500 characters
            </p>
          </UFormField>
        </div>

        <!-- Image Preview - Takes 1/3 width -->
        <div class="space-y-4">
          <UFormField
            label="Your Image"
            description="This image will be used for the card"
          >
            <div class="space-y-3">
              <div v-if="uploadedImage" class="text-center">
                <img
                  :src="uploadedImage"
                  alt="Your uploaded image"
                  class="w-full rounded-lg shadow-sm border border-gray-200"
                />
              </div>
              <div
                v-else
                class="aspect-square bg-gray-100 rounded-lg flex items-center justify-center"
              >
                <div class="text-center text-gray-400">
                  <Icon name="i-heroicons-photo" class="mx-auto h-8 w-8 mb-2" />
                  <p class="text-sm">No image uploaded</p>
                </div>
              </div>
            </div>
          </UFormField>
        </div>
      </div>

      <!-- Options in grid -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <!-- Occasion Options -->
        <div class="space-y-6">
          <UFormField
            label="Occasion"
            description="Choose the occasion of card you want to create"
          >
            <div class="grid grid-cols-3 gap-3">
              <div
                v-for="occasion in occasions.slice(0, -1)"
                :key="occasion.value"
                class="relative cursor-pointer group"
                @click="
                  cardData.occasion = occasion.value;
                  isOccasionCustom = false;
                "
              >
                <div
                  class="relative aspect-square rounded-lg border-4 transition-all duration-200 overflow-hidden"
                  :class="
                    cardData.occasion === occasion.value
                      ? 'border-blue-500'
                      : 'border-gray-200 hover:border-blue-400'
                  "
                >
                  <img
                    :src="`/occasion-banners/occasion-${occasion.value}.webp`"
                    :alt="`${occasion.label} occasion example`"
                    class="w-full h-full object-cover"
                  />
                  <div
                    class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end justify-center p-2"
                  >
                    <span class="text-white text-xs font-medium text-center">{{
                      occasion.label
                    }}</span>
                  </div>
                </div>
              </div>
              <div
                class="relative cursor-pointer group"
                @click="
                  isOccasionCustom = true;
                  cardData.occasion = '';
                "
              >
                <div
                  class="aspect-square rounded-lg border-4 transition-all duration-200 flex items-center justify-center text-xs font-medium"
                  :class="
                    isOccasionCustom
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 hover:border-blue-400 bg-white text-gray-700'
                  "
                >
                  <span>Custom</span>
                </div>
              </div>
            </div>
          </UFormField>

          <UFormField v-if="isOccasionCustom" label="Custom Occasion">
            <UInput
              v-model="cardData.occasion"
              placeholder="Enter custom occasion"
              class="w-full"
            />
          </UFormField>
        </div>

        <!-- Art Style Options -->
        <div class="space-y-6">
          <UFormField
            label="Art Style"
            description="Select the visual style for your card"
          >
            <div class="grid grid-cols-3 gap-3">
              <div
                v-for="style in artStyles.slice(0, -1)"
                :key="style.value"
                class="relative cursor-pointer group"
                @click="
                  cardData.artStyle = style.value;
                  isArtStyleCustom = false;
                "
              >
                <div
                  class="relative aspect-square rounded-lg border-4 transition-all duration-200 overflow-hidden"
                  :class="
                    cardData.artStyle === style.value
                      ? 'border-purple-500'
                      : 'border-gray-200 hover:border-purple-400'
                  "
                >
                  <img
                    :src="`/style-examples/style-${style.value}.webp`"
                    :alt="`${style.label} style example`"
                    class="w-full h-full object-cover"
                  />
                  <div
                    class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end justify-center p-2"
                  >
                    <span class="text-white text-xs font-medium text-center">{{
                      style.label
                    }}</span>
                  </div>
                </div>
              </div>
              <div
                class="relative cursor-pointer group"
                @click="
                  cardData.artStyle = '';
                  isArtStyleCustom = true;
                "
              >
                <div
                  class="aspect-square rounded-lg border-4 transition-all duration-200 flex items-center justify-center text-xs font-medium"
                  :class="
                    isArtStyleCustom
                      ? 'border-purple-500 bg-purple-50 text-purple-700'
                      : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                  "
                >
                  <span>Custom</span>
                </div>
              </div>
            </div>
          </UFormField>

          <UFormField v-if="isArtStyleCustom" label="Custom Style">
            <UInput
              v-model="cardData.artStyle"
              placeholder="Describe your preferred style"
              class="w-full"
            />
          </UFormField>
        </div>
      </div>
    </div>

    <div class="flex justify-between mt-8">
      <UButton variant="outline" @click="handleBack">
        <Icon name="i-heroicons-arrow-left" class="mr-2" />
        Back
      </UButton>
      <UButton @click="handleNext" :disabled="!isFormComplete" size="lg">
        Generate Card
        <Icon name="i-heroicons-sparkles" class="ml-2" />
      </UButton>
    </div>
  </div>
</template>
