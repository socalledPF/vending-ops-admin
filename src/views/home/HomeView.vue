<script setup lang="ts">
import { useUserStore } from '@/stores/user'

const user = useUserStore()
</script>

<template>
  <section class="page-card">
    <h2>{{ user.user?.nickName }}，您好</h2>
    <p class="page-hint">请从左侧菜单选择要处理的业务。</p>
  </section>
</template>
