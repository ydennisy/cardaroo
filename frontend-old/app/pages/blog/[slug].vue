<script setup lang="ts">
const route = useRoute();

const slugParam = computed(() => {
  const value = route.params.slug;
  return Array.isArray(value) ? value.join('/') : value;
});

if (!slugParam.value) {
  throw createError({ statusCode: 404, statusMessage: 'Blog post not found' });
}

const { data: post } = await useAsyncData(route.path, () =>
  queryCollection('blog').path(route.path).first()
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

useSchemaOrg([
  defineArticle({
    '@type': 'BlogPosting',
    headline: computed(() => post.value?.title ?? 'Cardaroo Blog'),
    description: safeDescription,
    image: heroImage,
    datePublished: computed(() => post.value?.date ?? new Date().toISOString()),
    dateModified: computed(() => post.value?.date ?? new Date().toISOString()),
    author: {
      '@type': 'Organization',
      name: 'Cardaroo',
      url: 'https://cardaroo.shop',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Cardaroo',
      url: 'https://cardaroo.shop',
      logo: {
        '@type': 'ImageObject',
        url: 'https://cardaroo.shop/cardaroo.webp',
      },
    },
  }),
]);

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
        <section class="space-y-6 text-center">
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

          <h1 class="text-4xl font-bold text-gray-900">{{ post?.title }}</h1>
          <p class="text-lg text-gray-600">
            {{ safeDescription }}
          </p>
          <p v-if="formattedDate" class="text-sm text-gray-500">
            Published {{ formattedDate }}
          </p>
        </section>

        <!-- Article Body -->
        <section class="bg-white rounded-3xl shadow-sm p-8">
          <ContentRenderer
            v-if="post"
            :value="post"
            class="prose prose-lg prose-gray max-w-none"
          />
        </section>

        <!-- CTA Section -->
        <section
          class="bg-gradient-to-br from-blue-50 to-purple-50 rounded-3xl p-8 text-center space-y-4"
        >
          <h3 class="text-2xl font-bold text-gray-900">
            Ready to Create Your Own Custom Card?
          </h3>
          <p class="text-gray-600 max-w-xl mx-auto">
            Turn any moment into something memorable with a personalized
            greeting card designed just for you.
          </p>
          <UButton
            to="/create"
            size="lg"
            class="px-8 py-3"
            icon="i-heroicons-sparkles"
          >
            Start Creating
          </UButton>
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
