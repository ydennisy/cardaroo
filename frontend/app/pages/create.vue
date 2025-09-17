<script setup lang="ts">
import { useCreateFlow } from '~/composables/use-create-flow';

const {
  steps,
  currentStep,
  uploadedImage,
  uploadedFile,
  generatedCard,
  generatedCardId,
  cardData,
  getStepClass,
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
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex flex-col">
    <AppHeader />

    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-grow">
      <!-- Progress Steps -->
      <div class="mb-8">
        <div class="flex items-center justify-center space-x-4">
          <div
            v-for="(step, index) in steps"
            :key="step.id"
            class="flex items-center"
          >
            <div
              class="flex items-center justify-center w-10 h-10 rounded-full transition-colors"
              :class="getStepClass(step.id)"
            >
              <span class="text-sm font-medium">{{ index + 1 }}</span>
            </div>
            <span
              class="ml-2 text-sm font-medium"
              :class="
                currentStep === step.id ? 'text-blue-600' : 'text-gray-500'
              "
            >
              {{ step.label }}
            </span>
            <Icon
              v-if="index < steps.length - 1"
              name="i-heroicons-chevron-right"
              class="ml-4 text-gray-400"
            />
          </div>
        </div>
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
