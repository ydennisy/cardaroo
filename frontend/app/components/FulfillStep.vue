<script setup lang="ts">
import type { FormSubmitEvent, FormError } from '@nuxt/ui';

interface Props {
  generatedCardId: string | null;
  generatedCard?: string | null;
}

interface Emits {
  (e: 'back'): void;
  (e: 'checkout', payload: CheckoutData): void;
  (e: 'send-ecard', payload: EcardData): void;
}

type CurrencyCode = 'GBP' | 'USD' | 'EUR';

type ShippingMethod =
  | 'budget'
  | 'standard'
  | 'standardplus'
  | 'express'
  | 'overnight';

type QuoteResponse = {
  shippingMethod: ShippingMethod;
  currencyCode: CurrencyCode;
  carrier: { name: string; service: string };
  cost: {
    card: number;
    shipping: number;
    tax: number;
    total: number;
  };
};

interface ShippingAddress {
  firstName: string;
  lastName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  country: string;
}

interface EcardData {
  email: string;
  message: string;
}

interface CheckoutData {
  shippingMethod: ShippingMethod;
  shippingAddress: ShippingAddress;
  quote: QuoteResponse;
}

interface PhysicalData {
  country: string;
  currency: CurrencyCode;
  selectedShippingMethod: ShippingMethod | '';
  quotes: QuoteResponse[];
  isLoadingQuotes: boolean;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const SUPPORTED_COUNTRIES = [
  { label: 'United Kingdom', value: 'GB' },
  { label: 'United States', value: 'US' },
  { label: 'Canada', value: 'CA' },
  { label: 'Australia', value: 'AU' },
  { label: 'Germany', value: 'DE' },
  { label: 'France', value: 'FR' },
  { label: 'Italy', value: 'IT' },
  { label: 'Spain', value: 'ES' },
  { label: 'Netherlands', value: 'NL' },
  { label: 'Japan', value: 'JP' },
];

const CURRENCIES = [
  { label: 'GBP (£)', value: 'GBP' },
  { label: 'USD ($)', value: 'USD' },
  { label: 'EUR (€)', value: 'EUR' },
];

// State
const selectedOption = ref<'ecard' | 'physical' | null>(null);
const currentSubStep = ref<'select-type' | 'shipping-details' | 'address'>(
  'select-type'
);

// E-card state
const ecardData = ref<EcardData>({
  email: '',
  message: '',
});

// Physical card state
const physicalData = ref<PhysicalData>({
  country: 'GB',
  currency: 'GBP',
  selectedShippingMethod: '',
  quotes: [],
  isLoadingQuotes: false,
});

// Shipping address state
const shippingAddress = ref<ShippingAddress>({
  firstName: '',
  lastName: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  stateProvince: '',
  postalCode: '',
  country: 'GB',
});

const sendToSelf = ref(false);

// Computed
const selectedQuote = computed(() =>
  physicalData.value.quotes.find(
    (q) => q.shippingMethod === physicalData.value.selectedShippingMethod
  )
);

const isAddressValid = computed(() => {
  const addr = shippingAddress.value;
  return !!(
    addr.firstName.trim() &&
    addr.lastName.trim() &&
    addr.addressLine1.trim() &&
    addr.city.trim() &&
    addr.postalCode.trim() &&
    addr.country
  );
});

const formatCurrency = (amount: number, currency: string) => {
  const symbols: Record<string, string> = { USD: '$', GBP: '£', EUR: '€' };
  return `${symbols[currency] || currency} ${amount.toFixed(2)}`;
};

// Methods
function isQuoteResponse(value: unknown): value is QuoteResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as any).shippingMethod === 'string' &&
    typeof (value as any).currencyCode === 'string' &&
    typeof (value as any).carrier === 'object' &&
    typeof (value as any).carrier?.name === 'string' &&
    typeof (value as any).carrier?.service === 'string' &&
    typeof (value as any).cost?.card === 'number' &&
    typeof (value as any).cost?.shipping === 'number' &&
    typeof (value as any).cost?.tax === 'number' &&
    typeof (value as any).cost?.total === 'number'
  );
}

const fetchQuotes = async () => {
  if (!physicalData.value.country || !physicalData.value.currency) {
    return;
  }

  physicalData.value.isLoadingQuotes = true;
  physicalData.value.quotes = [];
  physicalData.value.selectedShippingMethod = '';

  try {
    const response = await fetch(
      `http://localhost:5555/get-quote?destinationCountryCode=${physicalData.value.country}&currencyCode=${physicalData.value.currency}`
    );
    const data = await response.json();
    if (!Array.isArray(data.quotes) || !data.quotes.every(isQuoteResponse)) {
      throw new Error('invalid quote response');
    }
    physicalData.value.quotes = data.quotes;
  } catch (err) {
    console.error('failed to fetch quotes', err);
    alert('Failed to load shipping options. Please try again.');
  } finally {
    physicalData.value.isLoadingQuotes = false;
  }
};

const validateAddress = (state: ShippingAddress): FormError[] => {
  const errors: FormError[] = [];
  if (!state.firstName?.trim()) {
    errors.push({ name: 'firstName', message: 'First name is required' });
  }
  if (!state.lastName?.trim()) {
    errors.push({ name: 'lastName', message: 'Last name is required' });
  }
  if (!state.addressLine1?.trim()) {
    errors.push({ name: 'addressLine1', message: 'Address is required' });
  }
  if (!state.city?.trim()) {
    errors.push({ name: 'city', message: 'City is required' });
  }
  if (!state.postalCode?.trim()) {
    errors.push({ name: 'postalCode', message: 'Postal code is required' });
  }
  if (!state.country) {
    errors.push({ name: 'country', message: 'Country is required' });
  }

  return errors;
};

const handleAddressSubmit = (event: FormSubmitEvent<ShippingAddress>) => {
  const method = physicalData.value.selectedShippingMethod;
  if (!method || !selectedQuote.value || !props.generatedCardId) {
    return;
  }
  emit('checkout', {
    shippingMethod: method,
    shippingAddress: event.data,
    quote: selectedQuote.value,
  });
};

const handleEcardSend = () => {
  if (ecardData.value.email && ecardData.value.message) {
    emit('send-ecard', ecardData.value);
  }
};

const goToAddressStep = () => {
  if (physicalData.value.selectedShippingMethod && selectedQuote.value) {
    // Set shipping address country to match destination
    shippingAddress.value.country = physicalData.value.country;
    currentSubStep.value = 'address';
  }
};

const backToShipping = () => {
  currentSubStep.value = 'shipping-details';
};

// Watchers
watch(selectedOption, (val) => {
  if (val === 'physical') {
    currentSubStep.value = 'shipping-details';
    fetchQuotes();
  } else if (val === 'ecard') {
    currentSubStep.value = 'select-type';
  }
});

// Shipping method display names
const getShippingMethodLabel = (method: string) => {
  const labels: Record<string, string> = {
    budget: 'Budget (5-10 days)',
    standard: 'Standard (3-5 days)',
    standardplus: 'Standard Plus (2-3 days)',
    express: 'Express (1-2 days)',
    overnight: 'Overnight',
  };
  return labels[method] || method;
};
</script>

<template>
  <div>
    <!-- Main Selection (visible when no option selected or e-card selected) -->
    <div v-if="currentSubStep === 'select-type' || selectedOption === 'ecard'">
      <h3 class="text-2xl font-bold text-gray-900 mb-6">
        How would you like to send your card?
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- E-Card Option -->
        <div
          class="border-2 rounded-lg p-6 transition-colors cursor-pointer"
          :class="
            selectedOption === 'ecard'
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-200 hover:border-blue-400'
          "
          @click="selectedOption = 'ecard'"
        >
          <div class="text-center">
            <Icon
              name="i-heroicons-envelope"
              class="mx-auto h-12 w-12 text-blue-600 mb-4"
            />
            <h4 class="text-lg font-bold text-gray-900 mb-2">Send E-Card</h4>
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
          class="border-2 rounded-lg p-6 transition-colors cursor-pointer"
          :class="
            selectedOption === 'physical'
              ? 'border-purple-500 bg-purple-50'
              : 'border-gray-200 hover:border-purple-400'
          "
          @click="selectedOption = 'physical'"
        >
          <div class="text-center">
            <Icon
              name="i-heroicons-gift"
              class="mx-auto h-12 w-12 text-purple-600 mb-4"
            />
            <h4 class="text-lg font-bold text-gray-900 mb-2">Physical Card</h4>
            <p class="text-gray-600 mb-4">Premium printed & shipped</p>
            <div
              class="bg-purple-100 text-purple-800 text-sm font-medium px-3 py-1 rounded-full inline-block"
            >
              From £4.99
            </div>
          </div>
        </div>
      </div>

      <!-- E-Card Form -->
      <div v-if="selectedOption === 'ecard'" class="mt-8 space-y-4">
        <UFormField label="Recipient Email" required>
          <UInput
            v-model="ecardData.email"
            type="email"
            placeholder="recipient@example.com"
            size="lg"
          />
        </UFormField>

        <UFormField
          label="Personal Message"
          description="Add a heartfelt message to go with your card"
        >
          <UTextarea
            v-model="ecardData.message"
            placeholder="Wishing you a wonderful day..."
            :rows="4"
            :maxlength="500"
          />
          <template #help>
            <span class="text-xs"
              >{{ ecardData.message.length }}/500 characters</span
            >
          </template>
        </UFormField>

        <UButton
          @click="handleEcardSend"
          size="lg"
          class="w-full"
          :disabled="!ecardData.email || !ecardData.message"
        >
          <Icon name="i-heroicons-paper-airplane" class="mr-2" />
          Send E-Card
        </UButton>
      </div>
    </div>

    <!-- Physical Card: Shipping Details -->
    <div
      v-if="
        selectedOption === 'physical' && currentSubStep === 'shipping-details'
      "
    >
      <div class="flex items-center mb-6">
        <UButton
          variant="ghost"
          size="sm"
          icon="i-heroicons-arrow-left"
          @click="
            selectedOption = null;
            currentSubStep = 'select-type';
          "
        />
        <h3 class="text-2xl font-bold text-gray-900 ml-3">Shipping Details</h3>
      </div>

      <div class="space-y-6">
        <!-- Country and Currency Selection -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <UFormField label="Delivery Country" required>
            <USelect
              v-model="physicalData.country"
              :items="SUPPORTED_COUNTRIES"
              option-attribute="label"
              value-attribute="value"
              placeholder="Select country"
              size="lg"
              @change="fetchQuotes"
            />
          </UFormField>

          <UFormField label="Currency" required>
            <USelect
              v-model="physicalData.currency"
              :items="CURRENCIES"
              option-attribute="label"
              value-attribute="value"
              size="lg"
              @change="fetchQuotes"
            />
          </UFormField>
        </div>

        <!-- Loading State -->
        <div v-if="physicalData.isLoadingQuotes" class="text-center py-8">
          <Icon
            name="i-heroicons-arrow-path"
            class="mx-auto h-8 w-8 text-blue-600 animate-spin mb-2"
          />
          <p class="text-gray-600">Loading shipping options...</p>
        </div>

        <!-- Shipping Options -->
        <div v-else-if="physicalData.quotes.length > 0" class="space-y-4">
          <UFormField label="Select Shipping Speed" required>
            <div class="space-y-3">
              <label
                v-for="quote in physicalData.quotes"
                :key="quote.shippingMethod"
                class="block"
              >
                <div
                  class="border-2 rounded-lg p-4 cursor-pointer transition-all"
                  :class="
                    physicalData.selectedShippingMethod === quote.shippingMethod
                      ? 'border-purple-500 bg-purple-50'
                      : 'border-gray-200 hover:border-purple-300'
                  "
                  @click="
                    physicalData.selectedShippingMethod = quote.shippingMethod
                  "
                >
                  <div class="flex items-center justify-between">
                    <div class="flex items-center space-x-3">
                      <input
                        type="radio"
                        :value="quote.shippingMethod"
                        v-model="physicalData.selectedShippingMethod"
                        class="text-purple-600 focus:ring-purple-500"
                      />
                      <div>
                        <p class="font-medium text-gray-900">
                          {{ getShippingMethodLabel(quote.shippingMethod) }}
                        </p>
                        <p class="text-sm text-gray-600">
                          Includes card & shipping
                        </p>
                      </div>
                    </div>
                    <div class="text-right">
                      <p class="font-bold text-lg text-purple-600">
                        {{
                          formatCurrency(quote.cost.total, quote.currencyCode)
                        }}
                      </p>
                      <p class="text-xs text-gray-500">
                        Card:
                        {{
                          formatCurrency(quote.cost.card, quote.currencyCode)
                        }}
                        + Shipping:
                        {{
                          formatCurrency(
                            quote.cost.shipping,
                            quote.currencyCode
                          )
                        }}
                      </p>
                    </div>
                  </div>
                </div>
              </label>
            </div>
          </UFormField>

          <UButton
            @click="goToAddressStep"
            size="lg"
            class="w-full"
            :disabled="!physicalData.selectedShippingMethod"
          >
            Continue to Delivery Address
            <Icon name="i-heroicons-arrow-right" class="ml-2" />
          </UButton>
        </div>

        <!-- No quotes available -->
        <div
          v-else-if="
            physicalData.country &&
            physicalData.currency &&
            !physicalData.isLoadingQuotes
          "
          class="text-center py-8"
        >
          <Icon
            name="i-heroicons-exclamation-triangle"
            class="mx-auto h-8 w-8 text-yellow-500 mb-2"
          />
          <p class="text-gray-600">
            No shipping options available for the selected country.
          </p>
        </div>
      </div>
    </div>

    <!-- Physical Card: Shipping Address -->
    <div v-if="selectedOption === 'physical' && currentSubStep === 'address'">
      <div class="flex items-center mb-6">
        <UButton
          variant="ghost"
          size="sm"
          icon="i-heroicons-arrow-left"
          @click="backToShipping"
        />
        <h3 class="text-2xl font-bold text-gray-900 ml-3">Delivery Address</h3>
      </div>

      <!-- Send to self notice -->
      <div class="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div class="flex items-start">
          <Icon
            name="i-heroicons-information-circle"
            class="h-5 w-5 text-blue-600 mt-0.5 mr-2"
          />
          <div>
            <p class="text-sm text-blue-800">
              <strong>Sending to yourself?</strong> That's perfectly fine! Enter
              your own address here if you want to hand-deliver this special
              card.
            </p>
            <p class="text-xs text-blue-600 mt-1">
              You'll enter billing details separately at checkout.
            </p>
          </div>
        </div>
      </div>

      <UForm
        :state="shippingAddress"
        :validate="validateAddress"
        @submit="handleAddressSubmit"
        class="space-y-6"
      >
        <!-- Name Fields -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <UFormField label="First Name" name="firstName" required>
            <UInput
              v-model="shippingAddress.firstName"
              placeholder="John"
              size="lg"
            />
          </UFormField>

          <UFormField label="Last Name" name="lastName" required>
            <UInput
              v-model="shippingAddress.lastName"
              placeholder="Doe"
              size="lg"
            />
          </UFormField>
        </div>

        <!-- Address Fields -->
        <UFormField label="Address Line 1" name="addressLine1" required>
          <UInput
            v-model="shippingAddress.addressLine1"
            placeholder="123 Main Street"
            size="lg"
          />
        </UFormField>

        <UFormField label="Address Line 2" name="addressLine2" hint="Optional">
          <UInput
            v-model="shippingAddress.addressLine2"
            placeholder="Apartment, suite, etc."
            size="lg"
          />
        </UFormField>

        <!-- City/State/Postal -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <UFormField label="City" name="city" required>
            <UInput
              v-model="shippingAddress.city"
              placeholder="London"
              size="lg"
            />
          </UFormField>

          <UFormField
            :label="physicalData.country === 'US' ? 'State' : 'County/Province'"
            name="stateProvince"
            :required="physicalData.country === 'US'"
          >
            <UInput
              v-model="shippingAddress.stateProvince"
              placeholder="Greater London"
              size="lg"
            />
          </UFormField>

          <UFormField
            :label="physicalData.country === 'US' ? 'ZIP Code' : 'Postal Code'"
            name="postalCode"
            required
          >
            <UInput
              v-model="shippingAddress.postalCode"
              placeholder="SW1A 1AA"
              size="lg"
            />
          </UFormField>
        </div>

        <!-- Country (locked to destination) -->
        <UFormField label="Country" name="country" required>
          <UInput
            :model-value="
              SUPPORTED_COUNTRIES.find(
                (c) => c.value === shippingAddress.country
              )?.label
            "
            disabled
            size="lg"
          />
          <template #help>
            <span class="text-xs text-gray-500"
              >Must match shipping country selected</span
            >
          </template>
        </UFormField>

        <!-- Order Summary -->
        <div class="border-t pt-6">
          <div class="bg-gray-50 rounded-lg p-4">
            <h4 class="font-medium text-gray-900 mb-3">Order Summary</h4>
            <div class="space-y-2 text-sm">
              <div class="flex justify-between">
                <span class="text-gray-600">Card + Printing</span>
                <span class="font-medium">
                  {{
                    formatCurrency(
                      selectedQuote?.cost.card || 0,
                      physicalData.currency
                    )
                  }}
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-600">
                  Shipping ({{
                    getShippingMethodLabel(physicalData.selectedShippingMethod)
                  }})
                </span>
                <span class="font-medium">
                  {{
                    formatCurrency(
                      selectedQuote?.cost.shipping || 0,
                      physicalData.currency
                    )
                  }}
                </span>
              </div>
              <div class="border-t pt-2 mt-2">
                <div class="flex justify-between text-base">
                  <span class="font-medium text-gray-900">Total</span>
                  <span class="font-bold text-purple-600">
                    {{
                      formatCurrency(
                        selectedQuote?.cost.total || 0,
                        physicalData.currency
                      )
                    }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Submit Button -->
        <UButton
          type="submit"
          size="lg"
          class="w-full"
          :disabled="!isAddressValid"
        >
          <Icon name="i-heroicons-credit-card" class="mr-2" />
          Proceed to Payment
        </UButton>
      </UForm>
    </div>

    <!-- Navigation -->
    <div v-if="!selectedOption" class="flex justify-center mt-8">
      <UButton variant="outline" @click="emit('back')">
        <Icon name="i-heroicons-arrow-left" class="mr-2" />
        Back to Card
      </UButton>
    </div>
  </div>
</template>
