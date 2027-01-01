<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  ElAside,
  ElContainer,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElHeader,
  ElMain
} from 'element-plus'
import { APP_TITLE, menu } from '@/router'
import { useUserStore } from '@/stores/user'
import SidebarMenu from './SidebarMenu.vue'

const router = useRouter()
const user = useUserStore()

// 菜单比屏幕长，直接打开靠后的页面时，把当前的菜单滚到看得见的地方。
onMounted(() =>
  document.querySelector('nav a[aria-current="page"]')?.scrollIntoView({ block: 'center' })
)

async function onCommand(command: string) {
  if (command !== 'logout') return
  await user.logout()
  await router.push({ name: 'login' })
}
</script>

<template>
  <ElContainer class="layout">
    <ElAside width="220px" class="layout__aside">
      <RouterLink to="/" class="layout__brand">{{ APP_TITLE }}</RouterLink>
      <nav aria-label="主菜单" class="layout__nav"><SidebarMenu :items="menu" /></nav>
    </ElAside>
    <ElContainer>
      <ElHeader class="layout__header">
        <h1 class="layout__title">{{ $route.meta.title }}</h1>
        <ElDropdown trigger="click" @command="onCommand">
          <button type="button" class="layout__user">{{ user.user?.nickName }}</button>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem command="logout">退出登录</ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
      </ElHeader>
      <ElMain class="layout__main">
        <RouterView :key="$route.path" />
      </ElMain>
    </ElContainer>
  </ElContainer>
</template>

<style scoped>
.layout {
  min-height: 100vh;
}

.layout__aside {
  position: sticky;
  top: 0;
  height: 100vh;
  background: #ffffff;
  border-right: 1px solid #e5e7eb;
}

.layout__brand {
  display: flex;
  align-items: center;
  height: 60px;
  padding: 0 20px;
  color: inherit;
  font-weight: 600;
  text-decoration: none;
  border-bottom: 1px solid #f0f1f4;
}

.layout__nav {
  padding: 8px 12px;
}

.layout__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #ffffff;
  border-bottom: 1px solid #e5e7eb;
}

/* 整个页面一起滚动；ElMain 自带的 overflow 会让页面里的吸底、吸顶失效。 */
.layout__main {
  min-width: 0;
  overflow: visible;
}

.layout__title {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
}

.layout__user {
  padding: 6px 8px;
  color: inherit;
  font: inherit;
  background: none;
  border: 0;
  cursor: pointer;
}
</style>
