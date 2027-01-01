import { defineSchema } from '@hotshoe/core'
import type { FieldSchema } from '@hotshoe/shared'

export interface Recognition {
  recognitionId: number
  cabinetType: string
  minConfidence: number
  overlapThreshold: number
  minBoxSize: number
  maxBoxCount: number
  brightnessMin: number
  brightnessMax: number
  blurThreshold: number
  tiltMax: number
  fillWarnRate: number
  fillAlertRate: number
  misplaceTolerance: number
  reviewBelow: number
  captureInterval: number
  retryTimes: number
  timeoutSeconds: number
  remark?: string | null
  updateBy?: string | null
  updateTime?: string | null
}

type Field = FieldSchema<Recognition>

interface Limits {
  min: number
  max: number
  /** 小数位数，与数据库一致。 */
  precision?: number
  step?: number
  tooltip?: string
  validator?: NonNullable<Field['rules']>[number]['validator']
}

/** 后端不检查取值范围，超出的数会存坏或者报错，所以每个参数都限定上下限。 */
const number = (
  prop: Field['prop'],
  label: string,
  { min, max, precision = 0, step = 1, tooltip, validator }: Limits
): Field => ({
  prop,
  label,
  valueType: 'number',
  rules: validator ? [{ required: true }, { validator }] : [{ required: true }],
  fieldProps: { min, max, precision, step },
  form: { tooltip }
})

export const groups: { title: string; fields: Field[] }[] = [
  {
    title: '商品识别',
    fields: [
      number('minConfidence', '最低置信度', {
        min: 0,
        max: 1,
        precision: 2,
        step: 0.05,
        tooltip: '低于它的识别结果直接丢弃'
      }),
      number('overlapThreshold', '重叠合并阈值', {
        min: 0,
        max: 1,
        precision: 2,
        step: 0.05,
        tooltip: '两个识别框重叠超过它，就算同一件商品'
      }),
      number('minBoxSize', '最小识别框（像素）', { min: 1, max: 1000 }),
      number('maxBoxCount', '单张最多识别数', { min: 1, max: 1000, step: 10 })
    ]
  },
  {
    title: '照片质量',
    fields: [
      number('brightnessMin', '亮度下限', { min: 0, max: 255, step: 5 }),
      number('brightnessMax', '亮度上限', {
        min: 0,
        max: 255,
        step: 5,
        validator: (value, { brightnessMin }) => Number(value) > brightnessMin || '必须大于亮度下限'
      }),
      number('blurThreshold', '清晰度阈值', {
        min: 0,
        max: 9999,
        precision: 2,
        step: 10,
        tooltip: '数值越大，要求照片越清晰'
      }),
      number('tiltMax', '最大倾斜角度', { min: 0, max: 90, precision: 1 })
    ]
  },
  {
    title: '陈列判断',
    fields: [
      number('fillWarnRate', '缺货预警满陈率（%）', { min: 0, max: 100, precision: 2, step: 5 }),
      number('fillAlertRate', '缺货告警满陈率（%）', {
        min: 0,
        max: 100,
        precision: 2,
        step: 5,
        tooltip: '告警比预警严重，所以要比预警低',
        validator: (value, { fillWarnRate }) => Number(value) < fillWarnRate || '必须低于预警满陈率'
      }),
      number('misplaceTolerance', '允许错放数', { min: 0, max: 100 }),
      number('reviewBelow', '转人工审核置信度（%）', {
        min: 0,
        max: 100,
        precision: 2,
        step: 5,
        tooltip: '整张照片的置信度低于它时，进入陈列照片审核'
      })
    ]
  },
  {
    title: '拍照与重试',
    fields: [
      number('captureInterval', '拍照间隔（分钟）', { min: 1, max: 1440, step: 5 }),
      number('retryTimes', '失败重试次数', { min: 0, max: 10 }),
      number('timeoutSeconds', '识别超时（秒）', { min: 1, max: 600, step: 5 }),
      { prop: 'remark', label: '备注', valueType: 'textarea', rules: [{ max: 500 }] }
    ]
  }
]

export const recognitionSchema = defineSchema<Recognition>(groups.flatMap(({ fields }) => fields))

/** 左边的参数改动后，右边那个的校验结果可能变化。 */
export const comparedWith = {
  brightnessMin: 'brightnessMax',
  fillWarnRate: 'fillAlertRate'
} as const
