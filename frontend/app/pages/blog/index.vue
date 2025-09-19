<script setup lang="ts">
interface BlogPost {
  image?: string;
  imageAlt?: string;
  tags?: string[];
  date?: string;
  description?: string;
}

const { data: posts } = await useAsyncData('blog-posts', () =>
  queryCollection('content').all()
);

const blogPosts = computed<BlogPost[]>(() => posts.value ?? []);

const { formatBlogDate } = useBlogDate();

definePageMeta({
  title: 'Blog',
});

const pageDescription =
  'Explore ideas, inspiration, and updates from the Cardaroo team to help you celebrate every milestone.';

useSeoMeta({
  title: 'Cardaroo Blog · Greeting Card Inspiration & Product Updates',
  description: pageDescription,
  ogTitle: 'Cardaroo Blog · Greeting Card Inspiration & Product Updates',
  ogDescription: pageDescription,
});
</script>

<template>
  <div class="min-h-screen bg-slate-50 flex flex-col">
    <AppHeader />

    <main class="flex-1 py-12">
      <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <!-- Page Heading -->
        <section class="text-center space-y-4">
          <h1 class="text-4xl font-bold text-gray-900">Cardaroo Blog</h1>
          <p class="text-lg text-gray-600 max-w-2xl mx-auto">
            {{ pageDescription }}
          </p>
        </section>

        <!-- Posts Grid -->
        <section>
          <div v-if="blogPosts.length" class="grid gap-8 md:grid-cols-2">
            <UCard
              v-for="post in blogPosts"
              :key="post._path"
              class="h-full flex flex-col overflow-hidden"
              :ui="{ base: 'flex flex-col h-full overflow-hidden' }"
            >
              <p>{{ post }}</p>
              <template #header>
                <NuxtLink
                  v-if="post.image"
                  :to="post._path"
                  class="block relative h-48 overflow-hidden rounded-lg"
                >
                  <img
                    :src="post.image"
                    :alt="post.imageAlt ?? 'Cardaroo blog cover image'"
                    class="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                    loading="lazy"
                    decoding="async"
                  />
                </NuxtLink>
              </template>

              <div class="flex flex-col gap-4 flex-1">
                <div v-if="post.tags?.length" class="flex flex-wrap gap-2">
                  <UBadge
                    v-for="tag in post.tags"
                    :key="tag"
                    color="primary"
                    variant="subtle"
                    class="uppercase tracking-wide text-xs"
                  >
                    {{ tag }}
                  </UBadge>
                </div>

                <NuxtLink :to="post._path" class="space-y-2">
                  <h2
                    class="text-2xl font-semibold text-gray-900 hover:text-blue-600"
                  >
                    {{ post.title }}
                  </h2>
                  <p class="text-sm text-gray-600">
                    {{ post.description }}
                  </p>
                </NuxtLink>

                <p
                  v-if="formatBlogDate(post.date)"
                  class="mt-auto text-sm text-gray-500"
                >
                  {{ formatBlogDate(post.date) }}
                </p>
              </div>
            </UCard>
          </div>

          <div v-else class="text-center text-gray-600">
            More stories are on the way. Check back soon!
          </div>
        </section>
      </div>
    </main>

    <AppFooter />
  </div>
</template>
