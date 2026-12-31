<script setup lang="ts">
defineProps<{ url?: string }>()
</script>

<template>
  <iframe class="frame" :src="url" :title="String($route.meta.title ?? '')" />
</template>

<style scoped>
.frame {
  width: 100%;
  height: calc(100vh - 110px);
  background: #ffffff;
  border: 0;
}
</style>
