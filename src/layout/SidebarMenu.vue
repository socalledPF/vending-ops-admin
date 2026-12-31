<script setup lang="ts">
import type { MenuItem } from '@/router/menu'

// Renders itself for nested groups. Plain links and disclosures: Element Plus's grouped ElMenu
// breaks the menubar's ARIA structure.
defineProps<{ items: MenuItem[] }>()
</script>

<template>
  <ul class="menu">
    <li v-for="item in items" :key="item.path">
      <details v-if="item.children.length" open>
        <summary>{{ item.title }}</summary>
        <SidebarMenu :items="item.children" />
      </details>
      <a v-else-if="item.external" :href="item.path" target="_blank" rel="noopener noreferrer">
        {{ item.title }} ↗
      </a>
      <RouterLink v-else :to="{ path: item.path, query: item.query }">{{ item.title }}</RouterLink>
    </li>
  </ul>
</template>

<style scoped>
.menu {
  margin: 0;
  padding: 0;
  list-style: none;
}

.menu .menu {
  padding-left: 12px;
}

.menu summary,
.menu a {
  display: block;
  padding: 9px 10px;
  color: #374151;
  font-size: 14px;
  text-decoration: none;
  border-radius: 6px;
  cursor: pointer;
}

.menu summary {
  color: #4b5563;
  font-weight: 500;
}

.menu summary:hover,
.menu a:hover {
  background: #f3f4f6;
}

.menu a[aria-current='page'] {
  color: #1f2937;
  font-weight: 600;
  background: var(--el-color-primary-light-9);
}
</style>
