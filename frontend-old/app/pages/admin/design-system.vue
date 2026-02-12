<script setup lang="ts">
import {
  colorPalettes,
  fontSamples,
  gradientTokens,
} from '~/utils/design-system';

definePageMeta({
  layout: 'admin',
  ssr: false,
});

useHead({
  title: 'Admin · Design system',
});
</script>

<template>
  <div class="space-y-12">
    <section class="space-y-3">
      <h1 class="text-3xl font-bold text-gray-900">Design system</h1>
      <p class="text-gray-600 max-w-3xl">
        A living inventory of the colour palette, typography, and gradients that
        power Cardaroo. Use these tokens to keep new admin tools and marketing
        surfaces aligned with the rest of the product.
      </p>
    </section>

    <section class="space-y-6">
      <div class="space-y-1">
        <h2 class="text-2xl font-semibold text-gray-900">Colours</h2>
        <p class="text-sm text-gray-600 max-w-3xl">
          Brand, accent, and neutral palettes used for backgrounds, text,
          borders, and states. Each swatch lists the canonical hex value and the
          Tailwind token we rely on in the codebase.
        </p>
      </div>

      <div class="space-y-10">
        <div
          v-for="palette in colorPalettes"
          :key="palette.label"
          class="space-y-4"
        >
          <div class="space-y-1">
            <h3 class="text-xl font-semibold text-gray-900">
              {{ palette.label }}
            </h3>
            <p class="text-sm text-gray-600 max-w-3xl">
              {{ palette.description }}
            </p>
          </div>

          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div
              v-for="swatch in palette.swatches"
              :key="swatch.name"
              class="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden"
            >
              <div class="h-24 w-full" :class="swatch.className" />
              <div class="px-4 py-3 space-y-1">
                <p class="text-sm font-semibold text-gray-900">
                  {{ swatch.name }}
                </p>
                <p
                  class="text-xs font-medium text-gray-500 uppercase tracking-wide"
                >
                  {{ swatch.hex }}
                </p>
                <p class="text-xs text-gray-500">
                  Tailwind:
                  <span class="font-mono">{{ swatch.tailwindToken }}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="space-y-6">
      <div class="space-y-1">
        <h2 class="text-2xl font-semibold text-gray-900">Fonts</h2>
        <p class="text-sm text-gray-600 max-w-3xl">
          Core type styles for brand expression and interface clarity. Samples
          below show real text styling pulled directly from our Tailwind
          classes.
        </p>
      </div>

      <div class="grid gap-6 md:grid-cols-2">
        <div
          v-for="font in fontSamples"
          :key="font.name"
          class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-3"
        >
          <div class="space-y-1">
            <p
              class="text-sm font-semibold text-purple-700 uppercase tracking-wide"
            >
              {{ font.role }}
            </p>
            <h3 class="text-xl font-semibold text-gray-900">
              {{ font.name }}
            </h3>
            <p class="text-sm text-gray-600">
              {{ font.description }}
            </p>
          </div>
          <div
            class="rounded-xl bg-gray-50 px-4 py-5"
            :class="font.className"
            :style="font.style"
          >
            {{ font.sample }}
          </div>
        </div>
      </div>
    </section>

    <section class="space-y-6 pb-4">
      <div class="space-y-1">
        <h2 class="text-2xl font-semibold text-gray-900">Gradients</h2>
        <p class="text-sm text-gray-600 max-w-3xl">
          Gradient recipes that define our hero sections, badges, and supporting
          states. Combine the Tailwind classes listed for consistent rendering.
        </p>
      </div>

      <div class="grid gap-6 md:grid-cols-2">
        <div
          v-for="gradient in gradientTokens"
          :key="gradient.name"
          class="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden"
        >
          <div class="h-28" :class="gradient.classes" />
          <div class="px-4 py-4 space-y-1">
            <h3 class="text-lg font-semibold text-gray-900">
              {{ gradient.name }}
            </h3>
            <p class="text-sm text-gray-600">
              {{ gradient.description }}
            </p>
            <div class="flex items-center gap-2 text-xs text-gray-500">
              <span class="font-mono">{{ gradient.stops[0] }}</span>
              <Icon
                name="i-heroicons-arrow-long-right"
                class="h-4 w-4 text-gray-400"
              />
              <span class="font-mono">{{ gradient.stops[1] }}</span>
            </div>
            <p class="text-xs text-gray-500">
              Tailwind: <span class="font-mono">{{ gradient.classes }}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
