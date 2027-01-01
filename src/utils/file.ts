import { ruoyiFiles } from '@hotshoe/adapter-ruoyi'

export const API_BASE = import.meta.env.VITE_API_BASE ?? '/dev-api'

/** 后端保存的是 `/profile/...` 这样的路径，要加上接口前缀才能访问。 */
export const files = ruoyiFiles(API_BASE)
