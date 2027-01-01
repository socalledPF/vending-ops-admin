import { ElLoading } from 'element-plus'

/**
 * 请求期间盖住页面：点击后马上有反应，也不会在结果回来之前又点一次（例如把同一条记录删两遍）。
 * 只用在页面自己加的操作上；`HsCrudPage` 内置的操作有自己的加载状态。
 */
export function masked<A extends unknown[], R>(run: (...args: A) => Promise<R>) {
  return async (...args: A): Promise<R> => {
    const mask = ElLoading.service({ background: 'rgba(255, 255, 255, 0.5)' })
    try {
      return await run(...args)
    } finally {
      mask.close()
    }
  }
}
