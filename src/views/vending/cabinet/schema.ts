// 由 @hotshoe/codegen 从 OpenAPI 的 Cabinet 生成，再按业务修改。
import { defineSchema } from '@hotshoe/core'
import { ruoyiDateRange } from '@hotshoe/adapter-ruoyi'
import { areaOptions } from '../areas'

export interface Cabinet {
  cabinetId?: number
  cabinetCode: string
  cabinetName: string
  cabinetType: string
  areaName: string
  address?: string
  slotCount: number
  contactName?: string
  contactPhone?: string
  validFrom?: string
  validUntil?: string
  /** 只用于查询，见 schema 里的说明。 */
  validUntilRange?: string[]
  status?: string
  createTime?: string
  remark?: string
}

export const cabinetSchema = defineSchema<Cabinet>([
  {
    prop: 'cabinetCode',
    label: '柜机编号',
    rules: [{ required: true }, { max: 32 }],
    // 陈列照片里另存了一份编号，改掉就对不上了。
    disabled: (model) => Boolean(model.cabinetId),
    query: true,
    table: { width: 110 }
  },
  {
    prop: 'cabinetName',
    label: '柜机名称',
    rules: [{ required: true }, { max: 64 }],
    query: true,
    table: { minWidth: 150 }
  },
  {
    prop: 'cabinetType',
    label: '柜机类型',
    valueType: 'select',
    dict: 'vd_cabinet_type',
    defaultValue: '1',
    rules: [{ required: true }],
    query: true,
    table: { width: 100 }
  },
  {
    prop: 'areaName',
    label: '所属片区',
    valueType: 'select',
    options: areaOptions,
    rules: [{ required: true }],
    query: true,
    table: { width: 90 }
  },
  {
    prop: 'address',
    label: '投放地址',
    rules: [{ max: 200 }],
    table: { minWidth: 180 },
    form: { span: 2 }
  },
  {
    prop: 'slotCount',
    label: '货道数',
    valueType: 'number',
    defaultValue: 40,
    rules: [{ required: true }, { min: 1 }],
    fieldProps: { min: 1, precision: 0 },
    table: { width: 80 }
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
  // 后端更新时忽略空值：清空日期会提示成功，实际没有改动，所以两个日期都必填。
  {
    prop: 'validFrom',
    label: '合同开始',
    valueType: 'date',
    rules: [{ required: true }],
    table: false
  },
  {
    prop: 'validUntil',
    label: '合同到期',
    valueType: 'date',
    rules: [
      { required: true },
      {
        validator: (value, { validFrom }) =>
          !validFrom || String(value) >= validFrom || '不能早于合同开始日期'
      }
    ],
    table: { width: 200 }
  },
  // 0.1.x 的 transform 对表单和查询同时生效，直接写在 validUntil 上会改坏提交的日期，
  // 所以单独放一个只用于查询的字段。
  {
    prop: 'validUntilRange',
    label: '合同到期',
    form: false,
    table: false,
    detail: false,
    query: { valueType: 'dateRange' },
    transform: ruoyiDateRange('beginValidUntil', 'endValidUntil')
  },
  { prop: 'contactName', label: '场地联系人', rules: [{ max: 32 }], table: false },
  { prop: 'contactPhone', label: '联系电话', rules: [{ format: 'mobile' }], table: false },
  { prop: 'createTime', label: '创建时间', form: false, table: false },
  {
    prop: 'remark',
    label: '备注',
    valueType: 'textarea',
    rules: [{ max: 500 }],
    table: false,
    form: { span: 2 },
    detail: { span: 2 }
  }
])
