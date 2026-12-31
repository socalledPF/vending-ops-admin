<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { HsButton } from '@hotshoe/vue'
import { redirectTarget } from '@/router'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const user = useUserStore()

async function signOut() {
  await user.logout()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <main class="unavailable">
    <h1>服务暂时不可用</h1>
    <p class="page-hint">无法读取账号与菜单，登录状态仍然保留。</p>
    <HsButton type="primary" @click="router.replace(redirectTarget(route.query.redirect))">
      重试
    </HsButton>
    <HsButton @click="signOut">退出登录</HsButton>
  </main>
</template>

<style scoped>
.unavailable {
  padding: 80px 16px;
  text-align: center;
}
</style>
