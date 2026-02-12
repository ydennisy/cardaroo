<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { apiUrl } from '~/composables/use-api';
import {
  toBasicAuthHeader,
  readStoredAdminCredentials,
} from '~/utils/admin-auth';

definePageMeta({
  layout: 'admin',
  ssr: false,
});

useHead({
  title: 'Admin · Facebook publishing',
});

type ScheduleMode = 'now' | 'schedule';

type FacebookCopyResponse = {
  copy: string;
  image: {
    base64: string;
    mimeType: string;
    url: string;
  };
};

const DEFAULT_IMAGE_ID = 'a95e25f0-76fd-4b27-9156-739b03fbc385';
const MAX_SCHEDULE_DAYS = 30;
const MAX_SCHEDULE_MS = MAX_SCHEDULE_DAYS * 24 * 60 * 60 * 1000;

const imageId = ref(DEFAULT_IMAGE_ID);
const isGenerating = ref(false);
const generateError = ref<string | null>(null);
const generatedData = ref<FacebookCopyResponse | null>(null);
const postMessage = ref('');
const isPosting = ref(false);
const postError = ref<string | null>(null);
const postSuccess = ref<Record<string, unknown> | null>(null);
const scheduleMode = ref<ScheduleMode>('now');
const scheduleDateTime = ref('');

const scheduleOptions = [
  { label: 'Publish immediately', value: 'now' satisfies ScheduleMode },
  { label: 'Schedule for later', value: 'schedule' satisfies ScheduleMode },
];

const scheduleFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const previewImageSrc = computed(() => {
  if (!generatedData.value) return '';
  const { base64, mimeType } = generatedData.value.image;
  return `data:${mimeType};base64,${base64}`;
});

const scheduleBounds = computed(() => {
  const now = new Date();
  const max = new Date(now.getTime() + MAX_SCHEDULE_MS);
  return {
    min: formatDateTimeLocal(now),
    max: formatDateTimeLocal(max),
  };
});

const scheduleLabel = computed(() => {
  if (scheduleMode.value === 'schedule' && scheduleDateTime.value) {
    const date = new Date(scheduleDateTime.value);
    if (!Number.isNaN(date.getTime())) {
      return `Scheduled for ${scheduleFormatter.format(date)}`;
    }
    return 'Scheduled for later';
  }
  return 'Will publish immediately';
});

const isPostReady = computed(() =>
  Boolean(generatedData.value && postMessage.value.trim().length > 0)
);

const postSuccessDetails = computed(() =>
  postSuccess.value ? JSON.stringify(postSuccess.value, null, 2) : ''
);

watch(scheduleMode, (mode) => {
  if (mode === 'schedule' && !scheduleDateTime.value) {
    scheduleDateTime.value = scheduleBounds.value.min;
  }
  if (mode === 'now') {
    scheduleDateTime.value = '';
  }
});

function resetWorkflow() {
  generatedData.value = null;
  postMessage.value = '';
  postSuccess.value = null;
  postError.value = null;
  scheduleMode.value = 'now';
  scheduleDateTime.value = '';
}

async function generateCopy() {
  const trimmedId = imageId.value.trim();
  generateError.value = null;
  postError.value = null;
  postSuccess.value = null;

  if (!trimmedId) {
    generateError.value = 'Please provide an image ID to continue.';
    return;
  }

  const creds = readStoredAdminCredentials();
  if (!creds) {
    generateError.value =
      'No credentials loaded. Log in on any admin page first.';
    return;
  }

  isGenerating.value = true;
  try {
    const response = await fetch(apiUrl('/admin/create-facebook-post-copy'), {
      method: 'POST',
      headers: {
        Authorization: toBasicAuthHeader(creds),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ id: trimmedId }),
    });

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(text || 'Failed to generate Facebook copy');
    }

    const data = (await response.json()) as FacebookCopyResponse;
    generatedData.value = data;
    postMessage.value = data.copy.trim();
    scheduleMode.value = 'now';
    scheduleDateTime.value = '';
  } catch (error) {
    generateError.value =
      error instanceof Error
        ? error.message
        : 'Failed to generate Facebook copy';
  } finally {
    isGenerating.value = false;
  }
}

function validateSchedule(): string | null {
  if (scheduleMode.value !== 'schedule') {
    return null;
  }
  if (!scheduleDateTime.value) {
    return 'Choose a time to schedule the post.';
  }
  const scheduleDate = new Date(scheduleDateTime.value);
  if (Number.isNaN(scheduleDate.getTime())) {
    return 'Schedule time is invalid.';
  }
  const now = Date.now();
  const timestamp = scheduleDate.getTime();
  if (timestamp < now) {
    return 'Schedule time must be in the future.';
  }
  if (timestamp - now > MAX_SCHEDULE_MS) {
    return `Schedule time must be within ${MAX_SCHEDULE_DAYS} days.`;
  }
  return null;
}

async function sendPost() {
  postError.value = null;
  postSuccess.value = null;

  if (!generatedData.value) {
    postError.value = 'Generate copy before posting to Facebook.';
    return;
  }

  const trimmedMessage = postMessage.value.trim();
  if (!trimmedMessage) {
    postError.value = 'Facebook copy cannot be empty.';
    return;
  }

  const scheduleValidation = validateSchedule();
  if (scheduleValidation) {
    postError.value = scheduleValidation;
    return;
  }

  const creds = readStoredAdminCredentials();
  if (!creds) {
    postError.value = 'No credentials loaded. Log in on any admin page first.';
    return;
  }

  const payload: Record<string, unknown> = {
    id: imageId.value.trim(),
    message: trimmedMessage,
  };

  if (scheduleMode.value === 'schedule' && scheduleDateTime.value) {
    const scheduleDate = new Date(scheduleDateTime.value);
    payload.scheduleAt = scheduleDate.toISOString();
  }

  isPosting.value = true;
  try {
    const response = await fetch(apiUrl('/admin/create-facebook-post'), {
      method: 'POST',
      headers: {
        Authorization: toBasicAuthHeader(creds),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(text || 'Failed to create Facebook post');
    }

    const data = (await response.json()) as Record<string, unknown>;
    postSuccess.value = data;
  } catch (error) {
    postError.value =
      error instanceof Error ? error.message : 'Failed to create Facebook post';
  } finally {
    isPosting.value = false;
  }
}

function formatDateTimeLocal(date: Date) {
  const pad = (value: number) => value.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
</script>

<template>
  <div class="space-y-10">
    <UCard class="max-w-3xl">
      <template #header>
        <div>
          <h1 class="text-xl font-semibold text-gray-900">
            Step 1. Generate Facebook copy
          </h1>
          <p class="text-sm text-gray-500">
            Provide the generated image ID to draft the Facebook post copy and
            preview.
          </p>
        </div>
      </template>

      <div class="space-y-6">
        <UFormGroup label="Generated image ID">
          <UInput
            v-model="imageId"
            placeholder="e.g. 123e4567-e89b-12d3-a456-426614174000"
          />
        </UFormGroup>

        <div class="flex flex-wrap items-center gap-3">
          <UButton
            color="primary"
            :loading="isGenerating"
            @click="generateCopy"
          >
            Generate Facebook copy
          </UButton>
          <UButton
            v-if="generatedData"
            color="neutral"
            variant="soft"
            @click="resetWorkflow"
          >
            Reset workflow
          </UButton>
        </div>

        <UAlert
          v-if="generateError"
          color="error"
          variant="soft"
          icon="i-heroicons-exclamation-triangle"
        >
          {{ generateError }}
        </UAlert>

        <UAlert
          v-else-if="generatedData"
          color="success"
          variant="soft"
          icon="i-heroicons-check-circle"
        >
          Facebook copy drafted. Review and tweak before publishing.
        </UAlert>
      </div>
    </UCard>

    <UCard v-if="generatedData" class="max-w-6xl">
      <template #header>
        <div>
          <h2 class="text-xl font-semibold text-gray-900">
            Step 2. Preview &amp; publish
          </h2>
          <p class="text-sm text-gray-500">
            Adjust the copy, review the preview, then publish immediately or
            schedule for later.
          </p>
        </div>
      </template>

      <div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div class="space-y-6">
          <UFormGroup
            label="Facebook copy"
            description="Tweak the generated copy before publishing."
          >
            <UTextarea v-model="postMessage" :rows="10" />
          </UFormGroup>

          <UFormGroup label="Publish timing">
            <div class="space-y-3">
              <USelect
                v-model="scheduleMode"
                :options="scheduleOptions"
                option-attribute="label"
                value-attribute="value"
              />

              <div v-if="scheduleMode === 'schedule'" class="space-y-2">
                <UInput
                  v-model="scheduleDateTime"
                  type="datetime-local"
                  :min="scheduleBounds.min"
                  :max="scheduleBounds.max"
                />
                <p class="text-xs text-gray-500">
                  Posts can be scheduled up to {{ MAX_SCHEDULE_DAYS }} days in
                  advance.
                </p>
              </div>
            </div>
          </UFormGroup>

          <div class="flex flex-wrap items-center gap-3">
            <UButton
              color="primary"
              :disabled="!isPostReady"
              :loading="isPosting"
              @click="sendPost"
            >
              Post to Facebook
            </UButton>
            <span class="text-sm text-gray-500">{{ scheduleLabel }}</span>
          </div>

          <UAlert
            v-if="postError"
            color="error"
            variant="soft"
            icon="i-heroicons-exclamation-triangle"
          >
            {{ postError }}
          </UAlert>

          <UAlert
            v-else-if="postSuccess"
            color="success"
            variant="soft"
            icon="i-heroicons-check-circle"
          >
            <template #description>
              <div class="space-y-3">
                <p>
                  {{
                    scheduleMode === 'schedule' && scheduleDateTime
                      ? `Post scheduled for ${scheduleLabel.replace('Scheduled for ', '')}.`
                      : 'Post published immediately.'
                  }}
                </p>
                <div>
                  <p class="text-xs uppercase tracking-wide text-gray-500">
                    Facebook API response
                  </p>
                  <pre
                    class="mt-1 rounded-md bg-gray-900/80 p-3 text-xs text-gray-100 overflow-x-auto"
                    >{{ postSuccessDetails }}
                  </pre>
                </div>
              </div>
            </template>
          </UAlert>
        </div>

        <div class="space-y-4">
          <h3 class="text-sm font-semibold text-gray-600">Facebook preview</h3>
          <div
            class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
          >
            <div class="flex items-center gap-3 px-4 py-3">
              <div
                class="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white"
              >
                GC
              </div>
              <div class="space-y-0.5">
                <p class="text-sm font-semibold text-gray-900">Cardaroo</p>
                <p class="text-xs text-gray-500">{{ scheduleLabel }}</p>
              </div>
            </div>
            <div class="px-4 pb-4 text-sm text-gray-900 whitespace-pre-line">
              {{ postMessage }}
            </div>
            <div v-if="previewImageSrc" class="border-t border-gray-200">
              <img
                :src="previewImageSrc"
                alt="Facebook post preview image"
                class="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </UCard>
  </div>
</template>
