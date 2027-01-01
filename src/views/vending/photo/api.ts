import { ruoyiExport } from '@hotshoe/adapter-ruoyi'
import type { Recordable } from '@hotshoe/shared'
import type { TableRequestContext } from '@hotshoe/vue'
import { request } from '@/hotshoe'

export const listPhotos = (params: Recordable, { signal }: TableRequestContext) =>
  request.get('/vending/photo/list', { params, signal })

export const exportPhotos = ruoyiExport(request, '/vending/photo/export', {
  fileName: '陈列照片.xlsx'
})

export interface Verdict {
  reviewStatus: string
  /** 驳回时必填。 */
  rejectReason?: string
}

/** 要么全部成功，要么全部不变：有一张已经审核过，后端就拒绝整批。 */
export const reviewPhotos = (photoIds: number[], verdict: Verdict) =>
  request.put('/vending/photo/review', { photoIds, ...verdict })
