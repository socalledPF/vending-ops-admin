// 由 @hotshoe/codegen 从 OpenAPI 的 Inspector 生成，再按业务修改。
import { defineSchema } from '@hotshoe/core'
import { toUploadItems, uploadedPath, uploadsFinished } from '@/utils/upload'
import { areaOptions } from '../areas'

export interface Inspector {
  inspectorId?: number
  inspectorCode: string
  inspectorName: string
  phone: string
  areaName: string
  photoImage?: string
  hireDate?: string
  status?: string
  createTime?: string
  remark?: string
}

export const inspectorSchema = defineSchema<Inspector>([
  {
    prop: 'photoImage',
    label: '照片',
    valueType: 'upload',
    fieldProps: { accept: '.jpg,.jpeg,.png', maxSize: 5, maxCount: 1, listType: 'picture' },
    rules: [uploadsFinished()],
    parse: ({ photoImage }) => toUploadItems(photoImage),
    transform: (value) => ({ photoImage: uploadedPath(value) }),
    table: { width: 70 },
    form: { span: 2, order: 1, tooltip: 'JPG 或 PNG，不超过 5 MB' },
    // 只读的上传字段只显示文件名，看照片在列表里点开。
    detail: false
  },
  {
    prop: 'inspectorCode',
    label: '工号',
    rules: [{ required: true }, { max: 32 }],
    query: true,
    table: { width: 100 }
  },
  {
    prop: 'inspectorName',
    label: '姓名',
    rules: [{ required: true }, { max: 32 }],
    query: true,
    table: { minWidth: 100 }
  },
  {
    prop: 'phone',
    label: '手机号码',
    rules: [{ required: true }, { format: 'mobile' }],
    query: true,
    table: { width: 130 }
  },
  {
    prop: 'areaName',
    label: '负责片区',
    valueType: 'select',
    options: areaOptions,
    rules: [{ required: true }],
    query: true,
    table: { width: 100 }
  },
  {
    prop: 'hireDate',
    label: '入职日期',
    valueType: 'date',
    // 后端更新时忽略空值，清空不会生效，所以必填。
    rules: [{ required: true }],
    table: { width: 120 }
  },
  {
    prop: 'status',
    label: '状态',
    valueType: 'select',
    dict: 'sys_normal_disable',
    defaultValue: '0',
    query: true,
    form: { valueType: 'radio' },
    table: { width: 80 }
  },
  { prop: 'createTime', label: '创建时间', form: false, table: { width: 170 } },
  {
    prop: 'remark',
    label: '备注',
    valueType: 'textarea',
    rules: [{ max: 500 }],
    table: false,
    form: { span: 2, order: 2 }
  }
])
