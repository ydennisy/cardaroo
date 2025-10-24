<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  ssr: false,
});

const id = ref('a95e25f0-76fd-4b27-9156-739b03fbc385');
const createPostResponse = ref('');

async function createPost() {
  if (!id.value) {
    createPostResponse.value = 'No ID provided';
    return;
  }
  const creds = readStoredAdminCredentials();
  if (!creds) {
    createPostResponse.value = 'No credentials loaded';
    return;
  }
  const response = await fetch(apiUrl('/admin/create-facebook-post'), {
    method: 'POST',
    headers: {
      Authorization: toBasicAuthHeader(creds),
    },
    body: JSON.stringify({ id: id.value }),
  });
  createPostResponse.value = await response.json();
}
</script>

<template>
  <UInput v-model="id"></UInput>
  <UButton @click="createPost">Create Post</UButton>
  <p>Response is: {{ createPostResponse }}</p>
</template>
