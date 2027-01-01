import type { FieldOption } from '@hotshoe/shared'

/** 运营片区。后端按完整名称匹配，所以查询和录入都从这里选，不手工输入。 */
export const areaOptions: FieldOption<string>[] = ['东区', '南区', '西区', '北区'].map((name) => ({
  label: name,
  value: name
}))
