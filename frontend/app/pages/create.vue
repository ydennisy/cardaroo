<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core';

const {
  steps,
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
  handleCardDataUpdate,
  handleSendEcard,
  handleCheckout,
  ecardStatus,
  ecardError,
} = useCreateFlow();

const isMobile = useMediaQuery('(max-width: 640px)');

const stepperItems = computed(() =>
  steps.map((step) => ({
    value: step.id,
    title: step.label,
    description: step.description,
  }))
);

const stepperOrientation = computed(() =>
  isMobile.value ? 'vertical' : 'horizontal'
);

const stepperSize = computed(() => (isMobile.value ? 'sm' : 'md'));

const stepperUi = computed(() =>
  isMobile.value
    ? {
        wrapper: 'items-start text-left gap-1',
        title: 'text-base font-semibold text-slate-800',
        description: 'text-sm text-slate-500',
        separator: 'hidden',
      }
    : {
        wrapper: 'items-center text-center gap-1',
        title: 'text-sm font-semibold text-slate-700',
        description: 'text-xs text-slate-500',
        separator: 'hidden sm:block',
      }
);

const handleChangeImageRequest = () => {
  handleGenerated({ image: null, id: null });
  handleClear();
  currentStep.value = 'upload';
};

const handleCustomizeRequest = () => {
  handleGenerated({ image: null, id: null });
  currentStep.value = 'customize';
};
</script>

<template>
  <div
    class="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex flex-col"
  >
    <AppHeader />

    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-grow">
      <!-- Progress Steps -->
      <div class="mb-8">
        <UStepper
          v-model="currentStep"
          :items="stepperItems"
          :orientation="stepperOrientation"
          :size="stepperSize"
          :default-value="stepperItems[0]?.value"
          :ui="stepperUi"
          class="w-full"
        />
      </div>

      <div class="bg-white rounded-xl shadow-lg p-8">
        <!-- Upload Step -->
        <div v-if="currentStep === 'upload'">
          <UploadStep
            @upload="handleUpload"
            @clear="handleClear"
            @next="nextStep"
          />
        </div>

        <!-- Customize Step -->
        <div v-if="currentStep === 'customize'">
          <CustomizeStep
            :uploaded-image="uploadedImage"
            :initial-card-data="cardData"
            @update="handleCardDataUpdate"
            @next="nextStep"
            @back="prevStep"
          />
        </div>
        <!-- Generate Step -->
        <div v-if="currentStep === 'generate'">
          <GenerateStep
            :file="uploadedFile"
            :card-data="cardData"
            @generated="handleGenerated"
            @next="nextStep"
            @change-image="handleChangeImageRequest"
            @customize="handleCustomizeRequest"
          />
        </div>

        <!-- Fulfill Step -->
        <div v-if="currentStep === 'fulfill'">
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
    </div>

    <AppFooter />
  </div>
</template>

<style scoped>
.text-shadow {
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
}

.text-shadow-lg {
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
}
</style>
