export const API_BASE = import.meta.env.VITE_API_BASE ?? '/dev-api'

/** 后端保存的是 `/profile/...` 这样的路径，要加上接口前缀才能访问；完整的网址原样返回。 */
export const fileUrl = (path: string) => (/^https?:/.test(path) ? path : API_BASE + path)
