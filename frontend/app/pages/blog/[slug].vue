<script setup lang="ts">
interface BlogPost {
  image?: string;
  imageAlt?: string;
  tags?: string[];
  date?: string;
  description?: string;
}

const route = useRoute();

const slugParam = computed(() => {
  const value = route.params.slug;
  return Array.isArray(value) ? value.join('/') : value;
});

if (!slugParam.value) {
  throw createError({ statusCode: 404, statusMessage: 'Blog post not found' });
}

const { data: post } = await useAsyncData(route.path, () =>
  queryCollection('content').path(route.path).first()
);

if (!post.value) {
  throw createError({ statusCode: 404, statusMessage: 'Blog post not found' });
}

const { formatBlogDate } = useBlogDate();

const formattedDate = computed(() => formatBlogDate(post.value?.date));
const safeDescription = computed(
  () =>
    post.value?.description ??
    'Discover the latest tips and inspiration from the Cardaroo team.'
);
const heroImage = computed(() => post.value?.image ?? '/cardaroo.webp');
const heroAlt = computed(
  () => post.value?.imageAlt ?? 'Greeting card illustration with confetti'
);
const tagList = computed(() => post.value?.tags ?? []);

useSeoMeta({
  title: computed(() =>
    post.value?.title ? `${post.value.title} · Cardaroo Blog` : 'Cardaroo Blog'
  ),
  description: safeDescription,
  ogTitle: computed(() => post.value?.title ?? 'Cardaroo Blog'),
  ogDescription: safeDescription,
  ogImage: heroImage,
  twitterCard: 'summary_large_image',
  twitterTitle: computed(() => post.value?.title ?? 'Cardaroo Blog'),
  twitterDescription: safeDescription,
  twitterImage: heroImage,
});

// definePageMeta({
//   title: post.value?.title,
// });
</script>

<template>
  <div class="min-h-screen bg-slate-50 flex flex-col">
    <AppHeader />

    <main class="flex-1 py-12">
      <article class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <!-- Hero Section -->
        <section class="space-y-4 text-center">
          <div
            v-if="tagList.length"
            class="flex flex-wrap justify-center gap-2"
          >
            <UBadge
              v-for="tag in tagList"
              :key="tag"
              color="primary"
              variant="subtle"
              class="uppercase tracking-wide text-xs"
            >
              {{ tag }}
            </UBadge>
          </div>

          <h1 class="text-4xl font-bold text-gray-900">{{ post.title }}</h1>
          <p class="text-lg text-gray-600">
            {{ safeDescription }}
          </p>
          <p v-if="formattedDate" class="text-sm text-gray-500">
            Published {{ formattedDate }}
          </p>
        </section>

        <!-- Cover Image -->
        <section class="overflow-hidden rounded-3xl shadow-lg">
          <img
            :src="heroImage"
            :alt="heroAlt"
            class="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
        </section>

        <!-- Article Body -->
        <section class="bg-white rounded-3xl shadow-sm p-8">
          <ContentRenderer
            :value="post"
            class="space-y-6 text-left text-gray-700 leading-relaxed"
          />
        </section>

        <!-- Back Link -->
        <section class="text-center">
          <UButton to="/blog" variant="ghost" icon="i-heroicons-arrow-left">
            Back to blog
          </UButton>
        </section>
      </article>
    </main>

    <AppFooter />
  </div>
</template>
