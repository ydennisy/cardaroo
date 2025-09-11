<script setup lang="ts">
const currentStep = ref('upload');
const uploadedImage = ref<string | null>(null);
const uploadedFile = ref<File | null>(null);
const isGenerating = ref(false);
const generationProgress = ref(0);
const generatedCard = ref<string | null>(null);
const selectedOption = ref<string | null>(null);

const steps = [
  { id: 'upload', label: 'Upload' },
  { id: 'customize', label: 'Customize' },
  { id: 'generate', label: 'Generate' },
  { id: 'fulfill', label: 'Send' },
];

const cardData = ref({
  description: '',
  occasion: '',
  customOccasion: '',
  artStyle: '',
  customStyle: '',
});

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

const ecardData = ref({
  email: '',
  message: '',
});

const physicalData = ref({
  recipientName: '',
  senderEmail: '',
  address: '',
});

const handleFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (file && file.size <= 10 * 1024 * 1024) {
    uploadedFile.value = file;
    const reader = new FileReader();
    reader.onload = (e) => {
      uploadedImage.value = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }
};

const clearImage = () => {
  uploadedImage.value = null;
  uploadedFile.value = null;
};

const isCustomizeValid = computed(() => {
  return (
    cardData.value.description.trim() &&
    cardData.value.occasion &&
    cardData.value.artStyle &&
    (cardData.value.occasion !== 'custom' ||
      cardData.value.customOccasion.trim()) &&
    (cardData.value.artStyle !== 'custom' || cardData.value.customStyle.trim())
  );
});

const cardPreviewText = computed(() => {
  const occasion = cardData.value.occasion;
  const customOccasion = cardData.value.customOccasion;

  const textMap = {
    birthday: { main: 'Happy Birthday!', sub: 'Hope your day is amazing' },
    anniversary: { main: 'Happy Anniversary!', sub: 'Celebrating your love' },
    thank_you: { main: 'Thank You!', sub: 'For everything you do' },
    congratulations: { main: 'Congratulations!', sub: 'So proud of you' },
    get_well: { main: 'Get Well Soon!', sub: 'Thinking of you' },
    custom: {
      main: customOccasion || 'Special Day!',
      sub: 'With love and best wishes',
    },
  };

  return textMap[occasion] || { main: 'Your Card', sub: 'Made with love' };
});

const cardStyleFilter = computed(() => {
  const style = cardData.value.artStyle;
  const filterMap = {
    cartoon: 'saturate-150 contrast-110',
    watercolor: 'saturate-125 brightness-110 blur-sm',
    vintage: 'sepia-50 contrast-125 saturate-75',
    realistic: '',
    modern: 'contrast-125 saturate-110',
  };
  return filterMap[style] || '';
});

const getStepClass = (stepId) => {
  const currentIndex = steps.findIndex((s) => s.id === currentStep.value);
  const stepIndex = steps.findIndex((s) => s.id === stepId);

  if (stepIndex < currentIndex) return 'bg-green-500 text-white';
  if (stepIndex === currentIndex) return 'bg-blue-600 text-white';
  return 'bg-gray-200 text-gray-500';
};

const nextStep = () => {
  const currentIndex = steps.findIndex((s) => s.id === currentStep.value);
  if (currentIndex < steps.length - 1) {
    const nextStepId = steps[currentIndex + 1].id;
    currentStep.value = nextStepId;

    if (nextStepId === 'generate') {
      generateCard();
    }
  }
};

const prevStep = () => {
  const currentIndex = steps.findIndex((s) => s.id === currentStep.value);
  if (currentIndex > 0) {
    currentStep.value = steps[currentIndex - 1].id;
  }
};

const generateCard = async () => {
  if (!uploadedFile.value) return;
  isGenerating.value = true;
  generationProgress.value = 0;
  generatedCard.value = null;

  const progressInterval = setInterval(() => {
    generationProgress.value = Math.min(generationProgress.value + 5, 90);
  }, 100);

  try {
    const formData = new FormData();
    formData.append('image', uploadedFile.value);
    formData.append('description', cardData.value.description);
    formData.append('occasion', cardData.value.occasion);
    formData.append('customOccasion', cardData.value.customOccasion);
    formData.append('artStyle', cardData.value.artStyle);
    formData.append('customStyle', cardData.value.customStyle);

    const response = await fetch('http://localhost:5555/generate-card', {
      method: 'POST',
      body: formData,
    });
    const { result } = await response.json();
    generatedCard.value = result.image || null;
  } catch (e) {
    console.error('generation failed', e);
  } finally {
    clearInterval(progressInterval);
    generationProgress.value = 100;
    isGenerating.value = false;
  }
};

const regenerateCard = () => {
  generateCard();
};

const sendEcard = () => {
  console.log('Sending e-card:', ecardData.value);
  alert('E-card sent successfully!');
};

const orderPhysicalCard = () => {
  console.log('Ordering physical card:', physicalData.value);
  alert('Redirecting to payment...');
};
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
    <AppHeader />

    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
          <h3 class="text-2xl font-bold text-gray-900 mb-6">
            Upload Your Image
          </h3>
          <div class="space-y-6">
            <div
              class="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors"
            >
              <input
                ref="fileInput"
                type="file"
                accept="image/jpeg,image/png"
                @change="handleFileUpload"
                class="hidden"
              />
              <div v-if="!uploadedImage">
                <Icon
                  name="i-heroicons-photo"
                  class="mx-auto h-12 w-12 text-gray-400 mb-4"
                />
                <p class="text-lg font-medium text-gray-900 mb-2">
                  Choose your image
                </p>
                <p class="text-gray-500 mb-4">JPEG or PNG up to 10MB</p>
                <UButton @click="$refs.fileInput.click()" size="lg">
                  Browse Files
                </UButton>
              </div>
              <div v-else class="space-y-4">
                <img
                  :src="uploadedImage"
                  alt="Uploaded image"
                  class="max-w-xs mx-auto rounded-lg shadow-md"
                />
                <p class="text-green-600 font-medium">
                  Image uploaded successfully!
                </p>
                <UButton variant="outline" @click="clearImage" size="sm">
                  Choose Different Image
                </UButton>
              </div>
            </div>
            <div class="flex justify-end">
              <UButton @click="nextStep" :disabled="!uploadedImage" size="lg">
                Continue
                <Icon name="i-heroicons-arrow-right" class="ml-2" />
              </UButton>
            </div>
          </div>
        </div>

        <!-- Customize Step -->
        <div v-if="currentStep === 'customize'">
          <h3 class="text-2xl font-bold text-gray-900 mb-6">
            Customize Your Card
          </h3>
          <div class="space-y-6">
            <!-- Description and Image in full row -->
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <!-- Description - Takes 2/3 width -->
              <div class="lg:col-span-2">
                <UFormField
                  label="Personalization Details"
                  description="Tell us about the person and what they love - we'll use this to make the card uniquely theirs"
                >
                  <UTextarea
                    v-model="cardData.description"
                    placeholder="e.g., They love tennis and playing guitar, or maybe they're obsessed with cats and coffee, or they dream of being an astronaut..."
                    :rows="6"
                    :maxlength="500"
                    class="w-full"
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
                        <Icon
                          name="i-heroicons-photo"
                          class="mx-auto h-8 w-8 mb-2"
                        />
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
                  description="Choose the type of card you want to create"
                >
                  <div class="grid grid-cols-3 gap-3">
                    <div
                      v-for="occasion in occasions.slice(0, -1)"
                      :key="occasion.value"
                      class="relative cursor-pointer group"
                      @click="cardData.occasion = occasion.value"
                    >
                      <div
                        class="aspect-square rounded-lg border-2 transition-all duration-200 flex items-center justify-center text-xs font-medium"
                        :class="
                          cardData.occasion === occasion.value
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                        "
                      >
                        <span>{{ occasion.label }}</span>
                      </div>
                    </div>
                    <div
                      class="relative cursor-pointer group"
                      @click="cardData.occasion = 'custom'"
                    >
                      <div
                        class="aspect-square rounded-lg border-2 transition-all duration-200 flex items-center justify-center text-xs font-medium"
                        :class="
                          cardData.occasion === 'custom'
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                        "
                      >
                        <span>Custom</span>
                      </div>
                    </div>
                  </div>
                </UFormField>

                <UFormField
                  v-if="cardData.occasion === 'custom'"
                  label="Custom Occasion"
                >
                  <UInput
                    v-model="cardData.customOccasion"
                    placeholder="Enter custom occasion"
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
                      @click="cardData.artStyle = style.value"
                    >
                      <div
                        class="aspect-square rounded-lg border-2 transition-all duration-200 flex items-center justify-center text-xs font-medium"
                        :class="
                          cardData.artStyle === style.value
                            ? 'border-purple-500 bg-purple-50 text-purple-700'
                            : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                        "
                      >
                        <span>{{ style.label }}</span>
                      </div>
                    </div>
                    <div
                      class="relative cursor-pointer group"
                      @click="cardData.artStyle = 'custom'"
                    >
                      <div
                        class="aspect-square rounded-lg border-2 transition-all duration-200 flex items-center justify-center text-xs font-medium"
                        :class="
                          cardData.artStyle === 'custom'
                            ? 'border-purple-500 bg-purple-50 text-purple-700'
                            : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                        "
                      >
                        <span>Custom</span>
                      </div>
                    </div>
                  </div>
                </UFormField>

                <UFormField
                  v-if="cardData.artStyle === 'custom'"
                  label="Custom Style"
                >
                  <UInput
                    v-model="cardData.customStyle"
                    placeholder="Describe your preferred style"
                  />
                </UFormField>
              </div>
            </div>
          </div>

          <div class="flex justify-between mt-8">
            <UButton variant="outline" @click="prevStep">
              <Icon name="i-heroicons-arrow-left" class="mr-2" />
              Back
            </UButton>
            <UButton @click="nextStep" :disabled="!isCustomizeValid" size="lg">
              Generate Card
              <Icon name="i-heroicons-sparkles" class="ml-2" />
            </UButton>
          </div>
        </div>

        <!-- Generate Step -->
        <div v-if="currentStep === 'generate'">
          <div class="text-center">
            <div v-if="isGenerating">
              <Icon
                name="i-heroicons-sparkles"
                class="mx-auto h-16 w-16 text-blue-600 mb-4 animate-spin"
              />
              <h3 class="text-2xl font-bold text-gray-900 mb-2">
                Creating Your AI Card...
              </h3>
              <p class="text-gray-600 mb-4">This may take up to 45 seconds</p>
              <div class="max-w-md mx-auto bg-gray-200 rounded-full h-2">
                <div
                  class="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  :style="`width: ${generationProgress}%`"
                ></div>
              </div>
            </div>

            <div v-else-if="generatedCard">
              <h3 class="text-2xl font-bold text-gray-900 mb-6">
                Your Card is Ready!
              </h3>
              <!-- Generated Card Preview -->
              <div class="max-w-md mx-auto mb-6">
                <div class="relative">
                  <!-- Card -->
                  <div
                    class="relative aspect-[4/5] rounded-lg overflow-hidden shadow-xl bg-white"
                  >
                    <!-- Card Background with Image -->
                    <div
                      class="absolute inset-0 bg-cover bg-center"
                      :class="cardStyleFilter"
                      :style="`background-image: url(data:image/png;base64,${generatedCard})`"
                    >
                      <!-- Overlay for text readability -->
                      <div
                        class="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-black/10"
                      ></div>
                    </div>

                    <!-- Text Overlay -->
                    <div
                      class="absolute bottom-0 left-0 right-0 p-6 text-white"
                    >
                      <div class="text-center">
                        <h4 class="text-2xl font-bold mb-2 text-shadow-lg">
                          {{ cardPreviewText.main }}
                        </h4>
                        <p class="text-base opacity-90 text-shadow">
                          {{ cardPreviewText.sub }}
                        </p>
                        <div class="mt-3">
                          <p class="text-xs opacity-75">Made with AI ❤️</p>
                        </div>
                      </div>
                    </div>

                    <!-- Card border effect -->
                    <div
                      class="absolute inset-0 border border-gray-200 rounded-lg pointer-events-none"
                    ></div>
                  </div>

                  <!-- Card shadow -->
                  <div
                    class="absolute inset-0 bg-gray-300 rounded-lg transform translate-x-1 translate-y-1 -z-10"
                  ></div>
                </div>
              </div>
              <div class="flex justify-center space-x-4">
                <UButton variant="outline" @click="regenerateCard">
                  <Icon name="i-heroicons-arrow-path" class="mr-2" />
                  Regenerate
                </UButton>
                <UButton @click="nextStep" size="lg">
                  Choose Delivery
                  <Icon name="i-heroicons-arrow-right" class="ml-2" />
                </UButton>
              </div>
            </div>
          </div>
        </div>

        <!-- Fulfill Step -->
        <div v-if="currentStep === 'fulfill'">
          <h3 class="text-2xl font-bold text-gray-900 mb-6">
            How would you like to send your card?
          </h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <!-- E-Card Option -->
            <div
              class="border-2 border-gray-200 rounded-lg p-6 hover:border-blue-400 transition-colors cursor-pointer"
              :class="
                selectedOption === 'ecard' ? 'border-blue-500 bg-blue-50' : ''
              "
              @click="selectedOption = 'ecard'"
            >
              <div class="text-center">
                <Icon
                  name="i-heroicons-envelope"
                  class="mx-auto h-12 w-12 text-blue-600 mb-4"
                />
                <h4 class="text-lg font-bold text-gray-900 mb-2">
                  Send E-Card
                </h4>
                <p class="text-gray-600 mb-4">Send instantly via email</p>
                <div
                  class="bg-green-100 text-green-800 text-sm font-medium px-3 py-1 rounded-full inline-block"
                >
                  FREE
                </div>
              </div>
            </div>

            <!-- Physical Card Option -->
            <div
              class="border-2 border-gray-200 rounded-lg p-6 hover:border-purple-400 transition-colors cursor-pointer"
              :class="
                selectedOption === 'physical'
                  ? 'border-purple-500 bg-purple-50'
                  : ''
              "
              @click="selectedOption = 'physical'"
            >
              <div class="text-center">
                <Icon
                  name="i-heroicons-gift"
                  class="mx-auto h-12 w-12 text-purple-600 mb-4"
                />
                <h4 class="text-lg font-bold text-gray-900 mb-2">
                  Physical Card
                </h4>
                <p class="text-gray-600 mb-4">Premium printed & shipped</p>
                <div
                  class="bg-purple-100 text-purple-800 text-sm font-medium px-3 py-1 rounded-full inline-block"
                >
                  $4.99
                </div>
              </div>
            </div>
          </div>

          <!-- E-Card Form -->
          <div v-if="selectedOption === 'ecard'" class="mt-8 space-y-4">
            <UFormField label="Recipient Email">
              <UInput
                v-model="ecardData.email"
                type="email"
                placeholder="recipient@example.com"
              />
            </UFormField>
            <UFormField label="Personal Message">
              <UTextarea
                v-model="ecardData.message"
                placeholder="Add a personal message..."
                :rows="3"
              />
            </UFormField>
            <UButton @click="sendEcard" size="lg" class="w-full">
              <Icon name="i-heroicons-paper-airplane" class="mr-2" />
              Send E-Card
            </UButton>
          </div>

          <!-- Physical Card Form -->
          <div v-if="selectedOption === 'physical'" class="mt-8 space-y-4">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <UFormField label="Recipient Name">
                <UInput
                  v-model="physicalData.recipientName"
                  placeholder="John Doe"
                />
              </UFormField>
              <UFormField label="Your Email">
                <UInput
                  v-model="physicalData.senderEmail"
                  type="email"
                  placeholder="your@example.com"
                />
              </UFormField>
            </div>
            <UFormField label="Shipping Address">
              <UTextarea
                v-model="physicalData.address"
                placeholder="123 Main St, City, State, ZIP"
                :rows="3"
              />
            </UFormField>
            <UButton @click="orderPhysicalCard" size="lg" class="w-full">
              <Icon name="i-heroicons-credit-card" class="mr-2" />
              Order Physical Card - $4.99
            </UButton>
          </div>

          <div class="flex justify-center mt-8">
            <UButton variant="outline" @click="prevStep">
              <Icon name="i-heroicons-arrow-left" class="mr-2" />
              Back to Card
            </UButton>
          </div>
        </div>
      </div>
    </div>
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
