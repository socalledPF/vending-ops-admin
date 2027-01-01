import { defineSchema } from '@hotshoe/core'
import type { NumberRangeValue } from '@/components/NumberRange.vue'

export const PENDING = '0'
export const APPROVED = '1'
export const REJECTED = '2'
export const REVIEW_STATUS = 'vd_review_status'

export interface Photo {
  photoId: number
  cabinetCode: string
  shelfImage: string
  shotTime: string
  productCount: number
  fillRate: number
  confidence: number
  reviewStatus: string
  rejectReason?: string | null
  reviewer?: string | null
  reviewTime?: string | null
  /** 以下只用于查询。 */
  shotTimeRange?: string[]
  fillRateRange?: NumberRangeValue
  confidenceRange?: NumberRangeValue
}

const percent = (value: unknown) => `${value}%`

/** 后端要上下限都有才筛选，只填一边时补上另一边。 */
const percentRange = (name: string) => (value: unknown) => {
  if (!value) return {}
  const [min = 0, max = 100] = value as NumberRangeValue
  return { params: { [`begin${name}`]: min, [`end${name}`]: max } }
}

/** 查询表单和详情共用；照片墙和审核操作在页面里。 */
export const photoSchema = defineSchema<Photo>([
  { prop: 'cabinetCode', label: '柜机编号', query: true },
  {
    prop: 'reviewStatus',
    label: '审核状态',
    valueType: 'select',
    dict: REVIEW_STATUS,
    query: { defaultValue: PENDING }
  },
  { prop: 'shotTime', label: '拍摄时间' },
  {
    prop: 'shotTimeRange',
    label: '拍摄日期',
    valueType: 'dateRange',
    query: true,
    detail: false,
    // 后端按时间比较，结束日期要包含当天。
    transform: (value) => {
      if (!value) return {}
      const [begin, end] = value as string[]
      return { params: { beginShotTime: begin, endShotTime: `${end} 23:59:59` } }
    }
  },
  { prop: 'productCount', label: '识别商品数' },
  { prop: 'fillRate', label: '满陈率', detail: { format: percent } },
  {
    prop: 'fillRateRange',
    label: '满陈率（%）',
    query: true,
    detail: false,
    transform: percentRange('FillRate')
  },
  { prop: 'confidence', label: '识别置信度', detail: { format: percent } },
  {
    prop: 'confidenceRange',
    label: '置信度（%）',
    query: true,
    detail: false,
    transform: percentRange('Confidence')
  },
  { prop: 'rejectReason', label: '驳回原因' },
  { prop: 'reviewer', label: '审核人' },
  { prop: 'reviewTime', label: '审核时间' }
])
