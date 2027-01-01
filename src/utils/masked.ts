import { ElLoading } from 'element-plus'

/**
 * 请求期间盖住页面：点击后马上有反应，也不会在结果回来之前又点一次（例如把同一条记录删两遍）。
 * 用在没有自己的加载状态的操作上，主要是“先取数据再打开窗口”和删除。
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
