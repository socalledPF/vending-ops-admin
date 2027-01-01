import { ElMessage, ElMessageBox } from 'element-plus'
import { createRequest } from '@hotshoe/request'
import {
  ruoyiDictLoader,
  ruoyiPermission,
  ruoyiRequestAdapter,
  ruoyiUploader
} from '@hotshoe/adapter-ruoyi'
import { elementPlusAdapter } from '@hotshoe/element-plus'
import { createHotshoe } from '@hotshoe/vue'
import { useUserStore } from '@/stores/user'
import { getToken } from '@/utils/auth'
import { API_BASE, files } from '@/utils/file'

// Several requests usually fail together when a session expires; ask once, and without holding
// the failed requests until the user answers.
let asking = false
function onUnauthorized() {
  const user = useUserStore()
  // Still opening the app: the router guard goes to the login page by itself.
  if (!user.ready) return user.reset()
  if (asking) return
  asking = true
  ElMessageBox.confirm('登录状态已过期，您可以继续留在该页面，或者重新登录', '系统提示', {
    confirmButtonText: '重新登录',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(() => {
      user.reset()
      location.href = `/login?redirect=${encodeURIComponent(location.pathname + location.search)}`
    })
    .catch(() => undefined)
    .finally(() => (asking = false))
}

export const request = createRequest({
  baseURL: API_BASE,
  timeout: 10_000,
  adapter: ruoyiRequestAdapter({
    getToken,
    onUnauthorized,
    onError: (message) => ElMessage.error(message)
  })
})

export const kit = createHotshoe({
  adapter: elementPlusAdapter(),
  dict: ruoyiDictLoader(request),
  // 网络慢时传一张照片要几十秒，不能用普通接口的超时时间。
  upload: ruoyiUploader(request, { timeout: 120_000, mapResponse: files.mapResponse }),
  permission: ruoyiPermission({
    permissions: () => useUserStore().permissions,
    roles: () => useUserStore().roles
  })
})
