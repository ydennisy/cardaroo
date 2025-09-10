<script setup>
const currentStep = ref('examples');
const uploadedImage = ref(null);
const isGenerating = ref(false);
const generationProgress = ref(0);
const generatedCard = ref(false);
const selectedOption = ref(null);

const steps = [
  { id: 'upload', label: 'Upload' },
  { id: 'customize', label: 'Customize' },
  { id: 'generate', label: 'Generate' },
  { id: 'fulfill', label: 'Send' },
];

const exampleCards = [
  {
    id: 1,
    title: 'Happy Birthday Sarah!',
    subtitle: 'Hope your day is amazing',
    footer: 'Love, Mom & Dad',
    gradient: 'from-pink-500 to-rose-400',
    description: 'Colorful birthday theme with balloons',
  },
  {
    id: 2,
    title: 'Congratulations!',
    subtitle: 'On your graduation',
    footer: 'So proud of you!',
    gradient: 'from-blue-500 to-indigo-600',
    description: 'Elegant celebration design',
  },
  {
    id: 3,
    title: 'Thank You',
    subtitle: 'For everything you do',
    footer: 'With gratitude',
    gradient: 'from-green-500 to-emerald-600',
    description: 'Heartfelt appreciation card',
  },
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

const startCreating = () => {
  currentStep.value = 'upload';
};

const handleFileUpload = (event) => {
  const file = event.target.files[0];
  if (file && file.size <= 10 * 1024 * 1024) {
    // 10MB limit
    const reader = new FileReader();
    reader.onload = (e) => {
      uploadedImage.value = e.target.result;
    };
    reader.readAsDataURL(file);
  }
};

const clearImage = () => {
  uploadedImage.value = null;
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

const generateCard = () => {
  isGenerating.value = true;
  generationProgress.value = 0;
  generatedCard.value = false;

  // Simulate AI generation process
  const interval = setInterval(() => {
    generationProgress.value += 2;
    if (generationProgress.value >= 100) {
      clearInterval(interval);
      isGenerating.value = false;
      generatedCard.value = true;
    }
  }, 100);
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
    <!-- Header -->
    <header class="bg-white shadow-sm">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div class="flex items-center justify-between">
          <h1 class="text-2xl font-bold text-gray-900">AI Card Generator</h1>
          <UButton variant="outline" size="sm">Blog</UButton>
        </div>
      </div>
    </header>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Hero Section with Examples -->
      <div v-if="currentStep === 'examples'" class="text-center mb-12">
        <h2 class="text-4xl font-bold text-gray-900 mb-4">
          Create Personalized AI Cards in Seconds
        </h2>
        <p class="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
          Upload your photo, describe your vision, and watch AI create the
          perfect greeting card. Send as free e-card or order premium printed
          cards.
        </p>

        <!-- Example Cards Gallery -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div
            v-for="example in exampleCards"
            :key="example.id"
            class="group cursor-pointer"
          >
            <div
              class="bg-white rounded-lg shadow-lg overflow-hidden transform transition-transform group-hover:scale-105"
            >
              <div class="h-48 bg-gradient-to-br" :class="example.gradient">
                <div
                  class="p-6 h-full flex flex-col justify-between text-white"
                >
                  <div>
                    <h3 class="text-lg font-bold">{{ example.title }}</h3>
                    <p class="text-sm opacity-90">{{ example.subtitle }}</p>
                  </div>
                  <p class="text-xs opacity-75">{{ example.footer }}</p>
                </div>
              </div>
              <div class="p-3 text-sm text-gray-600">
                {{ example.description }}
              </div>
            </div>
          </div>
        </div>

        <UButton
          size="xl"
          @click="startCreating"
          class="bg-gradient-to-r from-blue-600 to-purple-600"
        >
          Start Creating Your Card
          <Icon name="i-heroicons-arrow-right" class="ml-2" />
        </UButton>
      </div>

      <!-- Creation Flow -->
      <div v-else class="max-w-4xl mx-auto">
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
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div class="space-y-6">
                <UFormField
                  label="Card Description"
                  description="Describe how you want your card to look"
                >
                  <UTextarea
                    v-model="cardData.description"
                    placeholder="e.g., Make it look festive with birthday decorations, bright colors, and celebration theme..."
                    :rows="4"
                    :maxlength="500"
                  />
                  <p class="text-xs text-gray-500 mt-1">
                    {{ cardData.description.length }}/500 characters
                  </p>
                </UFormField>

                <UFormField label="Occasion">
                  <USelect
                    v-model="cardData.occasion"
                    :items="occasions"
                    placeholder="Select occasion"
                  />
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

                <UFormField label="Art Style">
                  <USelect
                    v-model="cardData.artStyle"
                    :items="artStyles"
                    placeholder="Select art style"
                  />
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

              <div class="space-y-4">
                <h4 class="font-semibold text-gray-900">Preview</h4>
                <div
                  class="bg-gray-100 rounded-lg p-4 aspect-[4/5] flex items-center justify-center"
                >
                  <div v-if="uploadedImage" class="text-center">
                    <img
                      :src="uploadedImage"
                      alt="Your image"
                      class="max-w-full max-h-40 mx-auto rounded mb-4"
                    />
                    <p class="text-sm text-gray-600">
                      Your image will be transformed based on your
                      customizations
                    </p>
                  </div>
                  <div v-else class="text-gray-500">
                    Upload an image to see preview
                  </div>
                </div>
              </div>
            </div>

            <div class="flex justify-between mt-8">
              <UButton variant="outline" @click="prevStep">
                <Icon name="i-heroicons-arrow-left" class="mr-2" />
                Back
              </UButton>
              <UButton
                @click="nextStep"
                :disabled="!isCustomizeValid"
                size="lg"
              >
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
                  Your AI Card is Ready!
                </h3>
                <div
                  class="max-w-md mx-auto bg-gradient-to-br from-pink-500 to-yellow-500 rounded-lg p-8 text-white mb-6 shadow-xl"
                >
                  <h4 class="text-xl font-bold mb-2">Happy Birthday!</h4>
                  <p class="text-pink-100 mb-4">
                    Wishing you joy and celebration
                  </p>
                  <div class="text-right">
                    <p class="text-xs text-pink-200">Made with AI ❤️</p>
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
  </div>
</template>
