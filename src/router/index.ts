import { shallowRef } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { toMenu, toRoutes, type MenuItem } from './menu'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
  }
}

export const APP_TITLE = 'vending-ops-admin'

// `system/user/index` in RuoYi's menu page is src/views/system/user/index.vue.
const pages = import.meta.glob('../views/**/*.vue')

/** The sidebar of the signed-in user. */
export const menu = shallowRef<MenuItem[]>([])

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/login/LoginView.vue'),
      meta: { title: '登录' }
    },
    {
      path: '/unavailable',
      name: 'unavailable',
      component: () => import('@/views/error/UnavailableView.vue'),
      meta: { title: '服务不可用' }
    },
    {
      path: '/',
      name: 'layout',
      component: () => import('@/layout/AdminLayout.vue'),
      // Pages from the backend's menus are added here after signing in.
      children: [
        {
          path: '',
          name: 'home',
          component: () => import('@/views/home/HomeView.vue'),
          meta: { title: '首页' }
        },
        {
          path: ':pathMatch(.*)*',
          name: 'not-found',
          component: () => import('@/views/error/NotFoundView.vue'),
          meta: { title: '页面不存在' }
        }
      ]
    }
  ]
})

let added: Array<() => void> = []

async function open() {
  const nodes = await useUserStore().load()
  const [{ default: missing }, { default: frame }] = await Promise.all([
    import('@/views/error/MissingView.vue'),
    import('@/layout/FrameView.vue')
  ])
  added.forEach((remove) => remove())
  added = toRoutes(nodes, {
    page: (component) => pages[`../views/${component}.vue`],
    missing,
    frame
  }).map((route) => router.addRoute('layout', route))
  menu.value = toMenu(nodes)
}

router.beforeEach(async (to) => {
  const user = useUserStore()
  if (to.name === 'login') return user.token ? { name: 'home' } : true
  if (to.name === 'unavailable') return true
  const login = { name: 'login', query: to.path === '/' ? {} : { redirect: to.fullPath } }
  if (!user.token) return login
  if (user.ready) return true
  try {
    await open()
  } catch {
    // An expired session has cleared the token; anything else keeps it, so that the user can
    // continue once the backend answers again.
    return user.token ? { name: 'unavailable', query: { redirect: to.fullPath } } : login
  }
  // Resolve the address again: its page may have just been added.
  return { path: to.path, query: to.query, hash: to.hash, replace: true }
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · ${APP_TITLE}` : APP_TITLE
})

/** The address to continue at, from `?redirect=`: only pages of this app. */
export function redirectTarget(redirect: unknown) {
  return typeof redirect === 'string' && /^\/(?![/\\])/.test(redirect) ? redirect : '/'
}
