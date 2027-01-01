import type { Recordable } from '@hotshoe/shared'
import { request } from '@/hotshoe'
import type { Recognition } from './schema'

/** 每种柜机类型固定一套，不分页，也不能新增和删除。 */
export const listRecognitions = () =>
  request.get<{ rows: Recognition[] }>('/vending/recognition/list').then(({ rows }) => rows)

export const loadRecognition = (recognitionId: number) =>
  request.get<Recognition>(`/vending/recognition/${recognitionId}`)

export const updateRecognition = (payload: Recordable) =>
  request.put('/vending/recognition', payload)
