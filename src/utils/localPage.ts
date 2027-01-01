import type { Recordable } from '@hotshoe/shared'

interface PageParams {
  pageNum?: number
  pageSize?: number
  orderByColumn?: string
  isAsc?: string
}

/** 后端一次返回全部数据的列表，在浏览器里排序和分页，结果交给 `useTable`。 */
export function localPage<T extends object>(rows: T[], params: Recordable) {
  const { pageNum = 1, pageSize = rows.length, orderByColumn, isAsc } = params as PageParams
  const sorted = [...rows]
  if (orderByColumn) {
    const sign = isAsc === 'desc' ? -1 : 1
    const of = (row: T) => ((row as Recordable)[orderByColumn] ?? '') as string | number
    sorted.sort((a, b) => sign * (of(a) > of(b) ? 1 : of(a) < of(b) ? -1 : 0))
  }
  return { rows: sorted.slice((pageNum - 1) * pageSize, pageNum * pageSize), total: rows.length }
}
