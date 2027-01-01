import type { FieldOption, FieldSchema, ValueType } from '@hotshoe/shared'
import { defineSchema } from '@hotshoe/core'

/** 画布上的一个字段。 */
export interface Widget {
  id: number
  valueType: ValueType
  prop: string
  label: string
  placeholder?: string
  required: boolean
  /** 占满一行。 */
  wide: boolean
  /** 选项来自 RuoYi 字典；有字典时不用 `options`。 */
  dict?: string
  options?: { label: string; value: string }[]
}

export interface Design {
  columns: number
  widgets: Widget[]
}

/** 左侧可以添加的字段类型，以及生成的 TypeScript 类型。 */
export const palette: { title: string; items: { valueType: ValueType; label: string }[] }[] = [
  {
    title: '输入',
    items: [
      { valueType: 'text', label: '单行文本' },
      { valueType: 'textarea', label: '多行文本' },
      { valueType: 'password', label: '密码' },
      { valueType: 'number', label: '数字' }
    ]
  },
  {
    title: '选择',
    items: [
      { valueType: 'select', label: '下拉选择' },
      { valueType: 'multiSelect', label: '下拉多选' },
      { valueType: 'radio', label: '单选框组' },
      { valueType: 'checkbox', label: '多选框组' },
      { valueType: 'switch', label: '开关' }
    ]
  },
  {
    title: '日期与文件',
    items: [
      { valueType: 'date', label: '日期' },
      { valueType: 'dateRange', label: '日期范围' },
      { valueType: 'datetime', label: '日期时间' },
      { valueType: 'time', label: '时间' },
      { valueType: 'upload', label: '上传' }
    ]
  }
]

const choices: ValueType[] = ['select', 'multiSelect', 'radio', 'checkbox']
export const hasOptions = ({ valueType }: Pick<Widget, 'valueType'>) => choices.includes(valueType)

const types: Partial<Record<ValueType, string>> = {
  number: 'number | null',
  switch: 'boolean',
  multiSelect: 'string[]',
  checkbox: 'string[]',
  dateRange: '[string, string]',
  upload: 'UploadItem[]'
}
const arrays: ValueType[] = ['multiSelect', 'checkbox', 'upload']

export function createWidget(valueType: ValueType, label: string, others: Widget[]): Widget {
  const id = Math.max(0, ...others.map((widget) => widget.id)) + 1
  const taken = new Set(others.map(({ prop }) => prop))
  let number = id
  while (taken.has(`field${number}`)) number++
  return {
    id,
    valueType,
    prop: `field${number}`,
    label,
    required: false,
    wide: valueType === 'textarea',
    ...(hasOptions({ valueType }) && {
      options: [
        { label: '选项一', value: '1' },
        { label: '选项二', value: '2' }
      ]
    })
  }
}

/** 字段的 schema，只写与默认不同的部分；预览和生成的代码用的是同一份。 */
export function toField(widget: Widget): FieldSchema<Record<string, unknown>> {
  const { valueType, prop, label, placeholder, required, wide, dict, options } = widget
  return {
    prop,
    label,
    ...(valueType !== 'text' && { valueType }),
    ...(placeholder && { placeholder }),
    ...(hasOptions(widget) && (dict ? { dict } : { options: options as FieldOption[] })),
    ...(arrays.includes(valueType) && { defaultValue: [] }),
    ...(valueType === 'switch' && { defaultValue: false }),
    ...(required && { rules: [{ required: true }] }),
    ...(wide && { form: { span: 2 } })
  }
}

/** 选中字段的设置，本身也是一份 schema。 */
export const settingsSchema = (widget: Widget, others: Widget[]) =>
  defineSchema<Widget>([
    {
      prop: 'label',
      label: '标题',
      rules: [{ required: true }]
    },
    {
      prop: 'prop',
      label: '字段名',
      rules: [
        { required: true },
        { pattern: /^[a-zA-Z_$][\w$]*$/, message: '只能包含字母、数字、下划线，不能以数字开头' },
        {
          validator: (value) => !others.some(({ prop }) => prop === value) || '已有同名的字段'
        }
      ]
    },
    ...(['switch', 'upload', 'radio', 'checkbox', 'dateRange'].includes(widget.valueType)
      ? []
      : [
          {
            prop: 'placeholder',
            label: '占位提示',
            placeholder: '默认按类型生成'
          } satisfies FieldSchema<Widget>
        ]),
    { prop: 'required', label: '必填', valueType: 'switch' },
    { prop: 'wide', label: '占满一行', valueType: 'switch' },
    ...(hasOptions(widget)
      ? defineSchema<Widget>([
          { prop: 'dict', label: '字典类型', placeholder: '例如 sys_user_sex，留空则用下面的选项' },
          {
            prop: 'options',
            label: '选项',
            valueType: 'subTable',
            visible: ({ dict }) => !dict,
            defaultValue: [],
            rules: [{ required: true }],
            columns: defineSchema<{ label: string; value: string }>([
              {
                prop: 'label',
                label: '名称',
                rules: [{ required: true }],
                table: { width: 110 }
              },
              { prop: 'value', label: '值', rules: [{ required: true }], table: { width: 84 } }
            ])
          }
        ])
      : [])
  ])

/** 按 Prettier 的默认写法（单引号、无分号、100 列）输出一个值。 */
function print(value: unknown, indent = ''): string {
  const inner = `${indent}  `
  if (typeof value === 'string') {
    const quote = value.includes("'") && !value.includes('"') ? '"' : "'"
    const escaped = value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n')
    return quote + (quote === "'" ? escaped.replace(/'/g, "\\'") : escaped) + quote
  }
  if (Array.isArray(value)) {
    if (!value.length) return '[]'
    const items = value.map((item) => print(item, inner))
    const line = `[${items.join(', ')}]`
    return value.length === 1 && !line.includes('\n') && line.length < 60
      ? line
      : `[\n${items.map((item) => inner + item).join(',\n')}\n${indent}]`
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).map(([key, item]) => `${key}: ${print(item, inner)}`)
    const line = `{ ${entries.join(', ')} }`
    return !line.includes('\n') && indent.length + line.length < 90
      ? line
      : `{\n${entries.map((entry) => inner + entry).join(',\n')}\n${indent}}`
  }
  return String(value)
}

/** 生成可以直接放进项目的文件。 */
export function toCode({ columns, widgets }: Design) {
  const upload = widgets.some(({ valueType }) => valueType === 'upload')
  const fields = widgets.map((widget) => {
    const type = types[widget.valueType] ?? 'string'
    return `  /** ${widget.label.replace(/\*\//g, '')} */\n  ${widget.prop}: ${type}`
  })
  const schema = `${upload ? "import type { UploadItem } from '@hotshoe/shared'\n" : ''}import { defineSchema } from '@hotshoe/core'

export interface FormModel {
${fields.join('\n')}
}

export const formSchema = defineSchema<FormModel>(${print(widgets.map(toField))})
`
  const view = `<script setup lang="ts">
import { HsButton, HsProForm, useForm } from '@hotshoe/vue'
import { formSchema } from './schema'

const form = useForm({ schema: formSchema })
const save = () =>
  form.submit(async (payload) => {
    // 换成保存的接口。
    console.log(payload)
  })
<\/script>

<template>
  <HsProForm :form="form"${columns === 1 ? '' : ` :columns="${columns}"`}>
    <template #actions>
      <HsButton type="primary" :loading="form.submitting" @click="save">提交</HsButton>
      <HsButton @click="form.reset()">重置</HsButton>
    </template>
  </HsProForm>
</template>
`
  return [
    { name: 'schema.ts', code: schema },
    { name: 'FormView.vue', code: view }
  ]
}
