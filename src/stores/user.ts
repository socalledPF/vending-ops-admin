import { defineStore } from 'pinia'
import { request } from '@/hotshoe'
import type { MenuNode } from '@/router/menu'
import { getToken, removeToken, setToken } from '@/utils/auth'

export interface UserInfo {
  userId: number
  userName: string
  nickName: string
}

export interface LoginForm {
  username: string
  password: string
  /** The captcha's answer; empty when the backend has captchas turned off. */
  code: string
}

interface Captcha {
  captchaEnabled: boolean
  uuid?: string
  /** Base64, without the data URL prefix. */
  img?: string
}

interface Info {
  user: UserInfo
  roles: string[]
  permissions: string[]
}

export const useUserStore = defineStore('user', {
  state: () => ({
    token: getToken(),
    user: undefined as UserInfo | undefined,
    roles: [] as string[],
    permissions: [] as string[],
    /** The user and their menus have loaded. */
    ready: false
  }),
  actions: {
    captcha: () => request.get<Captcha>('/captchaImage'),
    async login(form: LoginForm, uuid?: string) {
      const { token } = await request.post<{ token: string }>('/login', { ...form, uuid })
      setToken(token)
      this.token = token
    },
    /** Loads the signed-in user and returns the menus the backend grants them. */
    async load() {
      const [info, menus] = await Promise.all([
        request.get<Info>('/getInfo'),
        request.get<MenuNode[]>('/getRouters')
      ])
      this.user = info.user
      this.roles = info.roles
      this.permissions = info.permissions
      this.ready = true
      return menus
    },
    async logout() {
      await request.post('/logout').catch(() => undefined)
      this.reset()
    },
    reset() {
      removeToken()
      this.$reset()
    }
  }
})
